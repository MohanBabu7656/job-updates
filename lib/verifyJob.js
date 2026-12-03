// lib/verifyJob.js — Deep Live URL Verification + Structured Extraction

const NVIDIA_API_KEY = process.env.NVIDIA_NIM_API_KEY;
const NVIDIA_BASE_URL = "https://integrate.api.nvidia.com/v1";
const MODEL = "meta/llama-3.1-8b-instruct";

const BROWSER_HEADERS = {
  "User-Agent":
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
  Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
  "Accept-Language": "en-IN,en-US;q=0.9,en;q=0.8",
};

const DEAD_PHRASES = [
  "the page you are looking for doesn't exist",
  "page you are looking for doesn't exist",
  "page you are looking for does not exist",
  "no longer accepting applications",
  "no longer accepting responses",
  "position has been filled",
  "position filled",
  "this job is no longer available",
  "job is no longer available",
  "this job has expired",
  "job has expired",
  "requisition is closed",
  "requisition closed",
  "this requisition has closed",
  "application deadline has passed",
  "the job you are looking for is no longer open",
  "sorry, this position is closed",
  "survey is closed",
  "form is no longer accepting",
  "vacancy closed",
  "page not found",
];

const ANTIBOT_PHRASES = [
  "cf-browser-verification",
  "checking your browser",
  "verify you are human",
  "enable javascript and cookies to continue",
  "access denied",
  "unusual traffic",
  "captcha",
];

const APPLY_CUES = [
  "apply now",
  "apply for this job",
  "apply for this role",
  "submit application",
  "apply online",
  "register now",
  "easy apply",
  "apply on company",
  "walk-in",
  "walk in",
];

const TRACKING_PARAMS = [
  "fbclid",
  "gclid",
  "utm_source",
  "utm_medium",
  "utm_campaign",
  "utm_term",
  "utm_content",
  "mc_cid",
  "mc_eid",
  "ref",
  "referrer",
];

export function cleanApplyUrl(rawUrl) {
  try {
    const u = new URL(rawUrl);
    for (const p of TRACKING_PARAMS) {
      u.searchParams.delete(p);
    }
    return u.toString();
  } catch {
    return rawUrl;
  }
}

