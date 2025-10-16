import React, { useEffect, useState, useCallback } from "react";
import { Link, useParams, useNavigate } from "react-router-dom";
import { fetchJobs, createJob, updateJob, reorderJob } from "../api/jobsApi";
import JobForm from "../components/JobForm";
import { DragDropContext, Droppable, Draggable } from "@hello-pangea/dnd";
import { db } from "../db";

function EmptyState() {
  return (
    <div className="text-center py-20">
      <h3 className="text-2xl font-semibold">No jobs found</h3>
      <p className="text-gray-500 mt-2">Create your first job to get started.</p>
    </div>
  );
}

export default function Jobs() {
  const [jobs, setJobs] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize] = useState(10);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [loading, setLoading] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null);
  const [existingSlugs, setExistingSlugs] = useState([]);
  const [error, setError] = useState("");

  const params = useParams();
  const navigate = useNavigate();

  /** Load jobs */
  const loadJobs = useCallback(async () => {
    setLoading(true);
    try {
      const { jobs: fetched, total } = await fetchJobs({
        search,
        status,
        page,
        pageSize,
        sort: "order",
      });
      setJobs(fetched.sort((a, b) => (a.order ?? 0) - (b.order ?? 0)));
      setTotal(total);
      setExistingSlugs(fetched.map((j) => j.slug));
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, [search, status, page, pageSize]);

  useEffect(() => {
    loadJobs();
  }, [loadJobs]);

  /** Handle URL-based editing */
  useEffect(() => {
    if (params.jobId) {
      const id = Number(params.jobId);
      const found = jobs.find((j) => j.id === id);
      if (found) {
        setEditing(found);
        setShowForm(true);
      } else {
        db.jobs.get(id).then((job) => {
          if (job) {
            setEditing(job);
            setShowForm(true);
          } else {
            navigate("/jobs", { replace: true });
          }
        });
      }
    }
  }, [params.jobId, jobs, navigate]);

  /** Create or edit jobs */
  const handleCreate = async (payload) => {
    try {
      const newJob = await createJob({
        ...payload,
        status: payload.status ?? "active",
        order: jobs.length ? Math.max(...jobs.map((j) => j.order ?? 0)) + 1 : 1,
      });
      setJobs((s) => [...s, newJob].sort((a, b) => (a.order ?? 0) - (b.order ?? 0)));
      setShowForm(false);
    } catch (e) {
      setError(e.message);
    }
  };

  const handleEdit = async (payload) => {
    try {
      const updated = await updateJob(editing.id, payload);
      setJobs((s) => s.map((j) => (j.id === updated.id ? updated : j)));
      setEditing(null);
      setShowForm(false);
    } catch (e) {
      setError(e.message);
    }
  };

  /** Toggle archive */
  const toggleArchive = async (job) => {
    try {
      const updated = await updateJob(job.id, {
        status: job.status === "active" ? "archived" : "active",
      });
      setJobs((s) => s.map((j) => (j.id === updated.id ? updated : j)));
    } catch (e) {
      setError(e.message);
    }
  };

  /** Reordering */
  const onDragEnd = async (result) => {
    if (!result.destination) return;
    const fromIdx = result.source.index;
    const toIdx = result.destination.index;
    if (fromIdx === toIdx) return;

    const newList = Array.from(jobs);
    const [moved] = newList.splice(fromIdx, 1);
    newList.splice(toIdx, 0, moved);
    const ordered = newList.map((j, idx) => ({ ...j, order: idx + 1 }));

    const prev = jobs;
    setJobs(ordered);
    try {
      await reorderJob(moved.id, prev[fromIdx].order, ordered[toIdx].order);
      await db.jobs.bulkPut(ordered);
    } catch (err) {
      console.warn("Reorder failed, rolling back", err);
      setJobs(prev);
      setError("Reorder failed — changes reverted.");
    }
  };

  /** Derived values */
  const pageCount = Math.ceil(total / pageSize);
  const displayedJobs = jobs;
  const showing = displayedJobs.length;

  return (
    <div className="p-6 max-w-6xl mx-auto">
      {/* Header */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 mb-6">
        <div>
          <h2 className="text-2xl font-semibold">Jobs</h2>
          <p className="text-sm text-gray-500">Manage job postings and their lifecycle</p>
        </div>

        <div className="flex flex-col sm:flex-row gap-3 items-stretch">
          {/* Filters */}
          <div className="flex items-center gap-2">
            <input
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search title..."
              className="border rounded px-3 py-2"
            />

            <select
              value={status}
              onChange={(e) => {
                setStatus(e.target.value);
                setPage(1);
              }}
              className="border rounded px-3 py-2"
            >
              <option value="">All</option>
              <option value="active">Active</option>
              <option value="archived">Archived</option>
            </select>
          </div>

          {/* Create button */}
          <button
            onClick={() => {
              setShowForm(true);
              setEditing(null);
            }}
            className="bg-emerald-600 text-white px-4 py-2 rounded"
          >
            + New Job
          </button>
        </div>
      </div>

      {error && <div className="text-red-600 mb-3">{error}</div>}

      {/* Job List */}
      <div className="bg-white rounded shadow overflow-hidden">
        {loading ? (
          <div className="p-6">Loading...</div>
        ) : displayedJobs.length === 0 ? (
          <EmptyState />
        ) : (
          <DragDropContext onDragEnd={onDragEnd}>
            <Droppable droppableId="jobs-list">
              {(provided) => (
                <div ref={provided.innerRef} {...provided.droppableProps}>
                  {displayedJobs.map((job, idx) => (
                    <Draggable key={job.id} draggableId={`job-${job.id}`} index={idx}>
                      {(draggableProvided, snapshot) => (
                        <div
                          ref={draggableProvided.innerRef}
                          {...draggableProvided.draggableProps}
                          {...draggableProvided.dragHandleProps}
                          className={`flex items-center justify-between px-4 py-3 border-b ${
                            snapshot.isDragging ? "bg-emerald-50" : ""
                          }`}
                        >
                          <div>
                            <Link
                              to={`/jobs/${job.id}`}
                              className="text-lg font-medium text-emerald-600"
                            >
                              {job.title}
                            </Link>
                            <div className="text-sm text-gray-500">
                              {job.tags?.join(", ")}
                            </div>
                          </div>

                          <div className="flex items-center gap-3">
                            <button
                              onClick={() => {
                                setEditing(job);
                                setShowForm(true);
                                navigate(`/jobs/${job.id}`);
                              }}
                              className="text-sm px-3 py-1 border rounded"
                            >
                              Edit
                            </button>
                            <button
                              onClick={() => toggleArchive(job)}
                              className={`px-3 py-1 rounded text-sm ${
                                job.status === "active"
                                  ? "bg-gray-100"
                                  : "bg-emerald-600 text-white"
                              }`}
                            >
                              {job.status === "active" ? "Archive" : "Unarchive"}
                            </button>
                            <div className="text-xs text-gray-400">#{job.order}</div>
                          </div>
                        </div>
                      )}
                    </Draggable>
                  ))}
                  {provided.placeholder}
                </div>
              )}
            </Droppable>
          </DragDropContext>
        )}
      </div>

      {/* Pagination */}
      <div className="flex items-center justify-between mt-4">
        <div className="text-sm text-gray-600">
          Showing {showing} of {total} jobs
        </div>
        <div className="flex items-center gap-2">
          <button
            disabled={page === 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="px-3 py-1 border rounded disabled:opacity-50"
          >
            Prev
          </button>
          <div className="px-3">
            {page} / {pageCount || 1}
          </div>
          <button
            disabled={page === pageCount || pageCount === 0}
            onClick={() => setPage((p) => Math.min(pageCount, p + 1))}
            className="px-3 py-1 border rounded disabled:opacity-50"
          >
            Next
          </button>
        </div>
      </div>

      {/* Form Modal */}
      {showForm && (
        <JobForm
          initial={editing}
          onClose={() => {
            setShowForm(false);
            setEditing(null);
            navigate("/jobs", { replace: true });
          }}
          onSubmit={async (payload) => {
            if (editing) {
              await handleEdit(payload);
              navigate("/jobs", { replace: true });
            } else {
              await handleCreate(payload);
            }
          }}
          existingSlugs={existingSlugs}
        />
      )}
    </div>
  );
}

