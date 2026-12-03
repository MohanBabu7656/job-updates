// lib/sources.js — Official Career Portals (Greenhouse, Lever, SmartRecruiters, Ashby) + Reputed Job Boards

const BROWSER_HEADERS = {
  "User-Agent":
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
  Accept: "application/json, application/xml, text/xml, */*",
};

// ── Official Company Career Boards (Public ATS JSON APIs) ─────────────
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
  { slug: "coinbase", company: "Coinbase" },
  { slug: "databricks", company: "Databricks" },
  { slug: "rubrik", company: "Rubrik" },
];

const LEVER_BOARDS = [
  { slug: "atlassian", company: "Atlassian" },
  { slug: "paytm", company: "Paytm" },
  { slug: "myntra", company: "Myntra" },
  { slug: "zepto", company: "Zepto" },
  { slug: "highradius", company: "HighRadius" },
];

const SMARTRECRUITERS_BOARDS = [
  { slug: "BoschGroup", company: "Bosch" },
  { slug: "PublicisSapient", company: "Publicis Sapient" },
  { slug: "Sapiens", company: "Sapiens" },
  { slug: "WesternDigital", company: "Western Digital" },
  { slug: "ServiceNow", company: "ServiceNow" },
];

// Official Enterprise Workday Portals (direct /wday/cxs JSON API -> exact job URLs)
const WORKDAY_BOARDS = [
  { tenant: "visa", wd: "wd5", board: "Visa", company: "Visa" },
  { tenant: "mastercard", wd: "wd1", board: "External", company: "Mastercard" },
  { tenant: "nvidia", wd: "wd5", board: "NVIDIAExternalCareerSite", company: "NVIDIA" },
  { tenant: "salesforce", wd: "wd12", board: "External_Career_Site", company: "Salesforce" },
  { tenant: "adobe", wd: "wd5", board: "external_experienced", company: "Adobe" },
  { tenant: "walmart", wd: "wd5", board: "WalmartExternal", company: "Walmart Global Tech" },
  { tenant: "paypal", wd: "wd1", board: "jobs", company: "PayPal" },
  { tenant: "dell", wd: "wd1", board: "External", company: "Dell" },
  { tenant: "accenture", wd: "wd103", board: "AccentureCareers", company: "Accenture" },
  { tenant: "pwc", wd: "wd3", board: "Global_Experienced_Careers", company: "PwC" },
  { tenant: "citi", wd: "wd5", board: "2", company: "Citi" },
  { tenant: "target", wd: "wd5", board: "targetcareers", company: "Target" },
];

const ASHBY_BOARDS = [
  { slug: "dezerv", company: "Dezerv" },
  { slug: "kula", company: "Kula" },
  { slug: "sprinto", company: "Sprinto" },
];

const TOP_COMPANY_CAREER_SITES =
  "site:accenture.com OR site:apply.deloitte.com OR site:careers.techmahindra.com OR site:tcs.com OR site:infosys.com OR site:careers.wipro.com OR site:careers.cognizant.com OR site:careers.mastercard.com OR site:amazon.jobs OR site:jobs.cisco.com OR site:careers.microsoft.com OR site:careers.ibm.com OR site:careers.societegenerale.com OR site:jobs.sap.com";

const UNIVERSAL_ATS_SITES =
  "site:myworkdayjobs.com OR site:boards.greenhouse.io OR site:jobs.lever.co OR site:jobs.smartrecruiters.com OR site:jobs.ashbyhq.com OR site:taleo.net OR site:icims.com";

const INDIA_LOCATION_RE =
  /\b(india|bengaluru|bangalore|hyderabad|pune|chennai|mumbai|delhi|ncr|noida|gurgaon|gurugram|kolkata|ahmedabad|kochi|indore|jaipur|chandigarh|bhubaneswar|coimbatore|thiruvananthapuram|apac)\b/i;

