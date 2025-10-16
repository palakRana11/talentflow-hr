// src/api/jobsApi.js
import { db } from "../db"; // your Dexie instance
const API_BASE = "/api";

function sleep(ms) {
  return new Promise((res) => setTimeout(res, ms));
}

// parse query params object to query string
function qs(params = {}) {
  return (
    "?" +
    Object.entries(params)
      .filter(([, v]) => v !== undefined && v !== null && v !== "")
      .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`)
      .join("&")
  );
}

/**
 * GET /api/jobs?search=&status=&page=&pageSize=&sort=
 * returns { jobs: [], total }
 */
export async function fetchJobs({ search = "", status = "", page = 1, pageSize = 10, sort = "order" } = {}) {
  const url = `${API_BASE}/jobs${qs({ search, status, page, pageSize, sort })}`;

  try {
    const res = await fetch(url);
    if (!res.ok) throw new Error("Network error");
    const data = await res.json();

    // Expecting data = { jobs: [...], total: number } OR an array (normalize)
    const jobs = Array.isArray(data) ? data : data.jobs ?? [];
    const total = data.total ?? jobs.length;

    // write-through to local Dexie for offline persistence
    try {
      // clear and bulk put (simple approach)
      await db.jobs.clear();
      await db.jobs.bulkPut(jobs.map((j) => ({ ...j })));
    } catch (e) {
      console.warn("Dexie write failed", e);
    }

    return { jobs, total };
  } catch (err) {
    // fallback to Dexie if network fails
    console.warn("fetchJobs failed, reading from Dexie", err);
    const all = await db.jobs.toArray();
    // naive local filter/pagination (keeps UI responsive offline)
    let filtered = all;
    if (search) {
      filtered = filtered.filter((j) => j.title.toLowerCase().includes(search.toLowerCase()));
    }
    if (status) {
      filtered = filtered.filter((j) => j.status === status);
    }
    filtered = filtered.sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
    const total = filtered.length;
    const start = (page - 1) * pageSize;
    const jobs = filtered.slice(start, start + pageSize);
    return { jobs, total };
  }
}

export async function createJob(job) {
  const res = await fetch(`${API_BASE}/jobs`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(job),
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(text || "Failed to create job");
  }
  const created = await res.json();
  // write to Dexie
  await db.jobs.put(created);
  return created;
}

export async function updateJob(id, patch) {
  const res = await fetch(`${API_BASE}/jobs/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(patch),
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(text || "Failed to update job");
  }
  const updated = await res.json();
  await db.jobs.put(updated);
  return updated;
}

/**
 * reorder: optimistic update on client — backend endpoint may occasionally 500
 * POST/PATCH to /jobs/:id/reorder -> { fromOrder, toOrder }
 */
export async function reorderJob(id, fromOrder, toOrder) {
  const res = await fetch(`${API_BASE}/jobs/${id}/reorder`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ fromOrder, toOrder }),
  });

  if (!res.ok) {
    // parse error if possible
    const text = await res.text();
    throw new Error(text || "Failed to reorder");
  }
  const payload = await res.json(); // should return updated orders or success
  // After success, we can sync server state into Dexie by refetching jobs or applying changes locally.
  return payload;
}
