// lib/sources.js — Multi-source Indian IT Job Search (Career Sites + Feeds + Optional Adzuna)

const BROWSER_HEADERS = {
  "User-Agent":
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
  Accept: "application/json, application/xml, text/xml, */*",
};

// Public Greenhouse / Lever career boards for companies actively hiring in India
const GREENHOUSE_BOARDS = [
  { slug: "razorpaysoftwareprivatelimited", company: "Razorpay" },
  { slug: "postman", company: "Postman" },
  { slug: "groww", company: "Groww" },
  { slug: "browserstack", company: "BrowserStack" },
  { slug: "chargebee", company: "Chargebee" },
  { slug: "phonepe", company: "PhonePe" },
  { slug: "swiggy", company: "Swiggy" },
  { slug: "meesho", company: "Meesho" },
  { slug: "zerodha", company: "Zerodha" },
  { slug: "cred", company: "CRED" },
  { slug: "gitlab", company: "GitLab" },
  { slug: "stripe", company: "Stripe" },
];

const LEVER_BOARDS = [
  { slug: "atlassian", company: "Atlassian" },
  { slug: "paytm", company: "Paytm" },
  { slug: "myntra", company: "Myntra" },
  { slug: "zepto", company: "Zepto" },
];

const INDIA_LOCATION_RE =
  /\b(india|bengaluru|bangalore|hyderabad|pune|chennai|mumbai|delhi|ncr|noida|gurgaon|gurugram|kolkata|ahmedabad|kochi|indore|jaipur|chandigarh|bhubaneswar|coimbatore|thiruvananthapuram|apac)\b/i;

const NON_INDIA_RE =
  /\b(us-|usa|united states|san francisco|new york|seattle|austin|boston|chicago|london|uk|united kingdom|canada|toronto|germany|berlin|france|paris|ireland|dublin|australia|sydney|singapore|japan|tokyo|brazil|mexico|emea|latam)\b/i;

const BLOCKED_DOMAINS_RE =
  /(instagram\.com|facebook\.com|fb\.com|youtube\.com|youtu\.be|twitter\.com|x\.com|t\.me|whatsapp\.com|reddit\.com|pinterest\.com|quora\.com)/i;

const NON_TECH_TITLE_RE =
  /\b(influencer|marketing|account executive|sales|recruiter|talent acquisition|hr |human resources|payroll|legal|counsel|attorney|facilities|office manager|receptionist|nurse|pharmacist)\b/i;

const FRESHER_RE =
  /\b(fresher|freshers|graduate|trainee|intern|entry[\s-]?level|associate|0[\s-]*1|0[\s-]*2|2024|2025|2026|campus|junior|sde[\s-]?1|get)\b/i;

const WALKIN_RE = /\b(walk[\s-]?in|walkin|mega\s+drive|direct\s+interview)\b/i;

function isConfigured(val) {
  return Boolean(
    val &&
      !val.includes("your_") &&
      !val.includes("paste_here") &&
      !val.includes("xxxx")
  );
}

export function getSourceConfigStatus() {
  return {
    adzuna:
      isConfigured(process.env.ADZUNA_APP_ID) &&
      isConfigured(process.env.ADZUNA_APP_KEY),
    nvidia: isConfigured(process.env.NVIDIA_NIM_API_KEY),
    serper: isConfigured(process.env.SERPER_API_KEY),
  };
}

