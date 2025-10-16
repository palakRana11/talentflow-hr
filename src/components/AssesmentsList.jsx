// src/pages/AssessmentsList.jsx
import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { fetchJobs } from "../api/jobsApi"; // Correct import

export default function AssessmentsList() {
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const loadJobs = async () => {
      try {
        const { jobs: fetchedJobs } = await fetchJobs(); // fetchJobs returns { jobs, total }
        setJobs(Array.isArray(fetchedJobs) ? fetchedJobs : []);
      } catch (err) {
        console.error(err);
        setError("Failed to load jobs");
      } finally {
        setLoading(false);
      }
    };
    loadJobs();
  }, []);

  if (loading) return <div className="p-6">Loading jobs...</div>;
  if (error) return <div className="p-6 text-red-500">{error}</div>;
  if (!jobs.length) return <div className="p-6">No jobs found.</div>;

  return (
    <div className="p-6 max-w-4xl mx-auto">
      <h2 className="text-2xl font-semibold mb-4">Assessments</h2>
      <ul className="space-y-2">
        {jobs.map((job) => (
          <li key={job.id} className="border p-4 rounded hover:bg-gray-50">
            <Link to={`/assessments/${job.id}`} className="text-lg font-medium">
              {job.title || `Job ${job.id}`}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
