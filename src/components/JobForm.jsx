
import React, { useState, useEffect } from "react";
import slugify from "slugify";

export default function JobForm({ initial = null, onClose, onSubmit, existingSlugs = [] }) {
  const [title, setTitle] = useState(initial?.title ?? "");
  const [tags, setTags] = useState((initial?.tags ?? []).join(", "));
  const [status, setStatus] = useState(initial?.status ?? "active");
  const [error, setError] = useState("");

  useEffect(() => setError(""), [title, tags, status]);

  function validate() {
    if (!title.trim()) {
      setError("Title is required");
      return false;
    }
    const slug = slugify(title, { lower: true, strict: true });
    if (existingSlugs.includes(slug) && slug !== (initial?.slug ?? "")) {
      setError("A job with similar title/slug already exists");
      return false;
    }
    return true;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!validate()) return;
    const payload = {
      title: title.trim(),
      slug: slugify(title.trim(), { lower: true, strict: true }),
      tags: tags.split(",").map((t) => t.trim()).filter(Boolean),
      status,
    };
    await onSubmit(payload);
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
      <form onSubmit={handleSubmit} className="bg-white rounded-lg p-6 w-full max-w-lg shadow-lg">
        <h3 className="text-xl font-semibold mb-4">{initial ? "Edit Job" : "Create Job"}</h3>

        <label className="block mb-3">
          <div className="text-sm font-medium mb-1">Title</div>
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full border rounded px-3 py-2"
            placeholder="Senior Frontend Engineer"
          />
        </label>

        <label className="block mb-3">
          <div className="text-sm font-medium mb-1">Tags (comma separated)</div>
          <input
            value={tags}
            onChange={(e) => setTags(e.target.value)}
            className="w-full border rounded px-3 py-2"
            placeholder="React, Remote, Senior"
          />
        </label>

        <label className="block mb-3">
          <div className="text-sm font-medium mb-1">Status</div>
          <select value={status} onChange={(e) => setStatus(e.target.value)} className="border rounded px-3 py-2 w-full">
            <option value="active">Active</option>
            <option value="archived">Archived</option>
          </select>
        </label>

        {error && <div className="text-red-600 mb-3">{error}</div>}

        <div className="flex justify-end gap-3">
          <button type="button" onClick={onClose} className="px-4 py-2 rounded bg-gray-100">Cancel</button>
          <button type="submit" className="px-4 py-2 rounded bg-emerald-600 text-white">{initial ? "Save" : "Create"}</button>
        </div>
      </form>
    </div>
  );
}
