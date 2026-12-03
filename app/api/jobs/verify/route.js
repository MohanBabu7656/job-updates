import { NextResponse } from "next/server";
import { verifyAndExtractJob } from "@/lib/verifyJob";
import { formatWhatsAppPost } from "@/lib/formatWhatsApp";

export async function POST(req) {
  try {
    const body = await req.json();
    const style = body.style || "auto";

    // Supports either { job } from search OR { url, track } from Paste-URL verifier
    const inputJob = body.job || {
      id: `url-${Date.now()}`,
      title: body.title || "Pasted URL",
      company: body.company || "Direct Link",
      location: body.location || "India",
      description: "",
      redirect_url: (body.url || "").trim(),
      created: new Date().toISOString(),
      source: "Direct URL",
      sourceType: "career",
      track: body.track || "fresher",
    };

    if (!inputJob.redirect_url) {
      return NextResponse.json({ error: "No URL provided" }, { status: 400 });
    }

    const verified = await verifyAndExtractJob(inputJob);

    const formats =
      verified.status === "dead"
        ? { mass_hiring: "", corporate: "", walkin: "" }
        : {
            mass_hiring: formatWhatsAppPost(verified, "mass_hiring"),
            corporate: formatWhatsAppPost(verified, "corporate"),
            walkin: formatWhatsAppPost(verified, "walkin"),
          };

    const formattedPost =
      verified.status === "dead" ? "" : formatWhatsAppPost(verified, style);

    return NextResponse.json({
      ...verified,
      formats,
      formattedPost,
    });
  } catch (err) {
    return NextResponse.json(
      { error: `Verification error: ${err.message || err}` },
      { status: 500 }
    );
  }
}
