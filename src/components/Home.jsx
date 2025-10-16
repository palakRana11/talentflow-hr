import React from "react";
import landing from "../assets/landing.png";

function Home() {
  return (
    <div className="bg-gradient-to-br from-emerald-500 to-emerald-700 min-h-screen flex items-center justify-center px-8 pt-10 md:pt-0">
      <div className="flex flex-col md:flex-row items-center justify-between w-full max-w-6xl gap-12">
        
        {/* LEFT: Content */}
        <div className="text-white max-w-lg text-center md:text-left">
          {/* Logo / Brand Name */}
          <h1 className="text-5xl font-extrabold mb-4 tracking-tight">
            TALENT<span className="text-emerald-200">FLOW</span>
          </h1>

          {/* Tagline */}
          <p className="text-lg text-emerald-100 mb-6">
            Streamline your hiring process with intelligence and simplicity.
          </p>

          {/* Description */}
          <p className="text-base leading-relaxed text-emerald-50 mb-8">
            TalentFlow helps HR teams create, manage, and optimize the hiring journey — 
            from job postings to candidate assessments — all in one intuitive platform.
          </p>

          
        </div>

        {/* RIGHT: Image */}
        <div className="flex justify-center w-full md:w-1/2 animate-slide-in-right">
          <img
            src={landing}
            alt="TalentFlow platform preview"
            className="w-full max-w-md rounded-2xl"
          />
        </div>
      </div>
    </div>
  );
}

export default Home;
