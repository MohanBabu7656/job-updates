import { NextResponse } from "next/server";
import { getSourceConfigStatus } from "@/lib/sources";

export async function GET() {
  return NextResponse.json({
    ok: true,
    sources: {
      careerBoards: true,
      webFeeds: true,
      remotive: true,
      ...getSourceConfigStatus(),
    },
  });
}
