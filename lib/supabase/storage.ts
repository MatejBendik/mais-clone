import { createBrowserClient } from "./client";

const AVATARS_BUCKET = "avatars";
const MAX_FILE_SIZE = 2 * 1024 * 1024; // 2MB
const ALLOWED_MIME_TYPES = ["image/png", "image/jpeg", "image/webp"];

export interface UploadAvatarResult {
  success: boolean;
  path?: string;
  error?: string;
}

/**
 * Upload avatar to Supabase Storage
 * Path: avatars/<userId>/avatar.<ext>
 */
export async function uploadAvatar(
  file: File,
  userId: string
): Promise<UploadAvatarResult> {
  // Validate file size
  if (file.size > MAX_FILE_SIZE) {
    return {
      success: false,
      error: "File size must be less than 2MB",
    };
  }

  // Validate MIME type
  if (!ALLOWED_MIME_TYPES.includes(file.type)) {
    return {
      success: false,
      error: "Only PNG, JPEG, and WebP images are allowed",
    };
  }

  const supabase = createBrowserClient();

  // Extract file extension
  const ext = file.name.split(".").pop() || "jpg";
  const path = `${userId}/avatar.${ext}`;

  // Check if file exists
  const { data: existingFiles } = await supabase.storage
    .from(AVATARS_BUCKET)
    .list(userId);

  const fileExists = existingFiles?.some((f) =>
    f.name.startsWith("avatar.")
  );

  let uploadError;

  if (fileExists) {
    // Update existing file
    const { error } = await supabase.storage
      .from(AVATARS_BUCKET)
      .update(path, file, {
        cacheControl: "3600",
        upsert: true,
      });
    uploadError = error;
  } else {
    // Upload new file
    const { error } = await supabase.storage
      .from(AVATARS_BUCKET)
      .upload(path, file, {
        cacheControl: "3600",
        upsert: false,
      });
    uploadError = error;
  }

  if (uploadError) {
    return {
      success: false,
      error: uploadError.message,
    };
  }

  return {
    success: true,
    path,
  };
}

/**
 * Generate a public URL for avatar (Client-side)
 * Use this in client components only
 */
export async function getAvatarSignedUrl(
  path: string | null
): Promise<string | null> {
  if (!path) return null;

  const supabase = createBrowserClient();

  // Since bucket is public, we can use getPublicUrl
  const { data } = supabase.storage
    .from(AVATARS_BUCKET)
    .getPublicUrl(path);

  if (!data?.publicUrl) {
    console.error("No public URL returned");
    return null;
  }

  // Add cache-busting query parameter
  return `${data.publicUrl}?v=${Date.now()}`;
}

/**
 * Get public URL for avatar
 * This works in both client and server (synchronous)
 */
export function getAvatarPublicUrl(path: string | null, supabaseUrl: string): string | null {
  if (!path) return null;
  
  // Construct public URL manually
  const publicUrl = `${supabaseUrl}/storage/v1/object/public/${AVATARS_BUCKET}/${path}`;
  
  // Add cache-busting query parameter
  return `${publicUrl}?v=${Date.now()}`;
}
