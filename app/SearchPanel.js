"use client";

import { useState } from "react";

const TRACK_PRESETS = {
  fresher: [
    { label: "Software / SDE-1", keywords: "software engineer graduate trainee associate" },
    { label: "Java Fresher", keywords: "java developer fresher trainee" },
    { label: "Python Fresher", keywords: "python developer fresher trainee" },
    { label: "QA / Testing", keywords: "qa engineer tester automation" },
    { label: "Full Stack", keywords: "fullstack react node javascript" },
    { label: "Internship / PPO", keywords: "software intern internship" },
  ],
  experienced: [
    { label: "Java Spring Boot", keywords: "java spring boot microservices" },
    { label: "Python Backend", keywords: "python django fastapi backend" },
    { label: "React / Next.js", keywords: "react nextjs frontend" },
    { label: "SDET / QA", keywords: "sdet automation testing selenium" },
    { label: "DevOps / Cloud", keywords: "devops kubernetes aws docker" },
    { label: "Data Engineer", keywords: "data engineer spark sql python" },
  ],
  walkin: [
    { label: "IT Walk-In Fresher", keywords: "software developer fresher" },
    { label: "Java / Python Walk-In", keywords: "java python developer" },
    { label: "QA / Support Walk-In", keywords: "testing support engineer" },
    { label: "Mega Drive", keywords: "mega hiring drive IT" },
  ],
};

const TRACK_DEFAULTS = {
  fresher: "software engineer graduate trainee associate",
  experienced: "python java fullstack developer",
  walkin: "software developer IT",
};

export default function SearchPanel({ track, onSearch, loading }) {
  const [filters, setFilters] = useState({
    keywords: TRACK_DEFAULTS[track] || TRACK_DEFAULTS.fresher,
    location: "India",
    maxDaysOld: track === "walkin" ? 5 : 7,
    minSalaryLPA: 0,
    resultsCount: 12,
    sourceFilter: "all",
  });
  const [advanced, setAdvanced] = useState(false);

  const set = (k, v) => setFilters((f) => ({ ...f, [k]: v }));
  const presets = TRACK_PRESETS[track] || TRACK_PRESETS.fresher;

  return (
    <div className="bg-gray-900 border border-gray-800 rounded-2xl p-5 space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="font-semibold text-white text-sm">
          {track === "fresher" && "🎓 Freshers & Off-Campus"}
          {track === "experienced" && "💼 Experienced IT Jobs"}
          {track === "walkin" && "🚶 Walk-In Drive Finder"}
        </h2>
        <span className="text-[11px] text-blue-400 bg-blue-950/60 border border-blue-900 px-2 py-0.5 rounded-full">
          India
        </span>
      </div>

      {/* Quick Presets */}
      <div>
        <p className="text-xs text-gray-500 mb-2">Quick Presets</p>
        <div className="flex flex-wrap gap-1.5">
          {presets.map((p) => (
            <button
              key={p.label}
              type="button"
              onClick={() => set("keywords", p.keywords)}
              className={`text-xs px-2.5 py-1 rounded-full border transition-colors ${filters.keywords === p.keywords
                ? "bg-blue-600 border-blue-500 text-white"
                : "border-gray-700 text-gray-400 hover:border-gray-500 hover:text-white"
                }`}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {/* Keywords */}
      <div>
        <label className="block text-xs text-gray-400 mb-1">Role / Skills</label>
        <input
          value={filters.keywords}
          onChange={(e) => set("keywords", e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && !loading && onSearch({ ...filters, track })}
          placeholder="e.g. java python fresher 2025"
          className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white placeholder-gray-600 focus:outline-none focus:border-blue-500"
        />
      </div>

      {/* City + Source */}
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-xs text-gray-400 mb-1">Location</label>
          <select
            value={filters.location}
            onChange={(e) => set("location", e.target.value)}
            className="w-full bg-gray-800 border border-gray-700 rounded-lg px-2.5 py-2 text-xs text-white focus:outline-none focus:border-blue-500"
          >
            <option value="India">🇮🇳 All India</option>
            <option value="Bangalore">Bangalore</option>
            <option value="Hyderabad">Hyderabad</option>
            <option value="Pune">Pune</option>
            <option value="Chennai">Chennai</option>
            <option value="Mumbai">Mumbai</option>
            <option value="Delhi">Delhi / NCR</option>
            <option value="Kolkata">Kolkata</option>
            <option value="Remote">Remote</option>
          </select>
        </div>
        <div>
          <label className="block text-xs text-gray-400 mb-1">Sources</label>
          <select
            value={filters.sourceFilter}
            onChange={(e) => set("sourceFilter", e.target.value)}
            className="w-full bg-gray-800 border border-gray-700 rounded-lg px-2.5 py-2 text-xs text-white focus:outline-none focus:border-blue-500"
          >
            <option value="all">All Sources</option>
            <option value="career">Career Sites Only</option>
            <option value="boards">Job Boards / Naukri</option>
          </select>
        </div>
      </div>

      {/* Advanced toggle */}
      <button
        type="button"
        onClick={() => setAdvanced(!advanced)}
        className="text-xs text-gray-500 hover:text-gray-300 transition-colors flex items-center gap-1"
      >
        {advanced ? "▲ Hide options" : "▼ More options (days, salary, count)"}
      </button>

      {advanced && (
        <div className="space-y-4 pt-1 border-t border-gray-800/80">
          <div>
            <label className="block text-xs text-gray-400 mb-1">
              Posted within — <span className="text-blue-400">{filters.maxDaysOld} days</span>
            </label>
            <input
              type="range"
              min={1}
              max={14}
              value={filters.maxDaysOld}
              onChange={(e) => set("maxDaysOld", parseInt(e.target.value, 10))}
              className="w-full accent-blue-500"
            />
          </div>

          <div>
            <label className="block text-xs text-gray-400 mb-1">
              Min Salary (Adzuna) —{" "}
              <span className="text-blue-400">
                {filters.minSalaryLPA === 0 ? "Any" : `₹${filters.minSalaryLPA} LPA`}
              </span>
            </label>
            <input
              type="range"
              min={0}
              max={25}
              step={1}
              value={filters.minSalaryLPA}
              onChange={(e) => set("minSalaryLPA", parseInt(e.target.value, 10))}
              className="w-full accent-blue-500"
            />
          </div>

          <div>
            <label className="block text-xs text-gray-400 mb-1">
              Max Jobs to Verify — <span className="text-blue-400">{filters.resultsCount}</span>
            </label>
            <input
              type="range"
              min={5}
              max={20}
              step={5}
              value={filters.resultsCount}
              onChange={(e) => set("resultsCount", parseInt(e.target.value, 10))}
              className="w-full accent-blue-500"
            />
          </div>
        </div>
      )}

      <button
        type="button"
        onClick={() => onSearch({ ...filters, track })}
        disabled={loading}
        className="w-full bg-blue-600 hover:bg-blue-500 active:bg-blue-700 disabled:bg-gray-800 disabled:text-gray-600 disabled:cursor-not-allowed text-white font-semibold py-2.5 rounded-xl transition-colors flex items-center justify-center gap-2 text-sm"
      >
        {loading ? (
          <>
            <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            Searching & Verifying Links…
          </>
        ) : (
          "🔍 Search & Verify Active Jobs"
        )}
      </button>

      <p className="text-[11px] text-gray-500 text-center leading-relaxed">
        Follows redirects, verifies apply button is live, and formats in Stack School WhatsApp style.
      </p>
    </div>
  );
}
