// laserGetFormData — Retrieve a health form with all its answers
// Used by: LaserHealthFormReview, LaserClientPortal

export default async function laserGetFormData({ form_id }, { db, auth }) {
  if (!form_id) {
    throw new Error("form_id is required");
  }

  const form = await db.get("HealthForm", form_id);
  if (!form) throw new Error("Form not found");

  // Fetch all answers for this form
  const answers = await db.list("HealthAnswer", {
    filter: { form_id },
    limit: 50,
  });

  // Fetch signature if exists
  const signatures = await db.list("Signature", {
    filter: { form_id },
    limit: 1,
  });

  return {
    form,
    answers,
    signature: signatures[0] || null,
  };
}