const NON_INDIA_RE =
  /\b(us-|usa|united states|san francisco|new york|seattle|austin|boston|chicago|london|uk|united kingdom|canada|toronto|germany|berlin|france|paris|ireland|dublin|australia|sydney|singapore|japan|tokyo|brazil|mexico|emea|latam)\b/i;

// Block social media, video reels, and clickbait off-campus blog aggregators
const BLOCKED_DOMAINS_RE =
  /(instagram\.com|facebook\.com|fb\.com|youtube\.com|youtu\.be|twitter\.com|x\.com|t\.me|whatsapp\.com|reddit\.com|pinterest\.com|quora\.com|offcampusjobs4u|freshersnow|freshersvoice|geeksgod|prepinsta|jobriya|sarkari|blogspot\.com|wordpress\.com|medium\.com)/i;

// Only allow official career portals or reputed job boards when coming from web feeds
const TRUSTED_WEB_DOMAINS_RE =
  /(greenhouse\.io|lever\.co|myworkdayjobs\.com|smartrecruiters\.com|ashbyhq\.com|icims\.com|taleo\.net|successfactors\.|naukri\.com|indeed\.|foundit\.in|internshala\.com|wellfound\.com|instahyre\.com|timesjobs\.com|shine\.com|accenture\.com|deloitte\.com|techmahindra\.com|tcs\.com|infosys\.com|wipro\.com|cognizant\.com|mastercard\.com|amazon\.jobs|cisco\.com|microsoft\.com|ibm\.com|oracle\.com|sap\.com|societegenerale\.com|jpmorgan\.com|goldmansachs\.com|morganstanley\.com|wellsfargo\.com|barclays\.com|hsbc\.com|capgemini\.com|hcltech\.com|salesforce\.com|adobe\.com|nvidia\.com|qualcomm\.com|paypal\.com|walmart\.com|careers\.|jobs\.)/i;

const NON_TECH_TITLE_RE =
  /\b(influencer|marketing|account executive|sales|business development|recruiter|talent acquisition|hr |human resources|payroll|legal|counsel|attorney|facilities|office manager|receptionist|nurse|pharmacist|graphic designer|content writer|video editor)\b/i;

const SENIOR_TITLE_RE =
  /\b(senior|sr\.|lead|principal|staff|architect|manager|director|vp|head|chief|5\+|6\+|7\+|8\+|iii|iv)\b/i;

const FRESHER_RE =
  /\b(fresher|freshers|graduate|trainee|intern|entry[\s-]?level|associate|0[\s-]*1|0[\s-]*2|2024|2025|2026|campus|junior|sde[\s-]?1|sde\s*i\b|software engineer i\b|get\b)/i;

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

