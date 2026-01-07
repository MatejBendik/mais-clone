"use server";

import { createServerClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";

export async function getSignedDownloadUrl(materialId: string, storagePath: string) {
  const supabase = await createServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  // Verify student has access to this material
  const { data: material, error: materialError } = await supabase
    .from("materials")
    .select("offering_id")
    .eq("id", materialId)
    .single();

  if (materialError || !material) {
    throw new Error("Material not found");
  }

  // Verify enrollment
  const { data: enrollment } = await supabase
    .from("enrollments")
    .select("id")
    .eq("offering_id", material.offering_id)
    .eq("student_id", user.id)
    .single();

  if (!enrollment) {
    throw new Error("Access denied: You are not enrolled in this course");
  }

  // Generate signed URL (valid for 1 hour)
  const { data, error } = await supabase.storage
    .from("materials")
    .createSignedUrl(storagePath, 3600);

  if (error) {
    throw new Error(`Failed to generate download URL: ${error.message}`);
  }

  return data.signedUrl;
}
