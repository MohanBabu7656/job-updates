"use client";

import { useState } from "react";
import JobCard from "./JobCard";

export default function UrlVerifierPanel() {
  const [url, setUrl] = useState("");
  const [track, setTrack] = useState("fresher");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);

  const handleVerify = async (e) => {
    e.preventDefault();
    if (!url.trim()) return;
    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const res = await fetch("/api/jobs/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: url.trim(), track }),
      });
      const data = await res.json();
      if (!res.ok || data.error) throw new Error(data.error || "Verification failed");
      setResult(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-4">
      <form
        onSubmit={handleVerify}
        className="bg-gray-900 border border-gray-800 rounded-2xl p-5 space-y-4"
      >
        <div>
          <h2 className="font-semibold text-white text-sm">
            🔗 Verify Any Career Site / Naukri / Survey Link
          </h2>
          <p className="text-xs text-gray-400 mt-1">
            Paste any job link (Infosys Surveys, Mastercard Careers, Naukri, TCS, Greenhouse, Lever).
            We check if it is live & open to apply, strip tracking tags, and format your WhatsApp Channel post.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-[1fr_180px] gap-3">
          <input
            type="url"
            required
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="https://careers.mastercard.com/... or https://surveys.infosysapps.com/..."
            className="w-full bg-gray-800 border border-gray-700 rounded-xl px-3.5 py-2.5 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-blue-500"
          />
          <select
            value={track}
            onChange={(e) => setTrack(e.target.value)}
            className="bg-gray-800 border border-gray-700 rounded-xl px-3 py-2.5 text-sm text-white focus:outline-none focus:border-blue-500"
          >
            <option value="fresher">🎓 Freshers / Mass Hiring</option>
            <option value="experienced">💼 Experienced IT</option>
            <option value="walkin">🚶 Walk-In Drive</option>
          </select>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="bg-blue-600 hover:bg-blue-500 disabled:bg-gray-800 text-white text-sm font-semibold px-5 py-2.5 rounded-xl transition-colors inline-flex items-center gap-2"
        >
          {loading ? (
            <>
              <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              Checking Live Page & Extracting…
            </>
          ) : (
            "✅ Verify Active & Format Post"
          )}
        </button>
      </form>

      {error && (
        <div className="bg-red-950 border border-red-800 rounded-xl p-4 text-red-300 text-sm">
          ⚠️ {error}
        </div>
      )}

      {result && <JobCard job={result} defaultExpanded={true} />}
    </div>
  );
}