function matchesQuery(text, keywords, track) {
  if (!keywords) return true;
  const stopWords = new Set([
    "or", "and", "jobs", "job", "drive", "off", "campus",
    "2024", "2025", "2026", "latest", "fresher", "freshers", "walkin", "walk-in",
  ]);
  const tokens = keywords
    .toLowerCase()
    .split(/[\s,/]+/)
    .filter((t) => t.length >= 2 && !stopWords.has(t));

  // If user searched generic fresher/walk-in terms, match core IT engineering roles
  const effectiveTokens =
    tokens.length > 0
      ? tokens
      : track === "fresher" || track === "walkin"
      ? ["software", "developer", "engineer", "java", "python", "qa", "analyst", "data"]
      : ["software", "developer", "engineer"];

  const hay = text.toLowerCase();
  return effectiveTokens.some((t) => hay.includes(t));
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

function extractCompanyFromListing(title = "", publisher = "", url = "") {
  const genericPublishers = /^(google\.com|news\.google\.com|naukri\.com|foundit\.in|indeed\.com|timesjobs\.com|internshala\.com|instahyre\.com|web|official portal)$/i;

  // Try "Role - Company - City" or "Role | Company" or "Role at Company"
  const atMatch = title.match(/\bat\s+([A-Z][A-Za-z0-9&.\s]{1,30}?)(?:\s*[-–|,(]|$)/);
  if (atMatch) return atMatch[1].trim();

  const dashParts = title.split(/\s+[-–|]\s+/).map((s) => s.trim()).filter(Boolean);
  const nonCompanyRe = /\b(bengaluru|bangalore|hyderabad|pune|chennai|mumbai|delhi|ncr|noida|gurgaon|gurugram|kolkata|ahmedabad|india|remote|years?|fresher|intern|full\s*time)\b/i;
  for (const candidate of dashParts.slice(1)) {
    if (candidate.length >= 2 && candidate.length <= 35 && !nonCompanyRe.test(candidate)) {
      return candidate;
    }
  }

  // Try extracting known company from domain
  const domainMatch = `${publisher} ${url}`.match(
    /\b(accenture|deloitte|tcs|techmahindra|infosys|wipro|cognizant|mastercard|amazon|cisco|microsoft|ibm|oracle|sap|societegenerale|jpmorgan|goldmansachs|morganstanley|wellsfargo|barclays|hsbc|capgemini|hcltech|salesforce|adobe|nvidia|qualcomm|paypal|walmart|flipkart|paytm|zomato|swiggy|razorpay|groww)\b/i
  );
  if (domainMatch) {
    const name = domainMatch[1];
    return name.length <= 3 ? name.toUpperCase() : name.charAt(0).toUpperCase() + name.slice(1);
  }

  if (publisher && !genericPublishers.test(publisher.trim())) {
    return publisher.trim();
  }
  return "Check Official Link";
}

function matchesTrack(job, track) {
  if (BLOCKED_DOMAINS_RE.test(job.redirect_url || "")) return false;
  if (NON_TECH_TITLE_RE.test(job.title || "")) return false;
  const hay = `${job.title} ${job.description} ${job.redirect_url || ""} ${job.category || ""}`;
  if (track === "walkin") return WALKIN_RE.test(hay);
  if (track === "fresher") {
    if (SENIOR_TITLE_RE.test(job.title || "")) return false;
    // Reject experienced listings like "6-to-9-years" or "3+ years" in title/URL/desc
    if (/\b([3-9]|1\d)\s*(?:-|–|to)\s*\d+\s*years?\b/i.test(hay)) return false;
    if (/\b([3-9]|1\d)\+\s*years?\b/i.test(hay)) return false;
    return FRESHER_RE.test(hay) || !/\b([3-9]|1\d)\+?\s*years?/i.test(hay);
  }
  if (track === "experienced") {
    return !/\b(intern|internship)\b/i.test(job.title || "");
  }
  return true;
}

// ── 1. Greenhouse Official Career Portals ─────────────────────────────
async function searchGreenhouse({ keywords, location, track, maxDaysOld }) {
  if (track === "walkin") return [];
  const cutoff = Date.now() - Math.max(maxDaysOld || 14, 14) * 86400000;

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
          return matchesQuery(`${j.title} ${desc}`, keywords, track);
        })
        .slice(0, 4)
        .map((j) => ({
          id: `gh-${slug}-${j.id}`,
          title: j.title,
          company,
          location: j.location?.name || "India",
          description: stripHtml(j.content || "").slice(0, 2000),
          redirect_url: j.absolute_url,
          created: j.updated_at || new Date().toISOString(),
          source: "Official Career Site",
          sourceType: "career",
          trustTier: "official",
          track,
        }));
    })
  );

  return settled.filter((r) => r.status === "fulfilled").flatMap((r) => r.value);
}

