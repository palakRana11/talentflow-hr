import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Menu, X } from "lucide-react"; // lightweight icon library
import logo from "../assets/logo.png";

export default function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false);
  const navigate = useNavigate();

  const handleLogout = () => {
    localStorage.setItem("isLoggedIn", "false");
    navigate("/", { replace: true });
  };

  return (
    <nav className="sticky top-0 z-50 bg-white border-b border-gray-200 shadow-[inset_0_-8px_12px_rgba(16,185,129,0.3)] border-b-emerald-500">
      <div className="max-w-7xl w-full px-4 sm:px-6 lg:px-0 mx-auto">
        <div className="flex justify-between items-center h-20">
          
          {/* Logo */}
          <Link to="/" className="flex items-center">
            <img src={logo} alt="Logo" className="h-14 w-14 mr-2" />
            <span className="text-emerald-600 font-bold text-xl hidden sm:inline">
              TalentFlow
            </span>
          </Link>

          {/* Desktop Menu */}
          <div className="hidden md:flex space-x-8">
            <Link to="/home" className="text-gray-700 hover:text-emerald-600 font-medium transition">Home</Link>
            <Link to="/jobs" className="text-gray-700 hover:text-emerald-600 font-medium transition">Jobs</Link>
            <Link to="/candidates" className="text-gray-700 hover:text-emerald-600 font-medium transition">Candidates</Link>
            <Link to="/assessments" className="text-gray-700 hover:text-emerald-600 font-medium transition">Assessments</Link>
          </div>

          {/* Desktop Logout */}
          <div className="hidden md:flex">
            <button
              onClick={handleLogout}
              className="bg-red-800 hover:bg-red-900 text-white px-4 py-2 rounded-lg transition">
              Logout
            </button>
          </div>

          {/* Mobile Menu Button */}
          <button
            className="md:hidden text-emerald-700 focus:outline-none"
            onClick={() => setMenuOpen(!menuOpen)}
          >
            {menuOpen ? <X size={26} /> : <Menu size={26} />}
          </button>
        </div>

        {/* Mobile Dropdown Menu */}
        {menuOpen && (
          <div className="md:hidden bg-white border-t border-gray-200 py-3 px-4 rounded-b-lg shadow-lg animate-slide-down">
            <div className="flex flex-col space-y-3">
              <Link
                to="/home"
                onClick={() => setMenuOpen(false)}
                className="text-gray-700 hover:text-emerald-600 font-medium transition"
              >
                Home
              </Link>
              <Link
                to="/jobs"
                onClick={() => setMenuOpen(false)}
                className="text-gray-700 hover:text-emerald-600 font-medium transition"
              >
                Jobs
              </Link>
              <Link
                to="/candidates"
                onClick={() => setMenuOpen(false)}
                className="text-gray-700 hover:text-emerald-600 font-medium transition"
              >
                Candidates
              </Link>
              <Link
                to="/assessments"
                onClick={() => setMenuOpen(false)}
                className="text-gray-700 hover:text-emerald-600 font-medium transition"
              >
                Assessments
              </Link>

              <button
                onClick={() => {
                  handleLogout();
                  setMenuOpen(false);
                }}
                className="bg-red-800 hover:bg-red-900 text-white w-full py-2 rounded-lg mt-3 transition"
              >
                Logout
              </button>
            </div>
          </div>
        )}
      </div>
    </nav>
  );
}
