import { NextResponse } from "next/server";
import { searchAllSources } from "@/lib/sources";

export async function POST(req) {
  try {
    const filters = await req.json();
    const data = await searchAllSources(filters);
    return NextResponse.json(data);
  } catch (err) {
    return NextResponse.json(
      { error: `Search failed: ${err.message || err}` },
      { status: 500 }
    );
  }
}
