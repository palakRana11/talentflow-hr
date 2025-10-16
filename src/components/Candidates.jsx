import React, { useEffect, useState, useCallback, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { fetchCandidates } from "../api/candidatesApi";

const STAGES = ["applied", "screen", "tech", "offer", "hired", "rejected"];

export default function Candidates() {
  const [candidates, setCandidates] = useState([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");
  const [stageFilter, setStageFilter] = useState("");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const pageSize = 25; // server-like page size

  const navigate = useNavigate();

  // Load candidates from API
  const loadCandidates = useCallback(async () => {
    setLoading(true);
    try {
      const { candidates: fetched, total } = await fetchCandidates({
        search,
        stage: stageFilter, // ask server to filter by stage so count stays at pageSize
        page,
        pageSize,
      });
      setCandidates(fetched);
      setTotal(total);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [search, page, pageSize]);

  useEffect(() => {
    loadCandidates();
  }, [loadCandidates, stageFilter]);

  // We now let server return stage-filtered results, but still keep local fallback
  const filteredCandidates = useMemo(() => {
    if (!stageFilter) return candidates;
    return candidates;
  }, [candidates, stageFilter]);

  const pageCount = Math.ceil(total / pageSize);

  // Render each candidate row (shorter card)
  const renderRow = (cand) => (
    <div
      key={cand.id}
      className="flex justify-between items-center px-4 py-1 border-b cursor-pointer hover:bg-gray-50"
      onClick={() => navigate(`/candidates/${cand.id}`)}
    >
      <div className="flex-1 flex flex-col">
        <span className="font-medium text-sm">{cand.name}</span>
        <span className="text-xs text-gray-500">{cand.email}</span>
      </div>
      <div className="w-28 text-xs font-semibold capitalize">{cand.stage}</div>
    </div>
  );

  return (
    <div className="p-6 max-w-7xl mx-auto">
      {/* Header & Filters */}
      <div className="flex flex-col md:flex-row md:justify-between gap-4 mb-4">
        <h2 className="text-2xl font-semibold">Candidates</h2>
        <div className="flex gap-2 flex-wrap">
          <input
            type="text"
            placeholder="Search name/email..."
            className="border px-3 py-2 rounded"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
          />
          <select
            className="border px-3 py-2 rounded"
            value={stageFilter}
            onChange={(e) => setStageFilter(e.target.value)}
          >
            <option value="">All stages</option>
            {STAGES.map((stage) => (
              <option key={stage} value={stage}>
                {stage}
              </option>
            ))}
          </select>
        </div>
      </div>

      {loading ? (
        <div>Loading...</div>
      ) : (
        <>
          {/* Candidate Table */}
          <div className="border rounded overflow-hidden bg-white shadow">
            <div className="flex justify-between font-semibold bg-gray-50 px-4 py-2 border-b text-sm">
              <div className="flex-1">Name / Email</div>
              <div className="w-28">Stage</div>
            </div>

            {filteredCandidates.length > 0 ? (
              filteredCandidates.map(renderRow)
            ) : (
              <div className="text-center py-10 text-gray-500">
                No candidates found.
              </div>
            )}
          </div>

          {/* Pagination */}
          <div className="flex items-center justify-between mt-4">
            <div className="text-sm text-gray-600">
              Showing {filteredCandidates.length} of {total} candidates (page size {pageSize})
            </div>
            <div className="flex items-center gap-2">
              <button
                disabled={page === 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="px-3 py-1 border rounded disabled:opacity-50"
              >
                Prev
              </button>
              <div className="px-3 text-sm">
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
        </>
      )}
    </div>
  );
}
