"use client";

import { useState } from "react";

const STATUS = {
  pending: { label: "Queued", bg: "bg-gray-800", dot: "bg-gray-500", text: "text-gray-400" },
  verifying: { label: "Verifying Link…", bg: "bg-blue-950/60", dot: "bg-blue-400 animate-pulse", text: "text-blue-300" },
  active: { label: "✅ Active & Verified", bg: "bg-green-950/70", dot: "bg-green-400", text: "text-green-400" },
  check_browser: { label: "🌐 Open in Browser to Verify", bg: "bg-amber-950/60", dot: "bg-amber-400", text: "text-amber-300" },
  dead: { label: "🚫 Expired / Closed", bg: "bg-red-950/60", dot: "bg-red-500", text: "text-red-400" },
};

const STYLES = [
  { id: "mass_hiring", label: "💥 Mass Hiring" },
  { id: "corporate", label: "🏢 Corporate" },
  { id: "walkin", label: "🚶 Walk-In" },
];

function timeAgo(dateStr) {
  if (!dateStr) return "";
  const diff = Date.now() - new Date(dateStr).getTime();
  const h = Math.floor(diff / 3600000);
  const d = Math.floor(diff / 86400000);
  if (h < 1) return "Just now";
  if (h < 24) return `${h}h ago`;
  return `${d}d ago`;
}

function saveToHistory(job, text) {
  try {
    const history = JSON.parse(localStorage.getItem("posted_jobs") || "[]");
    const entry = {
      id: job.id,
      title: job.title,
      company: job.company,
      url: job.cleanUrl || job.redirect_url,
      postedAt: new Date().toISOString(),
      post: text,
    };
    const updated = [entry, ...history.filter((h) => h.id !== job.id)].slice(0, 50);
    localStorage.setItem("posted_jobs", JSON.stringify(updated));
  } catch {
    // ignore storage errors
  }
}

