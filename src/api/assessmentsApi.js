// src/api/assessmentsApi.js
import { db } from "../db";
// Fetch assessment by jobId
export const fetchAssessment = async (jobId) => {
  if (!jobId) throw new Error("jobId required");
  try {
    const res = await fetch(`/api/assessments/${jobId}`);
    if (!res.ok) throw new Error("Failed to fetch assessment: " + res.status);
    const data = await res.json();
    return data;
  } catch (err) {
    console.warn("Fetch failed, using fallback assessment:", err);
    return {
      id: jobId,
      title: `Assessment for Job ${jobId}`,
      sections: [
        {
          id: "s1",
          title: "Section 1",
          questions: [
            { id: "q1", text: "Sample Question 1", type: "short-text", options: [], validation: { required: false, maxLength: null, min: null, max: null, conditional: null } },
            { id: "q2", text: "Sample Question 2", type: "single-choice", options: ["Option 1", "Option 2"], validation: { required: true, maxLength: null, min: null, max: null, conditional: null } },
          ],
        },
      ],
    };
  }
};

// Save assessment
export const saveAssessment = async (jobId, assessment) => {
  try {
    const res = await fetch(`/api/assessments/${jobId}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(assessment),
    });
    if (!res.ok) throw new Error("Save failed: " + res.status);
    const saved = await res.json();
    try { await db.assessments.put({ ...saved }); } catch(e){ console.warn('Dexie write failed', e); }
    return saved;
  } catch (err) {
    console.warn("Save failed, using fallback:", err);
    return assessment;
  }
};