// ── 2. Lever Official Career Portals ──────────────────────────────────
async function searchLever({ keywords, location, track, maxDaysOld }) {
  if (track === "walkin") return [];
  const cutoff = Date.now() - Math.max(maxDaysOld || 14, 14) * 86400000;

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
          return matchesQuery(`${j.text} ${desc}`, keywords, track);
        })
        .slice(0, 4)
        .map((j) => ({
          id: `lever-${slug}-${j.id}`,
          title: j.text,
          company,
          location: j.categories?.location || "India",
          description: stripHtml(j.descriptionPlain || j.description || "").slice(0, 2000),
          redirect_url: j.hostedUrl,
          created: j.createdAt ? new Date(j.createdAt).toISOString() : new Date().toISOString(),
          source: "Official Career Site",
          sourceType: "career",
          trustTier: "official",
          track,
        }));
    })
  );

  return settled.filter((r) => r.status === "fulfilled").flatMap((r) => r.value);
}

// ── 3. SmartRecruiters Official Career Portals ────────────────────────
async function searchSmartRecruiters({ keywords, location, track }) {
  if (track === "walkin") return [];
  const settled = await Promise.allSettled(
    SMARTRECRUITERS_BOARDS.map(async ({ slug, company }) => {
      const res = await fetch(
        `https://api.smartrecruiters.com/v1/companies/${slug}/postings?limit=25`,
        { headers: BROWSER_HEADERS, signal: AbortSignal.timeout(6000), cache: "no-store" }
      );
      if (!res.ok) return [];
      const data = await res.json();
      return (data.content || [])
        .filter((j) => {
          const loc = `${j.location?.city || ""} ${j.location?.country || ""}`;
          if (!matchesLocation(loc, location)) return false;
          return matchesQuery(j.name || "", keywords, track);
        })
        .slice(0, 4)
        .map((j) => ({
          id: `sr-${slug}-${j.id}`,
          title: j.name,
          company,
          location: [j.location?.city, j.location?.country].filter(Boolean).join(", ") || "India",
          description: `${j.name} at ${company}. Department: ${j.department?.label || "Engineering"}.`,
          redirect_url: `https://jobs.smartrecruiters.com/${slug}/${j.id}`,
          created: j.releasedDate || new Date().toISOString(),
          source: "Official Career Site",
          sourceType: "career",
          trustTier: "official",
          track,
        }));
    })
  );

  return settled.filter((r) => r.status === "fulfilled").flatMap((r) => r.value);
}

// ── 4. Ashby Official Career Portals ──────────────────────────────────
async function searchAshby({ keywords, location, track }) {
  if (track === "walkin") return [];
  const settled = await Promise.allSettled(
    ASHBY_BOARDS.map(async ({ slug, company }) => {
      const res = await fetch(
        `https://api.ashbyhq.com/posting-api/job-board/${slug}`,
        { headers: BROWSER_HEADERS, signal: AbortSignal.timeout(6000), cache: "no-store" }
      );
      if (!res.ok) return [];
      const data = await res.json();
      return (data.jobs || [])
        .filter((j) => {
          if (j.isListed === false) return false;
          const loc = j.location || "";
          if (!matchesLocation(loc, location)) return false;
          return matchesQuery(`${j.title} ${j.descriptionPlain || ""}`, keywords, track);
        })
        .slice(0, 4)
        .map((j) => ({
          id: `ashby-${slug}-${j.id}`,
          title: j.title,
          company,
          location: j.location || "India",
          description: (j.descriptionPlain || "").slice(0, 2000),
          redirect_url: j.jobUrl,
          created: j.publishedAt || new Date().toISOString(),
          source: "Official Career Site",
          sourceType: "career",
          trustTier: "official",
          track,
        }));
    })
  );

  return settled.filter((r) => r.status === "fulfilled").flatMap((r) => r.value);
}

