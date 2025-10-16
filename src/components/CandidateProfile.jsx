import React, { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { fetchCandidateById, updateCandidate } from "../api/candidatesApi";
import { db } from "../db";

export default function CandidateProfile() {
  const { id } = useParams();
  const [candidate, setCandidate] = useState(null);
  const [noteText, setNoteText] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetchCandidateById(id).then(setCandidate);
  }, [id]);

  if (!candidate) return <div>Loading...</div>;

  return (
    <div className="p-6 max-w-4xl mx-auto">
      <h2 className="text-2xl font-semibold">{candidate.name}</h2>
      <p className="text-gray-500">{candidate.email}</p>
      <p className="mt-2 font-medium">Current Stage: {candidate.stage}</p>

      <div className="mt-6">
        <h3 className="font-semibold mb-2">Notes / Timeline</h3>
        {(candidate.notes || []).map((note, idx) => (
          <div key={idx} className="p-2 mb-2 bg-gray-50 border rounded">
            {note.text} {/* @mentions just render */}
          </div>
        ))}
        {(candidate.notes || []).length === 0 && <p>No notes yet</p>}

        <div className="mt-4">
          <textarea
            value={noteText}
            onChange={(e) => setNoteText(e.target.value)}
            rows={3}
            className="w-full border rounded p-2"
            placeholder="Add a note... (supports @mentions render-only)"
          />
          <div className="flex justify-end mt-2">
            <button
              disabled={!noteText.trim() || saving}
              onClick={async () => {
                const text = noteText.trim();
                if (!text) return;
                setSaving(true);
                setFormError?.("");
                const prev = candidate;
                const newNote = { text, createdAt: new Date().toISOString() };

                // optimistic UI
                setCandidate((c) => ({ ...(c || {}), notes: [...(c.notes || []), newNote] }));
                setNoteText("");

                try {
                  const updated = await updateCandidate(candidate.id, { notes: [...(prev.notes || []), newNote] });
                  setCandidate(updated);
                } catch (err) {
                  console.error(err);
                  // rollback optimistic UI
                  setCandidate(prev);
                  setNoteText(text);

                  // fallback: persist to Dexie locally
                  try {
                    const local = await db.candidates.get(Number(candidate.id));
                    const localNotes = [...(local?.notes || []), newNote];
                    const merged = { ...(local || {}), notes: localNotes };
                    await db.candidates.put(merged);
                    setCandidate(merged);
                    setNoteText("");
                    // inform user
                    alert("Saved locally (offline). Will sync when online.");
                  } catch (dexErr) {
                    console.error("Dexie fallback failed", dexErr);
                    alert("Failed to save note.");
                  }
                } finally {
                  setSaving(false);
                }
              }}
              className="bg-emerald-600 text-white px-3 py-1 rounded"
            >
              {saving ? "Saving..." : "Save Note"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
