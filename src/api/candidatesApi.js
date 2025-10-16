// Simulated API for Candidates
import { db } from "../db";
const API_BASE = "/api";

/**
 * GET /api/candidates?search=&stage=&jobId=&page=&pageSize=
 * Returns { candidates: [], total }
 */
export async function fetchCandidates({ search = "", stage = "", jobId = null, page = 1, pageSize = 25 } = {}) {
  const params = new URLSearchParams();
  if (search) params.append("search", search);
  if (stage) params.append("stage", stage);
  if (jobId) params.append("jobId", jobId);
  params.append("page", page);
  params.append("pageSize", pageSize);

  const res = await fetch(`${API_BASE}/candidates?${params.toString()}`);
  if (!res.ok) throw new Error("Failed to fetch candidates");

  const data = await res.json();
  // data should be { candidates: [...], total: number }
  return {
    candidates: data.candidates ?? [],
    total: data.total ?? 0,
  };
}

/**
 * GET /api/candidates/:id
 */
export async function fetchCandidateById(id) {
  const res = await fetch(`${API_BASE}/candidates/${id}`);
  if (!res.ok) throw new Error("Candidate not found");
  return res.json();
}

/**
 * POST /api/candidates
 */
export async function createCandidate(candidate) {
  const res = await fetch(`${API_BASE}/candidates`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(candidate),
  });
  if (!res.ok) throw new Error("Failed to create candidate");
  const created = await res.json();
  // write-through to Dexie
  try { await db.candidates.put(created); } catch(e){ console.warn('Dexie write failed', e); }
  return created;
}

/**
 * PATCH /api/candidates/:id
 */
export async function updateCandidate(id, patch) {
  const res = await fetch(`${API_BASE}/candidates/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(patch),
  });
  if (!res.ok) throw new Error("Failed to update candidate");
  const updated = await res.json();
  // write-through to Dexie
  try { await db.candidates.put(updated); } catch(e){ console.warn('Dexie write failed', e); }
  return updated;
}