function stripHtml(html = "") {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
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

function extractMeta(html) {
  const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  const ogTitle =
    html.match(/<meta[^>]+property=["']og:title["'][^>]+content=["']([^"']+)["']/i) ||
    html.match(/<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:title["']/i);
  const ogDesc =
    html.match(/<meta[^>]+property=["']og:description["'][^>]+content=["']([^"']+)["']/i) ||
    html.match(/<meta[^>]+name=["']description["'][^>]+content=["']([^"']+)["']/i);

  return {
    title: stripHtml((ogTitle && ogTitle[1]) || (titleMatch && titleMatch[1]) || ""),
    description: stripHtml((ogDesc && ogDesc[1]) || ""),
  };
}

function extractJsonLdJob(html) {
  const scripts = html.match(/<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi) || [];
  for (const tag of scripts) {
    const inner = tag.replace(/<script[^>]*>|<\/script>/gi, "").trim();
    try {
      const parsed = JSON.parse(inner);
      const list = Array.isArray(parsed) ? parsed : parsed["@graph"] ? parsed["@graph"] : [parsed];
      const job = list.find((item) => item && item["@type"] === "JobPosting");
      if (job) return job;
    } catch {
      // ignore invalid JSON-LD blocks
    }
  }
  return null;
}

export function extractSkills(text = "") {
  const TECH = [
    "Python", "Java", "JavaScript", "TypeScript", "React", "Node.js", "Django",
    "Spring Boot", "Flask", "FastAPI", "SQL", "PostgreSQL", "MySQL", "MongoDB",
    "Redis", "Docker", "Kubernetes", "AWS", "Azure", "GCP", "Git", "REST",
    "GraphQL", "Machine Learning", "Data Science", "Deep Learning", "NLP",
    "Next.js", "Angular", "C++", "C#", ".NET", "Linux", "DevOps", "CI/CD",
    "Kafka", "Spark", "Selenium", "Playwright", "Spring", "DSA", "HTML", "CSS",
  ];
  return [
    ...new Set(
      TECH.filter((kw) => new RegExp(`\\b${kw.replace(/[.+]/g, "\\$&")}\\b`, "i").test(text))
    ),
  ].slice(0, 7);
}

export function extractBatches(text = "") {
  const years = [...new Set((text.match(/\b(202[1-7])\b/g) || []))].sort();
  if (years.length > 0 && /batch|graduate|grad|passout|pass[\s-]?out|eligible/i.test(text)) {
    return years.join(" / ");
  }
  return "";
}

export function extractExperience(text = "", url = "") {
  const combined = `${text} ${url.replace(/-/g, " ")}`;
  const range = combined.match(/(\d+)\s*(?:-|–|to)\s*(\d+)\s*years?/i);
  if (range) return `${range[1]}–${range[2]} Years`;
  const single = combined.match(/(\d+)\+?\s*years?\s*(?:of\s*)?(?:experience|exp)/i);
  if (single) return `${single[1]}+ Years`;
  if (/fresher|entry[\s-]?level|0[\s-]?1\s*year|graduate\s+trainee/i.test(combined)) {
    return "Fresher / 0–1 Year";
  }
  return "";
}

export function extractDatesFromJob(job, jsonLd, pageText = "") {
  let postedDate = null;
  if (jsonLd?.datePosted) {
    postedDate = String(jsonLd.datePosted).slice(0, 10);
  } else {
    // Naukri URLs often end in DDMMYYxxxxxx (e.g., 011226029690 -> 2026-12-01)
    const naukriDate = (job.redirect_url || "").match(/(\d{2})(\d{2})(\d{2})\d{6}$/);
    if (naukriDate) {
      postedDate = `20${naukriDate[3]}-${naukriDate[2]}-${naukriDate[1]}`;
    } else if (job.created) {
      postedDate = String(job.created).slice(0, 10);
    }
  }

  let expiryDate = null;
  if (jsonLd?.validThrough) {
    expiryDate = String(jsonLd.validThrough).slice(0, 10);
  } else {
    const deadline = pageText.match(
      /(?:last date(?:\s+to\s+apply)?|apply\s+(?:before|by)|closing\s+date|expires?\s+on)\s*[:\-]?\s*([A-Za-z0-9,\s/-]{6,25})/i
    );
    if (deadline) expiryDate = deadline[1].trim();
  }

  return { postedDate, expiryDate };
}

function resolveCleanCompany(job, aiCompany, ldCompany, cleanUrl) {
  const isGeneric = (name) =>
    !name ||
    /^(google\.com|news\.google\.com|naukri\.com|foundit\.in|indeed\.com|direct link|official portal|check official link|web)$/i.test(
      name.trim()
    );

  if (!isGeneric(aiCompany)) return aiCompany.trim();
  if (!isGeneric(ldCompany)) return ldCompany.trim();
  if (!isGeneric(job.company)) return job.company.trim();

  // Extract from title ("Role - Company - Location" or "Role at Company")
  const atMatch = (job.title || "").match(/\bat\s+([A-Z][A-Za-z0-9&.\s]{1,30}?)(?:\s*[-–|,(]|$)/);
  if (atMatch) return atMatch[1].trim();

  const dashParts = (job.title || "").split(/\s+[-–|]\s+/).map((s) => s.trim()).filter(Boolean);
  const nonCompanyRe = /\b(india|bengaluru|bangalore|hyderabad|pune|chennai|mumbai|delhi|ncr|noida|gurgaon|gurugram|kolkata|ahmedabad|remote|years?|fresher|intern|full\s*time)\b/i;
  for (const part of dashParts.slice(1)) {
    if (part.length >= 2 && part.length <= 40 && !nonCompanyRe.test(part)) {
      return part;
    }
  }

  // Fallback to domain name (excluding google/naukri)
  try {
    const host = new URL(cleanUrl).hostname.replace(/^www\.|^careers\.|^jobs\.|^apply\./, "");
    if (!isGeneric(host)) {
      const root = host.split(".")[0];
      return root.length <= 3 ? root.toUpperCase() : root.charAt(0).toUpperCase() + root.slice(1);
    }
  } catch {
    // ignore invalid URL
  }
  return "IT Company";
}

export function extractSalaryText(text = "", salaryMin, salaryMax) {
  if (salaryMin && salaryMax) {
    return `₹${Math.round(salaryMin / 100000)}–${Math.round(salaryMax / 100000)} LPA`;
  }
  if (salaryMin) return `₹${Math.round(salaryMin / 100000)}+ LPA`;
  const lpa = text.match(/(?:₹|rs\.?|inr)?\s*(\d+(?:\.\d+)?(?:\s*[-–]\s*\d+(?:\.\d+)?)?)\s*lpa/i);
  if (lpa) return `₹${lpa[1].replace(/\s+/g, "")} LPA`;
  return "";
}

async function extractWithNvidia(pageText, fallbackJob) {
  const key = NVIDIA_API_KEY;
  if (!key || key.includes("your_key") || !pageText || pageText.length < 80) {
    return null;
  }

  const prompt = `You are a factual job data extractor and authenticity verifier for an Indian IT jobs channel.
Analyze the webpage text below and:
1. Decide if this is a GENUINE job posting (official company career site, ATS like Workday/Greenhouse/Lever/SmartRecruiters/SuccessFactors, or reputed job portal like Naukri/Foundit/Indeed) vs a fake/spam/clickbait blog/social post.
2. Extract ONLY facts explicitly written in the text. NEVER invent or guess salary, batches, or selection rounds. Return null for missing fields.

Return ONLY valid JSON with these exact keys:
{
  "is_active": true or false (false if closed/expired/filled/404),
  "is_genuine": true or false (false if spam, clickbait blog, fee-charging scam, or social post),
  "genuine_reason": string (short 1-line reason, e.g. "Official SAP career portal" or "Third-party clickbait blog"),
  "company_type": string or null ("MNC / Enterprise", "Product Company", "Startup", or "Job Portal"),
  "company": string or null,
  "role": string or null,
  "location": string or null,
  "salary": string or null (e.g. "₹15 LPA" or "₹6.25 LPA - ₹21 LPA"),
  "eligible_batches": string or null (e.g. "2024, 2025 & 2026"),
  "experience": string or null (e.g. "Fresher" or "2-4 Years"),
  "employment_type": string or null (e.g. "Full Time" or "Walk-In"),
  "selection_process": array of strings or null (e.g. ["Coding Assessment", "Technical Interview"]),
  "walkin_datetime": string or null,
  "walkin_venue": string or null,
  "skills": array of strings (max 6)
}

Known context:
Title: ${fallbackJob.title || ""}
Company: ${fallbackJob.company || ""}

Webpage text:
${pageText.slice(0, 3500)}`;

  try {
    const res = await fetch(`${NVIDIA_BASE_URL}/chat/completions`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${key}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: MODEL,
        messages: [{ role: "user", content: prompt }],
        temperature: 0.1,
        max_tokens: 450,
      }),
      signal: AbortSignal.timeout(15000),
    });
    if (!res.ok) return null;
    const data = await res.json();
    const raw = data.choices?.[0]?.message?.content || "";
    const jsonMatch = raw.match(/\{[\s\S]*\}/);
    if (!jsonMatch) return null;
    return JSON.parse(jsonMatch[0]);
  } catch {
    return null;
  }
}

async function fetchWithRetry(url) {
  const attempts = [
    { headers: BROWSER_HEADERS, timeout: 12000 },
    {
      headers: {
        "User-Agent": "Mozilla/5.0 (compatible; StackSchoolJobChecker/1.0)",
        Accept: "text/html,application/xhtml+xml,*/*;q=0.8",
      },
      timeout: 14000,
    },
  ];
  let lastErr;
  for (const cfg of attempts) {
    try {
      const res = await fetch(url, {
        method: "GET",
        redirect: "follow",
        headers: cfg.headers,
        signal: AbortSignal.timeout(cfg.timeout),
        cache: "no-store",
      });
      return res;
    } catch (err) {
      lastErr = err;
    }
  }
  throw lastErr;
}

function extractRedirectTarget(html, currentUrl) {
  // Handle <meta http-equiv="refresh" content="0;url=...">
  const metaRefresh = html.match(
    /<meta[^>]+http-equiv=["']?refresh["']?[^>]+content=["'][^"']*url=([^"'\s>]+)/i
  );
  if (metaRefresh && metaRefresh[1]) {
    try {
      return new URL(metaRefresh[1].replace(/&amp;/g, "&"), currentUrl).toString();
    } catch {
      return null;
    }
  }
  // Handle Google /goto or /url?q= redirect pages
  if (currentUrl.includes("google.com/goto") || currentUrl.includes("news.google.com")) {
    const qParam = html.match(/\/url\?q=(https?:\/\/[^&"'\s<>]+)/i);
    if (qParam && qParam[1]) return decodeURIComponent(qParam[1]);

    const jsAssign = html.match(
      /(?:window\.)?location(?:\.href)?\s*=\s*["'](https?:\/\/(?!www\.google\.com)[^"']+)["']/i
    );
    if (jsAssign && jsAssign[1]) return jsAssign[1].replace(/\\u0026/g, "&").replace(/&amp;/g, "&");

    const jsRedirect = html.match(
      /(?:window\.)?location(?:\.replace|\.assign)\(["'](https?:\/\/(?!www\.google\.com)[^"']+)["']/i
    );
    if (jsRedirect && jsRedirect[1]) return jsRedirect[1].replace(/\\u0026/g, "&").replace(/&amp;/g, "&");

    const anchor = html.match(
      /<a[^>]+href=["'](https?:\/\/(?!(?:www\.|policies\.|accounts\.|support\.)?google\.com)[^"']+)["']/i
    );
    if (anchor && anchor[1]) return anchor[1].replace(/&amp;/g, "&");

    // Last resort: scan for any non-Google external job URL in script/data attributes
    const anyExternal = html.match(
      /["'](https?:\/\/(?!(?:www\.|policies\.|accounts\.|support\.|ssl\.|fonts\.|maps\.)?google\.com|[^"']*gstatic\.com|[^"']*googleapis\.com|www\.w3\.org|schema\.org)[^"'\s<>]{12,})["']/i
    );
    if (anyExternal && anyExternal[1]) {
      return anyExternal[1].replace(/\\u0026/g, "&").replace(/&amp;/g, "&");
    }
  }
  return null;
}

async function checkGreenhouseApiFallback(rawUrl) {
  try {
    const u = new URL(rawUrl);
    const ghJid = u.searchParams.get("gh_jid");
    if (!ghJid) return null;
    // Derive board slug from hostname (e.g., stripe.com -> stripe)
    const hostSlug = u.hostname.replace(/^www\.|^careers\.|^jobs\./, "").split(".")[0];
    if (!hostSlug) return null;
    const apiRes = await fetch(
      `https://boards-api.greenhouse.io/v1/boards/${hostSlug}/jobs/${ghJid}`,
      { signal: AbortSignal.timeout(8000), cache: "no-store" }
    );
    if (apiRes.status === 404) return { active: false, reason: "Greenhouse job ID not found (closed)" };
    if (!apiRes.ok) return null;
    const data = await apiRes.json();
    return {
      active: true,
      title: data.title,
      location: data.location?.name,
      content: stripHtml(data.content || ""),
      reason: "Verified live via official Greenhouse API",
    };
  } catch {
    return null;
  }
}

function buildGreenhouseResult(job, gh, finalUrl, checks) {
  const cleanUrl = cleanApplyUrl(finalUrl);
  if (gh.active === false) {
    checks.push({ label: "Greenhouse Closed", ok: false });
    return {
      ...job,
      status: "dead",
      isActive: false,
      verifyReason: gh.reason,
      checks,
      cleanUrl,
      finalUrl,
      verifiedAt: new Date().toISOString(),
    };
  }
  checks.push({ label: "Greenhouse API Live", ok: true });
  return {
    ...job,
    title: gh.title || job.title,
    location: gh.location || job.location,
    status: "active",
    isActive: true,
    verifyReason: gh.reason,
    checks,
    cleanUrl,
    finalUrl,
    skills: extractSkills(gh.content || job.description || ""),
    experience: extractExperience(gh.content || job.description || "") || "Check official link",
    batches: extractBatches(gh.content || ""),
    salaryText: extractSalaryText(gh.content || "", job.salary_min, job.salary_max) || "Not disclosed",
    employmentType: "Full Time",
    verifiedAt: new Date().toISOString(),
  };
}

async function checkWorkdayApiFallback(rawUrl) {
  try {
    const u = new URL(rawUrl);
    const hostMatch = u.hostname.match(/^([^.]+)\.(wd\d+)\.myworkdayjobs\.com$/i);
    if (!hostMatch) return null;
    const [, tenant, wd] = hostMatch;
    // Path looks like /en-US/{board}/job/{location}/{slug} or /{board}/job/{...}
    const jobIdx = u.pathname.indexOf("/job/");
    if (jobIdx === -1) return null;
    const prefixParts = u.pathname.slice(0, jobIdx).split("/").filter(Boolean);
    const board = prefixParts[prefixParts.length - 1];
    const jobPath = u.pathname.slice(jobIdx);
    if (!board || !jobPath) return null;

    const apiRes = await fetch(
      `https://${tenant}.${wd}.myworkdayjobs.com/wday/cxs/${tenant}/${board}${jobPath}`,
      {
        headers: { "User-Agent": BROWSER_HEADERS["User-Agent"], Accept: "application/json" },
        signal: AbortSignal.timeout(8000),
        cache: "no-store",
      }
    );
    if (apiRes.status === 404) {
      return { active: false, reason: "Workday job posting no longer exists (404)" };
    }
    if (!apiRes.ok) return null;
    const data = await apiRes.json();
    const info = data.jobPostingInfo;
    if (!info) return null;
    return {
      active: true,
      title: info.title,
      location: info.location,
      postedDate: info.startDate ? String(info.startDate).slice(0, 10) : null,
      employmentType: info.timeType || "Full Time",
      content: stripHtml(info.jobDescription || ""),
      reason: "Verified live via official Workday API",
    };
  } catch {
    return null;
  }
}

export async function verifyAndExtractJob(job) {
  const checks = [];
  let finalUrl = job.redirect_url;
  let html = "";
  let httpStatus = 0;

  // Step 0: Direct Workday CXS check (Workday pages are SPAs whose HTML shell lacks job details)
  if (/\.myworkdayjobs\.com\/.*\/job\//i.test(finalUrl)) {
    const wd = await checkWorkdayApiFallback(finalUrl);
    if (wd) {
      const cleanUrl = cleanApplyUrl(finalUrl);
      if (!wd.active) {
        checks.push({ label: "Workday Closed", ok: false });
        return {
          ...job,
          status: "dead",
          isActive: false,
          verifyReason: wd.reason,
          checks,
          cleanUrl,
          finalUrl,
          verifiedAt: new Date().toISOString(),
        };
      }
      checks.push({ label: "Workday API Live", ok: true });
      return {
        ...job,
        title: wd.title || job.title,
        company: resolveCleanCompany(job, null, null, cleanUrl),
        location: wd.location || job.location,
        status: "active",
        isActive: true,
        verifyReason: wd.reason,
        checks,
        cleanUrl,
        finalUrl,
        skills: extractSkills(wd.content || job.description || ""),
        experience: extractExperience(wd.content || job.description || "", cleanUrl) || "Check official link",
        batches: extractBatches(wd.content || ""),
        postedDate: wd.postedDate || null,
        salaryText: extractSalaryText(wd.content || "", job.salary_min, job.salary_max) || "Not disclosed",
        employmentType: wd.employmentType || "Full Time",
        companyType: "MNC / Enterprise",
        verifiedAt: new Date().toISOString(),
      };
    }
  }

  // Step 1: Follow redirects with GET + retry (and unwrap meta-refresh/Google goto redirects)
  try {
    let res = await fetchWithRetry(job.redirect_url);
    httpStatus = res.status;
    finalUrl = res.url || job.redirect_url;

    if (httpStatus >= 200 && httpStatus < 400) {
      html = await res.text();
      const unwrapped = extractRedirectTarget(html, finalUrl);
      if (unwrapped && unwrapped !== finalUrl) {
        try {
          res = await fetchWithRetry(unwrapped);
          httpStatus = res.status;
          finalUrl = res.url || unwrapped;
          html = await res.text();
        } catch {
          finalUrl = unwrapped;
        }
      }
    }

    const cleanUrl = cleanApplyUrl(finalUrl);

    if (httpStatus === 404 || httpStatus === 410) {
      checks.push({ label: `HTTP ${httpStatus}`, ok: false });
      return {
        ...job,
        status: "dead",
        isActive: false,
        verifyReason: `Page returned HTTP ${httpStatus} (expired or removed)`,
        checks,
        cleanUrl,
        finalUrl,
        verifiedAt: new Date().toISOString(),
      };
    }

    if (httpStatus === 401 || httpStatus === 403 || httpStatus === 429 || httpStatus >= 500) {
      const gh = await checkGreenhouseApiFallback(finalUrl);
      if (gh) return buildGreenhouseResult(job, gh, finalUrl, checks);

      checks.push({ label: `HTTP ${httpStatus} (Bot/Server Wall)`, ok: null });
      return {
        ...job,
        status: "check_browser",
        isActive: false,
        needsBrowserCheck: true,
        verifyReason: `Site returned HTTP ${httpStatus} — open in browser to verify`,
        checks,
        cleanUrl,
        finalUrl,
        company: resolveCleanCompany(job, null, null, cleanUrl),
        skills: extractSkills(job.description || ""),
        experience: extractExperience(job.description || "", cleanUrl) || "Check official link",
        batches: extractBatches(`${job.title} ${job.description}`),
        salaryText: extractSalaryText(job.description || "", job.salary_min, job.salary_max),
        ...extractDatesFromJob(job, null, ""),
        verifiedAt: new Date().toISOString(),
      };
    }

    checks.push({ label: `HTTP ${httpStatus} Live`, ok: true });
  } catch (err) {
    const gh = await checkGreenhouseApiFallback(finalUrl);
    if (gh) return buildGreenhouseResult(job, gh, finalUrl, checks);

    checks.push({ label: "Network Timeout / Blocked", ok: false });
    const causeMsg = err.cause?.message || err.message || "fetch failed";
    return {
      ...job,
      status: "check_browser",
      isActive: false,
      needsBrowserCheck: true,
      verifyReason: `Could not reach automatically (${causeMsg.slice(0, 60)}) — verify in browser`,
      checks,
      cleanUrl: cleanApplyUrl(finalUrl),
      finalUrl,
      skills: extractSkills(job.description || ""),
      experience: extractExperience(job.description || ""),
      batches: extractBatches(`${job.title} ${job.description}`),
      salaryText: extractSalaryText(job.description || "", job.salary_min, job.salary_max),
      verifiedAt: new Date().toISOString(),
    };
  }

  const cleanUrl = cleanApplyUrl(finalUrl);
  const lowerHtml = html.toLowerCase();

  // Never mark an un-unwrapped Google redirect wrapper as a verified apply link
  if (/^https?:\/\/(?:www\.|news\.)?google\.com\/(?:goto|rss\/articles)/i.test(cleanUrl)) {
    checks.push({ label: "Google Redirect Wrapper", ok: null });
    return {
      ...job,
      company: resolveCleanCompany(job, null, null, cleanUrl),
      status: "check_browser",
      isActive: false,
      needsBrowserCheck: true,
      verifyReason: "Google redirect link — open in browser to copy the direct portal URL",
      checks,
      cleanUrl,
      finalUrl,
      skills: extractSkills(`${job.title} ${job.description || ""}`),
      experience: extractExperience(`${job.title} ${job.description || ""}`, cleanUrl) || "Check official link",
      batches: extractBatches(`${job.title} ${job.description || ""}`),
      salaryText: extractSalaryText(job.description || "", job.salary_min, job.salary_max) || "Not disclosed",
      ...extractDatesFromJob(job, null, ""),
      verifiedAt: new Date().toISOString(),
    };
  }

  // Step 2: Anti-bot check
  if (ANTIBOT_PHRASES.some((p) => lowerHtml.includes(p)) && html.length < 25000) {
    checks.push({ label: "Anti-bot Gate", ok: null });
    return {
      ...job,
      status: "check_browser",
      isActive: false,
      needsBrowserCheck: true,
      verifyReason: "Site uses Cloudflare/CAPTCHA — open in browser to confirm active",
      checks,
      cleanUrl,
      finalUrl,
      skills: extractSkills(job.description || ""),
      experience: extractExperience(job.description || ""),
      batches: extractBatches(`${job.title} ${job.description}`),
      salaryText: extractSalaryText(job.description || "", job.salary_min, job.salary_max),
      verifiedAt: new Date().toISOString(),
    };
  }

  // Step 3: Dead / Closed phrase check
  const pageText = stripHtml(html);
  const lowerText = pageText.toLowerCase();
  const deadPhrase = DEAD_PHRASES.find((p) => lowerText.includes(p));
  if (deadPhrase) {
    checks.push({ label: `Closed ("${deadPhrase}")`, ok: false });
    return {
      ...job,
      status: "dead",
      isActive: false,
      verifyReason: `Job closed — page says "${deadPhrase}"`,
      checks,
      cleanUrl,
      finalUrl,
      verifiedAt: new Date().toISOString(),
    };
  }
  checks.push({ label: "No Closed/Expired Text", ok: true });

  // Step 4: JSON-LD JobPosting validThrough check
  const jsonLd = extractJsonLdJob(html);
  if (jsonLd?.validThrough) {
    const expiry = new Date(jsonLd.validThrough).getTime();
    if (!Number.isNaN(expiry) && expiry < Date.now()) {
      checks.push({ label: `Expired (${jsonLd.validThrough.slice(0, 10)})`, ok: false });
      return {
        ...job,
        status: "dead",
        isActive: false,
        verifyReason: `JobPosting validThrough expired on ${jsonLd.validThrough.slice(0, 10)}`,
        checks,
        cleanUrl,
        finalUrl,
        verifiedAt: new Date().toISOString(),
      };
    }
    checks.push({ label: "Schema Valid Date", ok: true });
  }

  // Step 5: Apply cue check
  const hasApply =
    APPLY_CUES.some((cue) => lowerText.includes(cue)) ||
    /type=["']submit["']/i.test(html) ||
    finalUrl.includes("greenhouse.io") ||
    finalUrl.includes("lever.co") ||
    finalUrl.includes("infosysapps.com");

  if (hasApply) {
    checks.push({ label: "Apply Action Present", ok: true });
  } else {
    checks.push({ label: "Apply Button Unconfirmed", ok: null });
  }

  // Step 6: Extract enriched job details (JSON-LD + Meta + Regex + NVIDIA NIM)
  const meta = extractMeta(html);
  const combinedText = `${job.title || ""} ${meta.title} ${meta.description} ${pageText.slice(0, 3500)} ${job.description || ""}`;

  const aiData = await extractWithNvidia(pageText, {
    title: job.title || meta.title,
    company: job.company,
  });

  if (aiData && aiData.is_active === false) {
    checks.push({ label: "AI Detected Closed", ok: false });
    return {
      ...job,
      status: "dead",
      isActive: false,
      verifyReason: "AI analysis detected this job posting is no longer open",
      checks,
      cleanUrl,
      finalUrl,
      verifiedAt: new Date().toISOString(),
    };
  }

  if (aiData && aiData.is_genuine === false) {
    checks.push({ label: "AI Flagged Non-Genuine", ok: false });
    return {
      ...job,
      status: "dead",
      isActive: false,
      verifyReason: `Filtered by AI: ${aiData.genuine_reason || "Not a genuine career portal listing"}`,
      checks,
      cleanUrl,
      finalUrl,
      verifiedAt: new Date().toISOString(),
    };
  }

  if (aiData && aiData.is_genuine === true) {
    checks.push({ label: aiData.genuine_reason || "AI Verified Genuine", ok: true });
  }

  const resolvedTitle =
    aiData?.role ||
    jsonLd?.title ||
    (job.title && job.title !== "Pasted URL" ? job.title : meta.title) ||
    "Software Engineer";

  const resolvedCompany = resolveCleanCompany(
    job,
    aiData?.company,
    jsonLd?.hiringOrganization?.name,
    cleanUrl
  );

  const ldLocation =
    jsonLd?.jobLocation?.address?.addressLocality ||
    jsonLd?.jobLocation?.[0]?.address?.addressLocality ||
    "";

  const resolvedLocation =
    aiData?.location || ldLocation || job.location || "India";

  const skills =
    aiData?.skills?.length > 0 ? aiData.skills : extractSkills(combinedText);

  const experience =
    aiData?.experience || extractExperience(combinedText, cleanUrl) || "Check official link";

  const batches =
    aiData?.eligible_batches || extractBatches(combinedText);

  const { postedDate, expiryDate } = extractDatesFromJob(job, jsonLd, pageText);

  const salaryText =
    aiData?.salary ||
    extractSalaryText(combinedText, job.salary_min, job.salary_max) ||
    "Not disclosed";

  const employmentType =
    aiData?.employment_type ||
    jsonLd?.employmentType ||
    (job.track === "walkin" ? "Walk-In Drive" : "Full Time");

  return {
    ...job,
    title: resolvedTitle,
    company: resolvedCompany,
    location: resolvedLocation,
    status: hasApply ? "active" : "check_browser",
    isActive: hasApply,
    needsBrowserCheck: !hasApply,
    verifyReason: hasApply
      ? `Verified active (${checks.filter((c) => c.ok).length} checks passed)`
      : "URL is live, but no clear Apply button detected — check in browser before posting",
    checks,
    cleanUrl,
    finalUrl,
    skills,
    experience,
    batches,
    postedDate,
    expiryDate,
    companyType: aiData?.company_type || null,
    salaryText,
    employmentType,
    selectionProcess: aiData?.selection_process || null,
    walkinDatetime: aiData?.walkin_datetime || null,
    walkinVenue: aiData?.walkin_venue || null,
    verifiedAt: new Date().toISOString(),
  };
}
