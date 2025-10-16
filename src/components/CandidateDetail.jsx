import React, { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { fetchCandidateById, updateCandidate } from "../api/candidatesApi";
import { db } from "../db";

export default function CandidateDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [candidate, setCandidate] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [noteText, setNoteText] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const data = await fetchCandidateById(id);
        setCandidate(data);
      } catch (err) {
        console.error(err);
        setError("Failed to load candidate");
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);

  if (loading) return <div className="p-6">Loading candidate...</div>;
  if (error) return <div className="p-6 text-red-500">{error}</div>;
  if (!candidate) return <div className="p-6">Candidate not found</div>;

  return (
    <div className="p-6 max-w-4xl mx-auto">
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-2xl font-semibold">{candidate.name}</h2>
        <button onClick={() => navigate(`/candidates`)} className="px-3 py-1 border rounded">Back</button>
      </div>
      <div className="bg-white p-4 rounded shadow">
        <p><strong>Email:</strong> {candidate.email}</p>
        <p><strong>Stage:</strong> {candidate.stage}</p>
        <div className="mt-4">
          <h3 className="font-semibold">Notes</h3>
          {(candidate.notes || []).map((n, i) => (
            <div key={i} className="p-2 border rounded my-2">{n.text}</div>
          ))}

          <div className="mt-4">
            <textarea
              value={noteText}
              onChange={(e) => setNoteText(e.target.value)}
              rows={3}
              className="w-full border rounded p-2"
              placeholder="Add a note..."
            />
            <div className="flex justify-end mt-2">
              <button
                disabled={!noteText.trim() || saving}
                onClick={async () => {
                  const text = noteText.trim();
                  if (!text) return;
                  setSaving(true);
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
                    // rollback
                    setCandidate(prev);
                    setNoteText(text);
                    try {
                      const local = await db.candidates.get(Number(candidate.id));
                      const localNotes = [...(local?.notes || []), newNote];
                      const merged = { ...(local || {}), notes: localNotes };
                      await db.candidates.put(merged);
                      setCandidate(merged);
                      setNoteText("");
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
    </div>
  );
}
