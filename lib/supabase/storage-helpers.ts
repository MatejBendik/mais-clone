import { createServerClient } from "./server";

/**
 * Generate a signed URL for private storage objects
 * @param bucket - Storage bucket name
 * @param path - File path within bucket
 * @param expiresIn - TTL in seconds (default: 1 hour)
 */
export async function getSignedUrl(
  bucket: string,
  path: string,
  expiresIn: number = 3600
): Promise<{ url: string | null; error: string | null }> {
  const supabase = await createServerClient();

  const { data, error } = await supabase.storage
    .from(bucket)
    .createSignedUrl(path, expiresIn);

  if (error) {
    console.error(`Error creating signed URL for ${bucket}/${path}:`, error);
    return { url: null, error: error.message };
  }

  return { url: data.signedUrl, error: null };
}

/**
 * Upload file to storage
 * @param bucket - Storage bucket name
 * @param path - File path within bucket
 * @param file - File to upload
 * @param contentType - MIME type
 */
export async function uploadFile(
  bucket: string,
  path: string,
  file: File | Buffer,
  contentType?: string
): Promise<{ path: string | null; error: string | null }> {
  const supabase = await createServerClient();

  const { error } = await supabase.storage
    .from(bucket)
    .upload(path, file, {
      contentType,
      upsert: false,
    });

  if (error) {
    console.error(`Error uploading to ${bucket}/${path}:`, error);
    return { path: null, error: error.message };
  }

  return { path, error: null };
}

/**
 * Delete file from storage
 * @param bucket - Storage bucket name
 * @param paths - File path(s) to delete
 */
export async function deleteFiles(
  bucket: string,
  paths: string[]
): Promise<{ success: boolean; error: string | null }> {
  const supabase = await createServerClient();

  const { error } = await supabase.storage.from(bucket).remove(paths);

  if (error) {
    console.error(`Error deleting from ${bucket}:`, error);
    return { success: false, error: error.message };
  }

  return { success: true, error: null };
}
