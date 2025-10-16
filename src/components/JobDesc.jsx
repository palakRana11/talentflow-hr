import React, { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { fetchJobs, updateJob } from "../api/jobsApi";

export default function JobDesc() {
  const { jobId } = useParams();
  const navigate = useNavigate();
  const [job, setJob] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({ title: "", slug: "", status: "active", tags: [] });
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      setError("");
      try {
        // try direct fetch to /api/jobs/:id
        const res = await fetch(`/api/jobs/${jobId}`);
        if (!res.ok) throw new Error("Not found");
        const j = await res.json();
        setJob(j);
          setForm({ title: j.title || "", slug: j.slug || "", status: j.status || "active", tags: j.tags || [] });
      } catch (err) {
        console.error(err);
        setError("Failed to load job");
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [jobId]);

  if (loading) return <div className="p-6">Loading job...</div>;
  if (error) return <div className="p-6 text-red-500">{error}</div>;
  if (!job) return <div className="p-6">Job not found</div>;

  const startEdit = () => setEditing(true);

  const onChange = (k, v) => setForm(prev => ({ ...prev, [k]: v }));

  const save = async () => {
    setFormError("");
    if (!form.title || !form.title.trim()) {
      setFormError("Title is required");
      return;
    }

    // ensure slug uniqueness (simple check against server list)
    try {
      const { jobs } = await fetchJobs({ page: 1, pageSize: 1000 });
      const slugTaken = jobs.some(j => j.slug === form.slug && String(j.id) !== String(jobId));
      if (slugTaken) {
        setFormError("Slug already in use");
        return;
      }
    } catch (e) {
      console.warn("Slug uniqueness check failed, continuing", e);
    }

    setSaving(true);
    try {
      const updated = await updateJob(jobId, { ...form });
      setJob(updated);
      setEditing(false);
    } catch (err) {
      console.error(err);
      setFormError("Failed to save job");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="p-6 max-w-4xl mx-auto">
      <div className="flex justify-between items-center mb-4">
        {!editing ? (
          <>
            <h2 className="text-2xl font-semibold">{job.title}</h2>
            <div className="flex gap-2">
              <button onClick={() => navigate(`/jobs`)} className="px-3 py-1 border rounded">Back</button>
              <button onClick={startEdit} className="px-3 py-1 border rounded bg-emerald-600 text-white">Edit</button>
            </div>
          </>
        ) : (
          <div className="flex gap-2">
            <button onClick={save} disabled={saving} className="px-3 py-1 border rounded bg-emerald-600 text-white">{saving ? 'Saving...' : 'Save'}</button>
            <button onClick={() => setEditing(false)} className="px-3 py-1 border rounded">Cancel</button>
          </div>
        )}
      </div>
      <div className="bg-white p-4 rounded shadow">
        {!editing ? (
          <>
            <p><strong>Slug:</strong> {job.slug}</p>
            <p><strong>Status:</strong> {job.status}</p>
            <p><strong>Tags:</strong> {(job.tags || []).join(", ")}</p>
          </>
        ) : (
          <div className="space-y-3">
            {formError && <div className="text-red-500">{formError}</div>}
            <div>
              <label className="block text-sm font-medium">Title</label>
              <input className="border rounded px-2 py-1 w-full" value={form.title} onChange={e => onChange('title', e.target.value)} />
            </div>
            <div>
              <label className="block text-sm font-medium">Slug</label>
              <input className="border rounded px-2 py-1 w-full" value={form.slug} onChange={e => onChange('slug', e.target.value)} />
              <p className="text-xs text-gray-500 mt-1">Unique identifier used in URL</p>
            </div>
            <div>
              <label className="block text-sm font-medium">Status</label>
              <select value={form.status} onChange={e => onChange('status', e.target.value)} className="border rounded px-2 py-1">
                <option value="active">active</option>
                <option value="archived">archived</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium">Tags (comma separated)</label>
              <input className="border rounded px-2 py-1 w-full" value={(form.tags || []).join(', ')} onChange={e => onChange('tags', e.target.value.split(',').map(t => t.trim()).filter(Boolean))} />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
