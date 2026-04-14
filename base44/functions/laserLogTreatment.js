// laserLogTreatment — Mark a treatment session as completed and update deal counter
// Enforces: cannot exceed deal's sessions_total
// Used by: LaserTreatments

export default async function laserLogTreatment({
  treatment_id,
  deal_id,
  status,          // "completed" | "cancelled" | "no_show"
  notes,
  skin_reaction,
  machine_settings,
}, { db, auth }) {

  if (!treatment_id || !status) throw new Error("treatment_id and status required");

  const now = new Date().toISOString();

  // Update treatment record
  const treatment = await db.update("Treatment", treatment_id, {
    status,
    notes: notes || null,
    skin_reaction: skin_reaction || null,
    machine_settings: machine_settings || null,
    completed_at: status === "completed" ? now : null,
    updated_date: now,
  });

  // If completed and deal_id provided — increment counter
  if (status === "completed" && deal_id) {
    const deal = await db.get("Deal", deal_id);
    if (deal) {
      const done = (deal.sessions_done || 0) + 1;
      const total = deal.sessions_total || 0;

      if (done > total) throw new Error(`BLOCKED: Cannot exceed ${total} sessions for this deal`);

      const dealStatus = done >= total ? "completed" : "active";
      await db.update("Deal", deal_id, {
        sessions_done: done,
        status: dealStatus,
        updated_date: now,
      });
    }
  }

  // Audit log
  await db.create("AuditLog", {
    action: `treatment_${status}`,
    entity_type: "Treatment",
    entity_id: treatment_id,
    actor: auth?.user?.email || "therapist",
    details: notes || status,
    created_date: now,
  });

  return { success: true, treatment };
}
