import { useState, useEffect } from "react";
import { Routes, Route, Navigate, useLocation } from "react-router-dom";
import "./App.css";
import Login from "./components/Login";
import Navbar from "./components/Navbar";
import Jobs from "./components/Jobs";
import Candidates from "./components/Candidates";
import Assessments from "./components/Assessments";
import Home from "./components/Home";
import AssesmentsList from "./components/AssesmentsList"
import JobDesc from "./components/JobDesc";
import CandidateDetail from "./components/CandidateDetail";

export default function App() {
  const location = useLocation();
  const isAuthenticated = localStorage.getItem("isLoggedIn") === "true";
  const [loggedUser, setLoggedUser] = useState(null);

  useEffect(() => {
    if (isAuthenticated) setLoggedUser("user");
    else setLoggedUser(null);
  }, [isAuthenticated]);

const showNavbar =
  location.pathname.startsWith("/home") ||
  location.pathname.startsWith("/jobs") ||
  location.pathname.startsWith("/candidates") ||
  location.pathname.startsWith("/assessments");

  return (
    <div className="min-h-screen bg-gray-50">
      {showNavbar && <Navbar />}

      <Routes>
        <Route
          path="/"
          element={isAuthenticated ? <Navigate to="/home" replace /> : <Login />}
        />
        <Route
          path="/home"
          element={isAuthenticated ? <Home /> : <Navigate to="/" replace />}
        />
        <Route
          path="/jobs"
          element={isAuthenticated ? <Jobs /> : <Navigate to="/" replace />}
        />
        <Route
          path="/jobs/:jobId"
          element={isAuthenticated ? <JobDesc /> : <Navigate to="/" replace />}
        />
        <Route
          path="/candidates"
          element={isAuthenticated ? <Candidates /> : <Navigate to="/" replace />}
        />
        <Route
          path="/candidates/:id"
          element={isAuthenticated ? <CandidateDetail /> : <Navigate to="/" replace />}
        />
        <Route
          path="/assessments"
          element={isAuthenticated ? <AssesmentsList /> : <Navigate to="/" replace />}
        />
        <Route 
        path="/assessments/:jobId" 
        element={isAuthenticated ? <Assessments /> : <Navigate to="/" replace />} />

      </Routes>
    </div>
  );
}