// ── 4b. Workday Official Enterprise Career Portals ───────────────────
async function searchWorkday({ keywords, location, track }) {
  if (track === "walkin") return [];
  const searchLocation = location && location !== "India" ? location : "India";

  const settled = await Promise.allSettled(
    WORKDAY_BOARDS.map(async ({ tenant, wd, board, company }) => {
      const endpoint = `https://${tenant}.${wd}.myworkdayjobs.com/wday/cxs/${tenant}/${board}/jobs`;
      const res = await fetch(endpoint, {
        method: "POST",
        headers: {
          "User-Agent": BROWSER_HEADERS["User-Agent"],
          Accept: "application/json",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          appliedFacets: {},
          limit: 15,
          offset: 0,
          searchText: searchLocation,
        }),
        signal: AbortSignal.timeout(7000),
        cache: "no-store",
      });
      if (!res.ok) return [];
      const data = await res.json();
      return (data.jobPostings || [])
        .filter((j) => {
          const loc = j.locationsText || "";
          if (!matchesLocation(loc, location)) return false;
          if (!j.externalPath) return false;
          return matchesQuery(j.title || "", keywords, track);
        })
        .slice(0, 4)
        .map((j) => ({
          id: `wd-${tenant}-${Buffer.from(j.externalPath).toString("base64").slice(0, 12)}`,
          title: j.title,
          company,
          location: j.locationsText || "India",
          description: `${j.title} at ${company} (${j.locationsText || "India"}). ${j.postedOn || ""}`,
          redirect_url: `https://${tenant}.${wd}.myworkdayjobs.com/en-US/${board}${j.externalPath}`,
          created: new Date().toISOString(),
          source: "Official Career Site",
          sourceType: "career",
          trustTier: "official",
          track,
        }));
    })
  );

  return settled.filter((r) => r.status === "fulfilled").flatMap((r) => r.value);
}

// ── 5. Targeted Portal Feeds (ONLY Trusted Career & Job Portals) ──────
function parseRssItems(xml) {
  const items = [];
  const itemMatches = xml.match(/<item>([\s\S]*?)<\/item>/g) || [];
  for (const raw of itemMatches) {
    const title = stripHtml((raw.match(/<title>([\s\S]*?)<\/title>/) || [])[1] || "");
    const link = stripHtml((raw.match(/<link>([\s\S]*?)<\/link>/) || [])[1] || "");
    const pubDate = stripHtml((raw.match(/<pubDate>([\s\S]*?)<\/pubDate>/) || [])[1] || "");
    const desc = stripHtml((raw.match(/<description>([\s\S]*?)<\/description>/) || [])[1] || "");
    const source = stripHtml((raw.match(/<source[^>]*>([\s\S]*?)<\/source>/) || [])[1] || "");
    const sourceUrl = (raw.match(/<source[^>]+url=["']([^"']+)["']/) || [])[1] || "";
    if (title && link) {
      items.push({ title, link, pubDate, desc, source, sourceUrl });
    }
  }
  return items;
}

function unwrapBingUrl(rawLink = "") {
  try {
    const u = new URL(rawLink);
    if (u.hostname.includes("bing.com")) {
      const target = u.searchParams.get("url") || u.searchParams.get("r");
      if (target && target.startsWith("http")) return target;
      return null;
    }
    return rawLink;
  } catch {
    return null;
  }
}