function stripHtml(str = "") {
  return str
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/<[^>]+>/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function matchesQuery(text, keywords) {
  if (!keywords) return true;
  const stopWords = new Set(["or", "and", "jobs", "job", "drive", "off", "campus", "2024", "2025", "2026", "latest"]);
  const tokens = keywords
    .toLowerCase()
    .split(/[\s,]+/)
    .filter((t) => t.length >= 2 && !stopWords.has(t));
  if (tokens.length === 0) return true;
  const hay = text.toLowerCase();
  return tokens.some((t) => hay.includes(t));
}

function matchesLocation(jobLoc, requestedLoc) {
  const hay = (jobLoc || "").trim();
  if (!requestedLoc || requestedLoc === "India") {
    if (NON_INDIA_RE.test(hay) && !INDIA_LOCATION_RE.test(hay)) return false;
    return INDIA_LOCATION_RE.test(hay || "India");
  }
  const lower = hay.toLowerCase();
  const reqLower = requestedLoc.toLowerCase();
  if (reqLower === "bangalore") {
    return lower.includes("bangalore") || lower.includes("bengaluru");
  }
  if (reqLower === "delhi") {
    return /delhi|ncr|noida|gurgaon|gurugram/i.test(lower);
  }
  if (reqLower === "remote") {
    return lower.includes("remote") && !NON_INDIA_RE.test(hay);
  }
  return lower.includes(reqLower);
}

function matchesTrack(job, track) {
  if (BLOCKED_DOMAINS_RE.test(job.redirect_url || "")) return false;
  if (NON_TECH_TITLE_RE.test(job.title || "")) return false;
  const hay = `${job.title} ${job.description} ${job.category || ""}`;
  if (track === "walkin") return WALKIN_RE.test(hay);
  if (track === "fresher") {
    if (/\b(senior|sr\.|lead|principal|staff|architect|manager|director|vp|head|5\+|6\+|7\+|8\+)\b/i.test(job.title)) {
      return false;
    }
    return FRESHER_RE.test(hay) || !/\b(3\+|4\+|5\+)\s*years?/i.test(hay);
  }
  if (track === "experienced") {
    return !/\b(intern|internship)\b/i.test(job.title);
  }
  return true;
}

// ── 1. Direct Company Career Boards (Greenhouse) ──────────────────────
async function searchGreenhouse({ keywords, location, track, maxDaysOld }) {
  if (track === "walkin") return []; // Greenhouse boards rarely list walk-ins
  const cutoff = Date.now() - (maxDaysOld || 14) * 86400000;

  const settled = await Promise.allSettled(
    GREENHOUSE_BOARDS.map(async ({ slug, company }) => {
      const res = await fetch(
        `https://boards-api.greenhouse.io/v1/boards/${slug}/jobs?content=true`,
        { headers: BROWSER_HEADERS, signal: AbortSignal.timeout(6000), cache: "no-store" }
      );
      if (!res.ok) return [];
      const data = await res.json();
      return (data.jobs || [])
        .filter((j) => {
          const loc = j.location?.name || "";
          const updated = new Date(j.updated_at || Date.now()).getTime();
          if (updated < cutoff) return false;
          if (!matchesLocation(loc, location)) return false;
          const desc = stripHtml(j.content || "");
          return matchesQuery(`${j.title} ${desc}`, keywords);
        })
        .slice(0, 4)
        .map((j) => ({
          id: `gh-${slug}-${j.id}`,
          title: j.title,
          company,
          location: j.location?.name || "India",
          description: stripHtml(j.content || "").slice(0, 1800),
          redirect_url: j.absolute_url,
          created: j.updated_at || new Date().toISOString(),
          source: "Career Site (Greenhouse)",
          sourceType: "career",
          track,
        }));
    })
  );

  return settled
    .filter((r) => r.status === "fulfilled")
    .flatMap((r) => r.value);
}

// ── 2. Direct Company Career Boards (Lever) ───────────────────────────
async function searchLever({ keywords, location, track, maxDaysOld }) {
  if (track === "walkin") return [];
  const cutoff = Date.now() - (maxDaysOld || 14) * 86400000;

  const settled = await Promise.allSettled(
    LEVER_BOARDS.map(async ({ slug, company }) => {
      const res = await fetch(
        `https://api.lever.co/v0/postings/${slug}?mode=json`,
        { headers: BROWSER_HEADERS, signal: AbortSignal.timeout(6000), cache: "no-store" }
      );
      if (!res.ok) return [];
      const list = await res.json();
      if (!Array.isArray(list)) return [];
      return list
        .filter((j) => {
          const loc = j.categories?.location || "";
          if ((j.createdAt || Date.now()) < cutoff) return false;
          if (!matchesLocation(loc, location)) return false;
          const desc = stripHtml(j.descriptionPlain || j.description || "");
          return matchesQuery(`${j.text} ${desc}`, keywords);
        })
        .slice(0, 4)
        .map((j) => ({
          id: `lever-${slug}-${j.id}`,
          title: j.text,
          company,
          location: j.categories?.location || "India",
          description: stripHtml(j.descriptionPlain || j.description || "").slice(0, 1800),
          redirect_url: j.hostedUrl,
          created: j.createdAt ? new Date(j.createdAt).toISOString() : new Date().toISOString(),
          source: "Career Site (Lever)",
          sourceType: "career",
          track,
        }));
    })
  );

  return settled
    .filter((r) => r.status === "fulfilled")
    .flatMap((r) => r.value);
}

// ── 3. Google News / Web Job Discovery RSS (Freshers, Walk-Ins, Naukri) ─
function parseRssItems(xml) {
  const items = [];
  const itemMatches = xml.match(/<item>([\s\S]*?)<\/item>/g) || [];
  for (const raw of itemMatches) {
    const title = stripHtml((raw.match(/<title>([\s\S]*?)<\/title>/) || [])[1] || "");
    const link = stripHtml((raw.match(/<link>([\s\S]*?)<\/link>/) || [])[1] || "");
    const pubDate = stripHtml((raw.match(/<pubDate>([\s\S]*?)<\/pubDate>/) || [])[1] || "");
    const desc = stripHtml((raw.match(/<description>([\s\S]*?)<\/description>/) || [])[1] || "");
    const source = stripHtml((raw.match(/<source[^>]*>([\s\S]*?)<\/source>/) || [])[1] || "Web");
    if (title && link) {
      items.push({ title, link, pubDate, desc, source });
    }
  }
  return items;
}

async function searchWebFeeds({ keywords, location, track, maxDaysOld, sourceFilter }) {
  const loc = location === "India" ? "India" : location;
  const days = Math.min(maxDaysOld || 7, 14);
  const queries = [];

  if (track === "fresher") {
    queries.push(`${keywords} off campus drive fresher 2025 2026 ${loc} when:${days}d`);
    if (sourceFilter !== "career") {
      queries.push(`site:naukri.com ${keywords} fresher ${loc} when:${days}d`);
    }
  } else if (track === "walkin") {
    queries.push(`"walk-in" OR "walkin" ${keywords} IT drive ${loc} when:${days}d`);
    queries.push(`site:naukri.com walkin ${keywords} ${loc} when:${days}d`);
  } else {
    queries.push(`${keywords} hiring ${loc} careers apply when:${days}d`);
    if (sourceFilter !== "career") {
      queries.push(`site:naukri.com ${keywords} ${loc} when:${days}d`);
    }
  }

  const settled = await Promise.allSettled(
    queries.map(async (q, idx) => {
      const url = `https://news.google.com/rss/search?q=${encodeURIComponent(q)}&hl=en-IN&gl=IN&ceid=IN:en`;
      const res = await fetch(url, {
        headers: BROWSER_HEADERS,
        signal: AbortSignal.timeout(7000),
        cache: "no-store",
      });
      if (!res.ok) return [];
      const xml = await res.text();
      return parseRssItems(xml)
        .slice(0, 6)
        .map((item, jIdx) => {
          // Clean "Title - Publisher" format
          const parts = item.title.split(" - ");
          const cleanTitle = parts.length > 1 ? parts.slice(0, -1).join(" - ") : item.title;
          const publisher = parts.length > 1 ? parts[parts.length - 1] : item.source;
          return {
            id: `feed-${idx}-${jIdx}-${Buffer.from(item.link).toString("base64").slice(0, 12)}`,
            title: cleanTitle,
            company: publisher || "Check Listing",
            location: loc,
            description: item.desc || cleanTitle,
            redirect_url: item.link,
            created: item.pubDate ? new Date(item.pubDate).toISOString() : new Date().toISOString(),
            source: publisher?.toLowerCase().includes("naukri") ? "Naukri" : `Web (${publisher})`,
            sourceType: publisher?.toLowerCase().includes("naukri") ? "naukri" : "web",
            track,
          };
        });
    })
  );

  return settled
    .filter((r) => r.status === "fulfilled")
    .flatMap((r) => r.value);
}

// ── 4. Remotive Free API (Remote Tech Jobs) ───────────────────────────
async function searchRemotive({ keywords, track }) {
  if (track === "walkin") return [];
  try {
    const res = await fetch(
      `https://remotive.com/api/remote-jobs?search=${encodeURIComponent(keywords || "developer")}&limit=10`,
      { headers: BROWSER_HEADERS, signal: AbortSignal.timeout(6000), cache: "no-store" }
    );
    if (!res.ok) return [];
    const data = await res.json();
    return (data.jobs || [])
      .filter((j) =>
        /worldwide|anywhere|india|apac|asia/i.test(j.candidate_required_location || "")
      )
      .slice(0, 5)
      .map((j) => ({
        id: `remotive-${j.id}`,
        title: j.title,
        company: j.company_name,
        location: j.candidate_required_location || "Remote",
        description: stripHtml(j.description || "").slice(0, 1800),
        redirect_url: j.url,
        created: j.publication_date || new Date().toISOString(),
        source: "Remotive (Remote)",
        sourceType: "board",
        track,
      }));
  } catch {
    return [];
  }
}

// ── 5. Optional Adzuna India API (Used if valid keys are configured) ──
async function searchAdzuna({ keywords, location, maxDaysOld, minSalaryLPA, resultsCount, track }) {
  const APP_ID = process.env.ADZUNA_APP_ID;
  const APP_KEY = process.env.ADZUNA_APP_KEY;
  if (!isConfigured(APP_ID) || !isConfigured(APP_KEY)) return [];

  let q = keywords || "software developer";
  if (track === "fresher") q += " fresher graduate trainee";
  if (track === "walkin") q += " walkin OR walk-in";

  const params = new URLSearchParams({
    app_id: APP_ID,
    app_key: APP_KEY,
    results_per_page: String(Math.min(resultsCount || 10, 20)),
    what: q.trim(),
    where: location || "India",
    max_days_old: String(maxDaysOld || 7),
    sort_by: "date",
  });
  if ((minSalaryLPA || 0) > 0) params.set("salary_min", String(minSalaryLPA * 100000));

  try {
    const res = await fetch(
      `https://api.adzuna.com/v1/api/jobs/in/search/1?${params}`,
      { signal: AbortSignal.timeout(7000), cache: "no-store" }
    );
    if (!res.ok) return [];
    const data = await res.json();
    return (data.results || []).map((j) => ({
      id: `adzuna-${j.id}`,
      title: j.title || "Unknown Title",
      company: j.company?.display_name || "Unknown Company",
      location: j.location?.display_name || location,
      salary_min: j.salary_min || undefined,
      salary_max: j.salary_max || undefined,
      description: stripHtml(j.description || ""),
      redirect_url: j.redirect_url || "",
      created: j.created || new Date().toISOString(),
      category: j.category?.label || "IT Jobs",
      source: "Adzuna India",
      sourceType: "board",
      track,
    }));
  } catch {
    return [];
  }
}

// ── 6. Optional Serper.dev Google Search (if SERPER_API_KEY is set) ───
async function searchSerper({ keywords, location, track }) {
  const key = process.env.SERPER_API_KEY;
  if (!isConfigured(key)) return [];

  const loc = location === "India" ? "India" : location;
  let q = `${keywords} jobs ${loc}`;
  if (track === "fresher") q = `${keywords} fresher off campus drive 2025 2026 apply ${loc}`;
  if (track === "walkin") q = `"walk-in" ${keywords} ${loc} interview date`;

  try {
    const res = await fetch("https://google.serper.dev/search", {
      method: "POST",
      headers: { "X-API-KEY": key, "Content-Type": "application/json" },
      body: JSON.stringify({ q, gl: "in", num: 10, tbs: "qdr:w" }),
      signal: AbortSignal.timeout(7000),
    });
    if (!res.ok) return [];
    const data = await res.json();
    return (data.organic || []).map((r, idx) => ({
      id: `serper-${idx}-${Buffer.from(r.link).toString("base64").slice(0, 10)}`,
      title: r.title,
      company: new URL(r.link).hostname.replace(/^www\./, ""),
      location: loc,
      description: r.snippet || "",
      redirect_url: r.link,
      created: new Date().toISOString(),
      source: r.link.includes("naukri.com") ? "Naukri (Google)" : "Career / Web",
      sourceType: r.link.includes("naukri.com") ? "naukri" : "career",
      track,
    }));
  } catch {
    return [];
  }
}

// ── Main Multi-Source Search Orchestrator ─────────────────────────────
export async function searchAllSources(filters) {
  const {
    keywords = "python java developer",
    location = "India",
    maxDaysOld = 7,
    minSalaryLPA = 0,
    resultsCount = 12,
    track = "fresher", // "fresher" | "experienced" | "walkin"
    sourceFilter = "all", // "all" | "career" | "boards"
  } = filters;

  const tasks = [];
  if (sourceFilter === "all" || sourceFilter === "career") {
    tasks.push(searchGreenhouse({ keywords, location, track, maxDaysOld }));
    tasks.push(searchLever({ keywords, location, track, maxDaysOld }));
    tasks.push(searchSerper({ keywords, location, track }));
  }
  if (sourceFilter === "all" || sourceFilter === "boards") {
    tasks.push(searchAdzuna({ keywords, location, maxDaysOld, minSalaryLPA, resultsCount, track }));
    tasks.push(searchRemotive({ keywords, track }));
  }
  // Web feeds cover off-campus drives, walk-ins, and Naukri links
  tasks.push(searchWebFeeds({ keywords, location, track, maxDaysOld, sourceFilter }));

  const results = await Promise.allSettled(tasks);
  let combined = results
    .filter((r) => r.status === "fulfilled")
    .flatMap((r) => r.value)
    .filter(
      (j) =>
        !BLOCKED_DOMAINS_RE.test(j.redirect_url || "") &&
        !NON_TECH_TITLE_RE.test(j.title || "")
    );

  // Filter by track relevance, keeping at least raw tech matches if track filter is strict
  const trackFiltered = combined.filter((j) => matchesTrack(j, track));
  if (trackFiltered.length >= 2) {
    combined = trackFiltered;
  }

  // Deduplicate by normalized URL or title+company
  const seen = new Set();
  const deduped = [];
  for (const job of combined) {
    const key = `${job.title.toLowerCase().slice(0, 40)}::${job.company.toLowerCase().slice(0, 20)}`;
    if (!job.redirect_url || seen.has(job.redirect_url) || seen.has(key)) continue;
    seen.add(job.redirect_url);
    seen.add(key);
    deduped.push(job);
  }

  // Sort newest first, prioritizing direct career sites
  deduped.sort((a, b) => {
    if (a.sourceType === "career" && b.sourceType !== "career") return -1;
    if (b.sourceType === "career" && a.sourceType !== "career") return 1;
    return new Date(b.created).getTime() - new Date(a.created).getTime();
  });

  const limited = deduped.slice(0, Math.min(resultsCount || 12, 25));

  // Count jobs per source
  const sourceCounts = {};
  for (const j of limited) {
    sourceCounts[j.source] = (sourceCounts[j.source] || 0) + 1;
  }

  return {
    jobs: limited,
    totalFound: deduped.length,
    sourceCounts,
    config: getSourceConfigStatus(),
  };
}
