import { createServerClient } from "@/lib/supabase/server";
import { NextRequest, NextResponse } from "next/server";

export async function GET(request: NextRequest) {
  const supabase = await createServerClient();
  
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const searchParams = request.nextUrl.searchParams;
  const filePath = searchParams.get("path");

  if (!filePath) {
    return NextResponse.json({ error: "Missing file path" }, { status: 400 });
  }

  // Get signed URL for download
  const { data, error } = await supabase.storage
    .from("thesis-docs")
    .createSignedUrl(filePath, 60); // 60 seconds expiry

  if (error || !data) {
    console.error("Failed to create signed URL:", error);
    return NextResponse.json({ error: "Failed to download file" }, { status: 500 });
  }

  return NextResponse.redirect(data.signedUrl);
}