async function searchTrustedPortalFeeds({ keywords, location, track, sourceFilter }) {
  const loc = location === "India" ? "India" : location;
  const queries = [];

  if (sourceFilter !== "boards") {
    queries.push(`(${TOP_COMPANY_CAREER_SITES}) (${keywords}) ${loc}`);
    queries.push(`(${UNIVERSAL_ATS_SITES}) (${keywords}) ${loc}`);
  }

  if (sourceFilter !== "career") {
    if (track === "walkin") {
      queries.push(`(site:naukri.com OR site:foundit.in OR site:timesjobs.com) "walk-in" ${keywords} ${loc}`);
    } else if (track === "fresher") {
      queries.push(`(site:naukri.com OR site:internshala.com OR site:foundit.in) ${keywords} fresher ${loc}`);
    } else {
      queries.push(`(site:naukri.com OR site:foundit.in OR site:instahyre.com) ${keywords} ${loc}`);
    }
  }

  const settled = await Promise.allSettled(
    queries.map(async (q, idx) => {
      // Bing News RSS provides plain `url=` query parameters (no encrypted google.com/goto tokens)
      const url = `https://www.bing.com/news/search?q=${encodeURIComponent(q)}&format=rss&cc=IN`;
      const res = await fetch(url, {
        headers: BROWSER_HEADERS,
        signal: AbortSignal.timeout(7000),
        cache: "no-store",
      });
      if (!res.ok) return [];
      const xml = await res.text();
      return parseRssItems(xml)
        .map((item) => ({ ...item, directLink: unwrapBingUrl(item.link) }))
        .filter((item) => {
          if (!item.directLink) return false;
          if (/google\.com|bing\.com/i.test(item.directLink)) return false;
          if (BLOCKED_DOMAINS_RE.test(item.directLink)) return false;
          return TRUSTED_WEB_DOMAINS_RE.test(item.directLink);
        })
        .slice(0, 6)
        .map((item, jIdx) => {
          const parts = item.title.split(" - ");
          const cleanTitle = parts.length > 1 ? parts.slice(0, -1).join(" - ") : item.title;
          const publisher = parts.length > 1 ? parts[parts.length - 1] : item.source;
          const isNaukri = /naukri/i.test(item.directLink);
          const isAts = /(greenhouse|lever|workday|smartrecruiters|ashby)/i.test(item.directLink);
          const isTopCompany = new RegExp(
            "(accenture|deloitte|techmahindra|tcs|infosys|wipro|cognizant|mastercard|amazon|cisco|microsoft|ibm|sap|societegenerale|jpmorgan|goldmansachs|morganstanley|wellsfargo|barclays|hsbc|capgemini|hcltech|oracle|salesforce|adobe|nvidia|qualcomm|paypal|walmart)",
            "i"
          ).test(item.directLink);
          const companyName = extractCompanyFromListing(cleanTitle, publisher, item.directLink);
          return {
            id: `portal-${idx}-${jIdx}-${Buffer.from(item.directLink).toString("base64").slice(0, 12)}`,
            title: cleanTitle,
            company: companyName,
            location: loc,
            description: item.desc || cleanTitle,
            redirect_url: item.directLink,
            created: item.pubDate ? new Date(item.pubDate).toISOString() : new Date().toISOString(),
            source: isAts || isTopCompany ? "Official Career Site" : isNaukri ? "Naukri" : publisher || "Job Portal",
            sourceType: isAts || isTopCompany ? "career" : isNaukri ? "naukri" : "board",
            trustTier: isAts || isTopCompany ? "official" : "portal",
            track,
          };
        });
    })
  );

  return settled.filter((r) => r.status === "fulfilled").flatMap((r) => r.value);
}

// ── 6. Remotive Free API (Remote Tech Jobs) ───────────────────────────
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
      .slice(0, 4)
      .map((j) => ({
        id: `remotive-${j.id}`,
        title: j.title,
        company: j.company_name,
        location: j.candidate_required_location || "Remote (India/Global)",
        description: stripHtml(j.description || "").slice(0, 1800),
        redirect_url: j.url,
        created: j.publication_date || new Date().toISOString(),
        source: "Remotive",
        sourceType: "board",
        trustTier: "portal",
        track,
      }));
  } catch {
    return [];
  }
}

// ── 7. Optional Adzuna India API ──────────────────────────────────────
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
      trustTier: "portal",
      track,
    }));
  } catch {
    return [];
  }
}

