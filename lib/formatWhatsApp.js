// lib/formatWhatsApp.js — Exact Stack School IT Jobs WhatsApp Templates

// Helper to convert ASCII letters to bold Unicode sans-serif (matches WhatsApp channel sample)
function toUnicodeBold(text) {
  const map = {};
  const A = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
  const a = "abcdefghijklmnopqrstuvwxyz";
  const d = "0123456789";
  const boldA = Array.from("𝗔𝗕𝗖𝗗𝗘𝗙𝗚𝗛𝗜𝗝𝗞𝗟𝗠𝗡𝗢𝗣𝗤𝗥𝗦𝗧𝗨𝗩𝗪𝗫𝗬𝗭");
  const bolda = Array.from("𝗮𝗯𝗰𝗱𝗲𝗳𝗴𝗵𝗶𝗷𝗸𝗹𝗺𝗻𝗼𝗽𝗾𝗿𝘀𝘁𝘂𝘃𝘄𝘅𝘆𝘇");
  const boldd = Array.from("𝟬𝟭𝟮𝟯𝟰𝟱𝟲𝟳𝟴𝟵");
  A.split("").forEach((ch, i) => (map[ch] = boldA[i]));
  a.split("").forEach((ch, i) => (map[ch] = bolda[i]));
  d.split("").forEach((ch, i) => (map[ch] = boldd[i]));
  return text
    .split("")
    .map((c) => map[c] || c)
    .join("");
}

export function formatWhatsAppPost(job, style = "auto") {
  const resolvedStyle =
    style === "auto"
      ? job.track === "walkin"
        ? "walkin"
        : job.track === "fresher"
        ? "mass_hiring"
        : "corporate"
      : style;

  const url = job.cleanUrl || job.redirect_url;
  const company = job.company || "Company";
  const role = job.title || "Software Engineer";
  const salary = job.salaryText || "As per industry standards";
  const location = job.location || "India";
  const batches = job.batches || "";
  const exp = job.experience || "Check official link";
  const empType = job.employmentType || "Full Time";
  const skillsLine = job.skills?.length ? job.skills.join(" • ") : "";

  if (resolvedStyle === "walkin") {
    const lines = [
      `🚶 *${company.toUpperCase()} WALK-IN DRIVE*`,
      "",
      `🏢 Company: ${company}`,
      `💼 Role: ${role}`,
      batches ? `🎓 Eligible Batches: ${batches}` : `💼 Experience: ${exp}`,
      `📅 Date & Time: ${job.walkinDatetime || "Check official link"}`,
      `📍 Venue: ${job.walkinVenue || location}`,
      skillsLine ? `🛠️ Skills: ${skillsLine}` : null,
      "📄 Carry: Updated Resume, Govt ID Proof & Academic Marksheets",
      "",
      "🔗 Walk-In Details / Registration:",
      url,
      "",
      "📢 Share with friends looking for IT jobs! ❣️",
      "📲 Stack School IT Jobs | stackschool.in",
    ];
    return lines.filter((l) => l !== null).join("\n");
  }

  if (resolvedStyle === "mass_hiring") {
    const batchHeadline = batches ? ` ${batches.replace(/\s*\/\s*/g, " & ")} Graduates` : "";
    const selectionBlock =
      job.selectionProcess && job.selectionProcess.length > 0
        ? [
            "",
            `📝 ${toUnicodeBold("Selection Process:")}`,
            ...job.selectionProcess.map((s, idx) => `${idx + 1}️⃣ ${s}`),
          ]
        : [];

    const lines = [
      `💥 ${company} Hiring${batchHeadline}🌟`,
      "Apply As Soon As Possible 👍",
      "",
      `💼 ${toUnicodeBold("Roles & Packages:")}`,
      `🚀 ${role} – ${salary}`,
      "",
      batches
        ? `🎓 ${toUnicodeBold("Eligible Batches:")} ${batches}`
        : `💼 ${toUnicodeBold("Experience:")} ${exp}`,
      `📍 ${toUnicodeBold("Location:")} ${location}`,
      skillsLine ? `🛠️ ${toUnicodeBold("Skills:")} ${skillsLine}` : null,
      job.expiryDate ? `⏳ ${toUnicodeBold("Apply Before:")} ${job.expiryDate}` : null,
      ...selectionBlock,
      "",
      `🔗 ${toUnicodeBold("Apply Now")} 👉:- ${url}`,
      "",
      "📢 Share this opportunity with eligible graduates!❣️",
      "📲 Stack School IT Jobs | stackschool.in",
    ];
    return lines.filter((l) => l !== null).join("\n");
  }

  // Default: Corporate / Structured Style (matches Mastercard sample)
  const lines = [
    `${company.toUpperCase()} IS HIRING`,
    "",
    `🏢 Company: ${company}`,
    `💼 Role: ${role}`,
    batches ? `📅 Eligible Batches: ${batches}` : `💼 Experience: ${exp}`,
    `💰 Salary: ${salary}`,
    `📍 Location: ${location}`,
    `💼 Employment Type: ${empType}`,
    skillsLine ? `🛠️ Skills: ${skillsLine}` : null,
    job.expiryDate ? `⏳ Apply Before: ${job.expiryDate}` : null,
    "",
    "🔗 Apply Now:",
    url,
    "",
    "📲 Stack School IT Jobs | stackschool.in",
  ];
  return lines.filter((l) => l !== null).join("\n");
}
