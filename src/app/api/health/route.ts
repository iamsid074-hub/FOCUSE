import { NextResponse } from "next/server";
import { isSupabaseConfiguredServer } from "@/lib/supabase/server";

export async function GET() {
  return NextResponse.json({
    supabaseConfigured: isSupabaseConfiguredServer(),
    geminiConfigured: Boolean(process.env.GEMINI_API_KEY?.trim()),
    geminiModel: process.env.GEMINI_MODEL?.trim() || "gemini-2.5-flash",
  });
}