// ── 8. Optional Serper.dev Google Search (Strict Career/Portal Domains) ─
async function searchSerper({ keywords, location, track }) {
  const key = process.env.SERPER_API_KEY;
  if (!isConfigured(key)) return [];

  const loc = location === "India" ? "India" : location;
  let q = `(site:boards.greenhouse.io OR site:jobs.lever.co OR site:myworkdayjobs.com OR site:naukri.com) ${keywords} ${loc}`;
  if (track === "walkin") {
    q = `(site:naukri.com OR site:foundit.in OR site:timesjobs.com) "walk-in" ${keywords} ${loc}`;
  }

  try {
    const res = await fetch("https://google.serper.dev/search", {
      method: "POST",
      headers: { "X-API-KEY": key, "Content-Type": "application/json" },
      body: JSON.stringify({ q, gl: "in", num: 10, tbs: "qdr:w" }),
      signal: AbortSignal.timeout(7000),
    });
    if (!res.ok) return [];
    const data = await res.json();
    return (data.organic || [])
      .filter((r) => !BLOCKED_DOMAINS_RE.test(r.link || ""))
      .map((r, idx) => {
        const host = new URL(r.link).hostname.replace(/^www\./, "");
        const isNaukri = host.includes("naukri.com");
        return {
          id: `serper-${idx}-${Buffer.from(r.link).toString("base64").slice(0, 10)}`,
          title: r.title,
          company: host,
          location: loc,
          description: r.snippet || "",
          redirect_url: r.link,
          created: new Date().toISOString(),
          source: isNaukri ? "Naukri" : "Official Career Site",
          sourceType: isNaukri ? "naukri" : "career",
          trustTier: isNaukri ? "portal" : "official",
          track,
        };
      });
  } catch {
    return [];
  }
}

// ── Main Multi-Source Search Orchestrator ─────────────────────────────
export async function searchAllSources(filters) {
  const {
    keywords = "software engineer developer",
    location = "India",
    maxDaysOld = 7,
    minSalaryLPA = 0,
    resultsCount = 12,
    track = "fresher",
    sourceFilter = "all",
  } = filters;

  const tasks = [];
  if (sourceFilter === "all" || sourceFilter === "career") {
    tasks.push(searchGreenhouse({ keywords, location, track, maxDaysOld }));
    tasks.push(searchLever({ keywords, location, track, maxDaysOld }));
    tasks.push(searchSmartRecruiters({ keywords, location, track }));
    tasks.push(searchAshby({ keywords, location, track }));
    tasks.push(searchWorkday({ keywords, location, track }));
    tasks.push(searchSerper({ keywords, location, track }));
  }
  if (sourceFilter === "all" || sourceFilter === "boards") {
    tasks.push(searchAdzuna({ keywords, location, maxDaysOld, minSalaryLPA, resultsCount, track }));
    tasks.push(searchRemotive({ keywords, track }));
  }
  tasks.push(searchTrustedPortalFeeds({ keywords, location, track, maxDaysOld, sourceFilter }));

  const results = await Promise.allSettled(tasks);
  let combined = results
    .filter((r) => r.status === "fulfilled")
    .flatMap((r) => r.value)
    .filter(
      (j) =>
        !BLOCKED_DOMAINS_RE.test(j.redirect_url || "") &&
        !NON_TECH_TITLE_RE.test(j.title || "")
    );

  const trackFiltered = combined.filter((j) => matchesTrack(j, track));
  if (trackFiltered.length >= 2) {
    combined = trackFiltered;
  }

  // Deduplicate by URL or title+company
  const seen = new Set();
  const deduped = [];
  for (const job of combined) {
    const key = `${job.title.toLowerCase().slice(0, 40)}::${job.company.toLowerCase().slice(0, 20)}`;
    if (!job.redirect_url || seen.has(job.redirect_url) || seen.has(key)) continue;
    seen.add(job.redirect_url);
    seen.add(key);
    deduped.push(job);
  }

  // Always rank Official Career Sites above Job Portals, then newest
  deduped.sort((a, b) => {
    if (a.trustTier === "official" && b.trustTier !== "official") return -1;
    if (b.trustTier === "official" && a.trustTier !== "official") return 1;
    return new Date(b.created).getTime() - new Date(a.created).getTime();
  });

  const limited = deduped.slice(0, Math.min(resultsCount || 12, 25));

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