export default function JobCard({ job, defaultExpanded = false }) {
  const defaultStyle =
    job.track === "walkin"
      ? "walkin"
      : job.track === "fresher"
        ? "mass_hiring"
        : "corporate";

  const [style, setStyle] = useState(defaultStyle);
  const [editedPost, setEditedPost] = useState(null);
  const [copied, setCopied] = useState(false);
  const [expanded, setExpanded] = useState(defaultExpanded);
  const [posted, setPosted] = useState(false);

  const draftPost = editedPost ?? job.formats?.[style] ?? job.formattedPost ?? "";

  const cfg = STATUS[job.status] || STATUS.pending;
  const isLoading = ["pending", "verifying"].includes(job.status);
  const canPost = job.status === "active" || job.status === "check_browser";
  const applyUrl = job.cleanUrl || job.redirect_url;

  const copy = async () => {
    if (!draftPost) return;
    await navigator.clipboard.writeText(draftPost);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const openWhatsAppShare = () => {
    if (!draftPost) return;
    window.open(`https://wa.me/?text=${encodeURIComponent(draftPost)}`, "_blank", "noopener,noreferrer");
  };

  const markPosted = () => {
    saveToHistory(job, draftPost);
    setPosted(true);
  };

  return (
    <div
      className={`bg-gray-900 border rounded-xl overflow-hidden transition-all ${job.status === "active"
        ? "border-gray-700 hover:border-gray-600 shadow-sm"
        : job.status === "check_browser"
          ? "border-amber-900/60 hover:border-amber-700/70"
          : job.status === "dead"
            ? "border-gray-800/40 opacity-60"
            : "border-gray-800"
        } ${posted ? "ring-1 ring-green-600/60" : ""}`}
    >
      {/* Card Header */}
      <div className="p-4">
        <div className="flex items-start gap-3">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1.5 flex-wrap">
              <span className={`inline-flex items-center gap-1.5 text-xs px-2.5 py-0.5 rounded-full ${cfg.bg} ${cfg.text}`}>
                <span className={`w-1.5 h-1.5 rounded-full ${cfg.dot}`} />
                {cfg.label}
              </span>
              {job.source && (
                <span
                  className={`text-[11px] px-2 py-0.5 rounded-full border ${
                    job.trustTier === "official"
                      ? "bg-indigo-950/70 text-indigo-300 border-indigo-800/60"
                      : "bg-gray-800 text-gray-300 border-gray-700"
                  }`}
                >
                  {job.trustTier === "official" ? `🏛 ${job.source}` : job.source}
                </span>
              )}
              {job.companyType && (
                <span className="text-[11px] bg-purple-950/50 text-purple-300 border border-purple-900/50 px-2 py-0.5 rounded-full">
                  {job.companyType}
                </span>
              )}
              {job.created && (
                <span className="text-xs text-gray-500">{timeAgo(job.created)}</span>
              )}
              {job.postedDate && (
                <span className="text-[11px] text-gray-400 bg-gray-800/80 px-2 py-0.5 rounded">
                  📅 Posted: {job.postedDate}
                </span>
              )}
              {job.expiryDate && (
                <span className="text-[11px] text-amber-300 bg-amber-950/60 border border-amber-900/50 px-2 py-0.5 rounded">
                  ⏳ Expires: {job.expiryDate}
                </span>
              )}
              {posted && (
                <span className="text-xs text-green-400 bg-green-950/70 px-2 py-0.5 rounded-full">
                  📤 Saved to History
                </span>
              )}
            </div>

            <h3 className="font-semibold text-white text-sm leading-snug">{job.title}</h3>
            <p className="text-xs text-gray-400 mt-0.5">
              {job.company} · {job.location}
              {job.batches ? ` · Batch: ${job.batches}` : ""}
            </p>
          </div>

          {job.salaryText && job.salaryText !== "Not disclosed" && (
            <span className="text-xs font-semibold text-green-400 bg-green-950/60 border border-green-900/50 px-2.5 py-1 rounded-lg shrink-0 whitespace-nowrap">
              {job.salaryText}
            </span>
          )}
        </div>

        {/* Loading skeleton */}
        {isLoading && (
          <div className="mt-3 space-y-1.5 animate-pulse">
            <div className="h-2.5 bg-gray-800 rounded w-2/3" />
            <div className="h-2.5 bg-gray-800 rounded w-1/2" />
          </div>
        )}

        {/* Verification Checks */}
        {!isLoading && job.checks?.length > 0 && (
          <div className="mt-2.5 flex flex-wrap gap-1.5">
            {job.checks.map((c, idx) => (
              <span
                key={idx}
                className={`text-[11px] px-2 py-0.5 rounded border ${c.ok === true
                  ? "bg-green-950/40 text-green-400 border-green-900/50"
                  : c.ok === false
                    ? "bg-red-950/40 text-red-400 border-red-900/50"
                    : "bg-amber-950/40 text-amber-300 border-amber-900/50"
                  }`}
              >
                {c.ok === true ? "✓" : c.ok === false ? "✕" : "?"} {c.label}
              </span>
            ))}
          </div>
        )}

        {/* Skills + experience */}
        {canPost && job.skills?.length > 0 && (
          <div className="mt-2.5 flex flex-wrap gap-1.5">
            {job.skills.map((s) => (
              <span key={s} className="text-[11px] bg-blue-950/50 text-blue-300 border border-blue-900/50 px-2 py-0.5 rounded-full">
                {s}
              </span>
            ))}
            {job.experience && job.experience !== "Check official link" && (
              <span className="text-[11px] bg-gray-800 text-gray-300 px-2 py-0.5 rounded-full">
                💼 {job.experience}
              </span>
            )}
          </div>
        )}

        {/* Verification reason */}
        {!isLoading && job.verifyReason && (
          <p className={`mt-2 text-xs ${job.status === "dead" ? "text-red-400" : job.status === "check_browser" ? "text-amber-300" : "text-gray-500"}`}>
            {job.verifyReason}
          </p>
        )}
      </div>

      {/* Action Bar */}
      {canPost && (
        <div className="border-t border-gray-800 px-4 py-2.5 flex items-center gap-2 flex-wrap">
          <a
            href={applyUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs text-blue-400 hover:text-blue-300 transition-colors font-medium"
          >
            🔗 Open Link in Browser ↗
          </a>

          <div className="ml-auto flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={() => setExpanded(!expanded)}
              className="text-xs text-gray-300 hover:text-white px-2.5 py-1 rounded-lg border border-gray-700 hover:border-gray-500 transition-colors"
            >
              {expanded ? "▲ Hide Post" : "👁 Edit / Preview Post"}
            </button>
            <button
              type="button"
              onClick={copy}
              className="text-xs bg-blue-600 hover:bg-blue-500 text-white px-3 py-1 rounded-lg transition-colors font-medium"
            >
              {copied ? "✅ Copied!" : "📋 Copy WhatsApp Post"}
            </button>
            {!posted && (
              <button
                type="button"
                onClick={markPosted}
                className="text-xs bg-green-800 hover:bg-green-700 text-green-100 px-2.5 py-1 rounded-lg transition-colors"
              >
                📤 Mark Posted
              </button>
            )}
          </div>
        </div>
      )}

      {/* WhatsApp Post Preview & Editor */}
      {expanded && canPost && (
        <div className="border-t border-gray-800 bg-black/40 p-4 space-y-3">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <span className="text-xs text-gray-400 font-medium">
              📱 Stack School IT Jobs — Template Style
            </span>
            <div className="flex items-center gap-1 bg-gray-900 p-1 rounded-lg border border-gray-800">
              {STYLES.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => {
                    setStyle(s.id);
                    setEditedPost(null);
                  }}
                  className={`text-[11px] px-2 py-1 rounded-md transition-colors ${style === s.id
                    ? "bg-blue-600 text-white"
                    : "text-gray-400 hover:text-white"
                    }`}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>

          <textarea
            value={draftPost}
            onChange={(e) => setEditedPost(e.target.value)}
            rows={13}
            className="w-full text-sm text-gray-100 font-sans leading-relaxed bg-gray-900 rounded-lg p-3 border border-gray-800 focus:outline-none focus:border-blue-500"
          />

          <div className="flex items-center justify-between gap-2 flex-wrap">
            <span className="text-[11px] text-gray-500">
              Edit any line above before copying. Tracking params like fbclid are auto-removed.
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={openWhatsAppShare}
                className="text-xs bg-emerald-700 hover:bg-emerald-600 text-white px-3 py-1.5 rounded-lg transition-colors"
              >
                📲 Send to WhatsApp
              </button>
              <button
                type="button"
                onClick={copy}
                className="text-xs bg-blue-600 hover:bg-blue-500 text-white px-3 py-1.5 rounded-lg transition-colors font-medium"
              >
                {copied ? "✅ Copied!" : "📋 Copy Message"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
