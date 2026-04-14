// laserCreateDeal — Create a treatment package/deal
// Validates that health form is APPROVED before activating
// Used by: LaserDeals

export default async function laserCreateDeal({
  customer_id,
  treatment_type,
  sessions_total,
  price_total,
  start_date,
  therapist_name,
}, { db, auth }) {

  if (!customer_id || !treatment_type || !sessions_total) {
    throw new Error("customer_id, treatment_type, and sessions_total are required");
  }

  // Verify health form is approved
  const forms = await db.list("HealthForm", {
    filter: { customer_id, status: "approved" },
    limit: 1,
  });

  if (forms.length === 0) {
    throw new Error("BLOCKED: Customer must have an APPROVED health form before creating a deal.");
  }

  const now = new Date().toISOString();
  const deal = await db.create("Deal", {
    customer_id,
    treatment_type,
    sessions_total: Number(sessions_total),
    sessions_done: 0,
    price_total: Number(price_total) || 0,
    start_date: start_date || now.split("T")[0],
    status: "active",
    therapist_name: therapist_name || null,
    health_form_verified: true,
    created_date: now,
    updated_date: now,
  });

  // Update customer status to active
  await db.update("LaserCustomer", customer_id, {
    status: "active",
    updated_date: now,
  });

  // Audit log
  await db.create("AuditLog", {
    action: "deal_created",
    entity_type: "Deal",
    entity_id: deal.id,
    actor: auth?.user?.email || "admin",
    details: `Deal: ${treatment_type} × ${sessions_total} sessions`,
    created_date: now,
  });

  return { success: true, deal };
}
