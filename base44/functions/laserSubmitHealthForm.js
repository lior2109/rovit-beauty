// laserSubmitHealthForm — Submit completed health declaration form with answers + signature
// Automatically flags form if any high-risk questions answered YES
// Used by: LaserHealthFormWizard

const FLAGGING_IDS = new Set([
  "pregnant", "medications_regular", "skin_disease",
  "roaccutane", "hormonal_issues", "infections",
]);

export default async function laserSubmitHealthForm({
  form_id,
  client_details,
  treatment_details,
  answers,       // { question_id: { value: "yes"|"no", notes: "" } }
  declarations,  // { decl_id: boolean }
  signature_name,
  signature_data,
  ip_address,
  user_agent,
}, { db, auth }) {

  // Determine if form should be flagged
  const flaggedQuestions = Object.entries(answers)
    .filter(([qId, ans]) => FLAGGING_IDS.has(qId) && ans.value === "yes")
    .map(([qId]) => qId);

  const isFlagged = flaggedQuestions.length > 0;
  const status    = isFlagged ? "flagged" : "signed";

  // Build flat answers payload
  const answersJson = JSON.stringify(answers);

  // Update or create the form
  const now = new Date().toISOString();
  const formPayload = {
    ...client_details,
    ...treatment_details,
    status,
    flagged_reasons: flaggedQuestions.join(", ") || null,
    declarations_confirmed: Object.values(declarations).every(Boolean),
    signature_name,
    signature_data,
    signed_at: now,
    ip_address: ip_address || "unknown",
    user_agent: user_agent || "unknown",
    answers_json: answersJson,
    updated_date: now,
  };

  let form;
  if (form_id) {
    form = await db.update("HealthForm", form_id, formPayload);
  } else {
    form = await db.create("HealthForm", { ...formPayload, created_date: now });
  }

  // Create signature record
  await db.create("Signature", {
    form_id: form.id,
    customer_id: client_details.customer_id || null,
    signer_name: signature_name,
    signature_data,
    signed_at: now,
    ip_address: ip_address || "unknown",
    user_agent: user_agent || "unknown",
    immutable: true,
    created_date: now,
  });

  // Save individual answers for detailed review
  for (const [question_id, answerData] of Object.entries(answers)) {
    await db.create("HealthAnswer", {
      form_id: form.id,
      customer_id: client_details.customer_id || null,
      question_id,
      answer_value: answerData.value,
      notes: answerData.notes || null,
      created_date: now,
    });
  }

  // Audit log
  await db.create("AuditLog", {
    action: "health_form_submitted",
    entity_type: "HealthForm",
    entity_id: form.id,
    actor: client_details.full_name || "client",
    details: `Status: ${status}. Flagged: ${isFlagged ? flaggedQuestions.join(", ") : "none"}`,
    ip_address: ip_address || "unknown",
    created_date: now,
  });

  return {
    success: true,
    form_id: form.id,
    status,
    flagged: isFlagged,
    flagged_reasons: flaggedQuestions,
  };
}
