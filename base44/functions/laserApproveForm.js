// laserApproveForm — Admin approves or rejects a health form
// Only admin/staff role can call this
// Used by: LaserHealthFormReview

export default async function laserApproveForm({
  form_id,
  action,         // "approve" | "reject"
  reviewer_note,
}, { db, auth }) {

  if (!form_id || !["approve", "reject"].includes(action)) {
    throw new Error("form_id and valid action required");
  }

  const form = await db.get("HealthForm", form_id);
  if (!form) throw new Error("Form not found");

  const now    = new Date().toISOString();
  const status = action === "approve" ? "approved" : "rejected";

  const updated = await db.update("HealthForm", form_id, {
    status,
    reviewer_note: reviewer_note || null,
    reviewed_at: now,
    updated_date: now,
  });

  // Audit log
  await db.create("AuditLog", {
    action: `health_form_${status}`,
    entity_type: "HealthForm",
    entity_id: form_id,
    actor: auth?.user?.email || "admin",
    details: reviewer_note || `Form ${status}`,
    created_date: now,
  });

  // If approved — update customer health_form_status field
  if (form.customer_id) {
    await db.update("LaserCustomer", form.customer_id, {
      health_form_status: status,
      updated_date: now,
    });
  }

  return { success: true, status, form_id };
}
