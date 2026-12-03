"use client";

import { useState, useEffect } from "react";
import SearchPanel from "./SearchPanel";
import JobCard from "./JobCard";
import StatsBar from "./StatsBar";
import HistoryPanel from "./HistoryPanel";
import UrlVerifierPanel from "./UrlVerifierPanel";

const TABS = [
  { id: "fresher", label: "🎓 Freshers" },
  { id: "experienced", label: "💼 Experienced" },
  { id: "walkin", label: "🚶 Walk-Ins" },
  { id: "verify_url", label: "🔗 Verify URL" },
  { id: "history", label: "📋 History" },
];

export default function JobFinderDashboard() {
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searchMeta, setMeta] = useState(null);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState("fresher");
  const [health, setHealth] = useState(null);

  useEffect(() => {
    fetch("/api/health")
      .then((r) => r.json())
      .then((d) => setHealth(d.sources || null))
      .catch(() => {});
  }, []);

  const handleSearch = async (filters) => {
    setLoading(true);
    setError(null);
    setJobs([]);
    setMeta(null);

    try {
      const searchRes = await fetch("/api/jobs/search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(filters),
      });
      const { jobs: rawJobs, totalFound, sourceCounts, error: searchErr } = await searchRes.json();

      if (searchErr) throw new Error(searchErr);
      if (!rawJobs?.length) {
        setError("No jobs found for those filters. Try broader keywords or switch to All India / All Sources.");
        setLoading(false);
        return;
      }

      setMeta({ total: totalFound || rawJobs.length, query: filters.keywords, sourceCounts });

      setJobs(
        rawJobs.map((j) => ({
          ...j,
          status: "pending",
          isActive: false,
          verifyReason: "",
          skills: [],
          experience: "",
          formattedPost: "",
        }))
      );

      // Verify & format in parallel batches of 3
      for (let i = 0; i < rawJobs.length; i += 3) {
        const batch = rawJobs.slice(i, i + 3);

        setJobs((prev) =>
          prev.map((j) =>
            batch.find((b) => b.id === j.id) ? { ...j, status: "verifying" } : j
          )
        );

        await Promise.all(
          batch.map(async (job) => {
            try {
              const res = await fetch("/api/jobs/verify", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ job }),
              });
              const verified = await res.json();

              setJobs((prev) =>
                prev.map((j) => (j.id === job.id ? { ...j, ...verified } : j))
              );
            } catch {
              setJobs((prev) =>
                prev.map((j) =>
                  j.id === job.id
                    ? { ...j, status: "check_browser", verifyReason: "Auto-check timed out — verify in browser" }
                    : j
                )
              );
            }
          })
        );
      }
    } catch (err) {
      setError(err.message || "Search failed");
    } finally {
      setLoading(false);
    }
  };

  const activeJobs = jobs.filter((j) => j.status === "active");
  const browserCheckJobs = jobs.filter((j) => j.status === "check_browser");
  const deadJobs = jobs.filter((j) => j.status === "dead");
  const pendingJobs = jobs.filter((j) => ["pending", "verifying"].includes(j.status));
  const isSearchTrack = ["fresher", "experienced", "walkin"].includes(activeTab);

  return (
    <div className="min-h-screen bg-gray-950 text-gray-100">
      {/* Header */}
      <header className="border-b border-gray-800 bg-gray-900/80 backdrop-blur sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 py-3 flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center font-bold text-sm text-white select-none shrink-0">
              SS
            </div>
            <div>
              <h1 className="font-bold text-white leading-none text-sm">Stack School IT Jobs</h1>
              <p className="text-[11px] text-gray-400 leading-none mt-1">
                Verified Job Finder & WhatsApp Channel Formatter
              </p>
            </div>
          </div>

          {/* Navigation Tabs */}
          <nav className="flex items-center gap-1 bg-gray-800/90 rounded-xl p-1 overflow-x-auto max-w-full sm:ml-auto">
            {TABS.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTab(t.id)}
                className={`text-xs px-3 py-1.5 rounded-lg transition-colors font-medium whitespace-nowrap ${
                  activeTab === t.id
                    ? "bg-blue-600 text-white"
                    : "text-gray-400 hover:text-white"
                }`}
              >
                {t.label}
              </button>
            ))}
          </nav>
        </div>

        {/* Live Source Status Strip */}
        {health && (
          <div className="border-t border-gray-800/70 bg-gray-950/70 px-4 py-1.5">
            <div className="max-w-7xl mx-auto flex flex-wrap items-center gap-3 text-[11px] text-gray-400">
              <span className="text-green-400">● Career Sites (Greenhouse/Lever)</span>
              <span className="text-green-400">● Web & Naukri Feeds</span>
              <span className={health.nvidia ? "text-green-400" : "text-amber-400"}>
                ● NVIDIA NIM AI: {health.nvidia ? "Connected" : "Fallback Template Mode"}
              </span>
              <span className={health.adzuna ? "text-green-400" : "text-gray-500"}>
                ● Adzuna India API: {health.adzuna ? "Connected" : "Optional (Not Set)"}
              </span>
            </div>
          </div>
        )}
      </header>

      {/* Verify Any URL Tab */}
      {activeTab === "verify_url" && (
        <div className="max-w-4xl mx-auto px-4 py-6">
          <UrlVerifierPanel />
        </div>
      )}

      {/* History Tab */}
      {activeTab === "history" && (
        <div className="max-w-4xl mx-auto px-4 py-6">
          <HistoryPanel />
        </div>
      )}

      {/* Search Tracks (Freshers / Experienced / Walk-Ins) */}
      {isSearchTrack && (
        <div className="max-w-7xl mx-auto px-4 py-6 grid grid-cols-1 lg:grid-cols-[330px_1fr] gap-6">
          <aside className="lg:sticky lg:top-28 lg:self-start">
            <SearchPanel key={activeTab} track={activeTab} onSearch={handleSearch} loading={loading} />
          </aside>

          <main>
            {(jobs.length > 0 || searchMeta) && (
              <StatsBar
                total={searchMeta?.total || 0}
                active={activeJobs.length}
                checkBrowser={browserCheckJobs.length}
                dead={deadJobs.length}
                pending={pendingJobs.length}
                query={searchMeta?.query || ""}
              />
            )}

            {error && (
              <div className="bg-red-950 border border-red-800 rounded-xl p-4 text-red-300 text-sm mb-4">
                ⚠️ {error}
              </div>
            )}

            {!loading && jobs.length === 0 && !error && (
              <div className="text-center py-20 bg-gray-900/30 border border-dashed border-gray-800 rounded-2xl px-4">
                <div className="text-5xl mb-3">
                  {activeTab === "fresher" ? "🎓" : activeTab === "walkin" ? "🚶" : "💼"}
                </div>
                <p className="text-base font-medium text-gray-300">
                  {activeTab === "fresher" && "Find Active Freshers & Off-Campus Drives"}
                  {activeTab === "experienced" && "Find Active Experienced IT Roles"}
                  {activeTab === "walkin" && "Find Latest Walk-In Drives in India"}
                </p>
                <p className="text-sm mt-2 text-gray-500 max-w-md mx-auto">
                  Searches official career pages, Naukri & job feeds — verifies every apply link live, then formats it for your Stack School IT Jobs WhatsApp channel.
                </p>
              </div>
            )}

            <div className="space-y-3">
              {activeJobs.map((j) => (
                <JobCard key={j.id} job={j} />
              ))}
              {browserCheckJobs.map((j) => (
                <JobCard key={j.id} job={j} />
              ))}
              {pendingJobs.map((j) => (
                <JobCard key={j.id} job={j} />
              ))}
              {deadJobs.length > 0 && (
                <details className="mt-2">
                  <summary className="cursor-pointer text-sm text-gray-500 hover:text-gray-300 py-2 select-none">
                    🚫 {deadJobs.length} expired / closed job{deadJobs.length > 1 ? "s" : ""} filtered out — click to inspect
                  </summary>
                  <div className="space-y-3 mt-2">
                    {deadJobs.map((j) => (
                      <JobCard key={j.id} job={j} />
                    ))}
                  </div>
                </details>
              )}
            </div>
          </main>
        </div>
      )}
    </div>
  );
}
