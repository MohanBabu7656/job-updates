# Stack School IT Jobs — Verified Job Finder & WhatsApp Formatter

An AI-assisted job discovery, live link verification, and WhatsApp Channel post formatter built for **Stack School IT Jobs** (`stackschool.in`).

## Features

- **3 Dedicated Tracks**:
  - **🎓 Freshers & Off-Campus**: Targets 2024, 2025 & 2026 batches, trainees, GETs, and off-campus drives.
  - **💼 Experienced IT**: Targets Python, Java, Full-Stack, SDET, DevOps, and Data Engineering roles.
  - **🚶 Walk-In Drives**: Targets city-wise walk-in drives across Indian IT hubs.
- **🔗 Direct URL Verifier**: Paste any link (Infosys Surveys, Mastercard Careers, Naukri, Greenhouse, Lever) to check whether it is active to apply and format it immediately.
- **Multi-Source Discovery (Works With Zero Keys)**:
  - Official Company Career Boards (Greenhouse & Lever public APIs)
  - Web & Naukri Discovery Feeds (Google News RSS)
  - Remotive Remote Tech API
  - Optional: **Adzuna India API**, **Serper.dev Google Search**, **NVIDIA NIM AI**
- **Live Apply-Link Verification**:
  - Follows redirects and strips tracking clutter (`fbclid`, `utm_*`)
  - Checks HTTP status, `schema.org/JobPosting` `validThrough` dates, closed/expired phrases, anti-bot walls, and apply button cues
  - Separates `Active & Verified`, `Open in Browser to Verify` (for anti-bot portals like Naukri/Workday), and `Expired / Closed`
- **Exact WhatsApp Channel Templates**:
  - **💥 Mass Hiring / Freshers** style
  - **🏢 Corporate Structured** style
  - **🚶 Walk-In Drive** style
  - Editable preview, one-click copy, `wa.me` share, and local Posted History

## Setup

### 1. Install dependencies
```bash
npm install
```

### 2. Configure `.env.local` (Optional — app works even with no keys!)
Copy `.env.example` to `.env.local`:
```bash
cp .env.example .env.local
```

| Variable | What it is | Required? |
|----------|-----------|-----------|
| `NVIDIA_NIM_API_KEY` | Free AI key from [build.nvidia.com](https://build.nvidia.com) to extract batches, packages, and selection rounds from live job pages | Optional (uses smart regex + templates if omitted) |
| `ADZUNA_APP_ID` & `ADZUNA_APP_KEY` | Free job aggregator API credentials from [developer.adzuna.com](https://developer.adzuna.com) for India IT job listings | Optional (app uses Career Sites + Web Feeds + Remotive by default) |
| `SERPER_API_KEY` | Free Google Search API key from [serper.dev](https://serper.dev) for deeper Naukri & career-site discovery | Optional |

### 3. Run locally
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000).

## Deploy to Vercel

1. Push to GitHub (`MohanBabu7656/job-updates`).
2. Import the repository in [vercel.com](https://vercel.com).
3. Add any optional Environment Variables (`NVIDIA_NIM_API_KEY`, `ADZUNA_APP_ID`, `ADZUNA_APP_KEY`, `SERPER_API_KEY`) in **Project Settings -> Environment Variables**.
4. Deploy.
