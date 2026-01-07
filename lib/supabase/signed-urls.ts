/**
 * Signed URL utilities for private Storage buckets
 * Official Docs:
 * - Supabase Storage Signed URLs: https://supabase.com/docs/reference/javascript/storage-from-createsignedurl
 * - Supabase Storage Security: https://supabase.com/docs/guides/storage/security/access-control
 */

import { createServerClient } from "@/lib/supabase/server";

/**
 * Default TTL for signed URLs (in seconds)
 * 1 hour = 3600 seconds
 */
const DEFAULT_SIGNED_URL_TTL = 3600;

/**
 * Generate a signed URL for a file in a private bucket (server-side only)
 * 
 * @param bucket - The bucket name ('thesis-docs' or 'thesis-reviews')
 * @param filePath - The full path to the file in the bucket
 * @param expiresIn - TTL in seconds (default: 1 hour)
 * @returns Signed URL with expiration, or null if generation fails
 * 
 * @example
 * const url = await getSignedUrl('thesis-docs', 'thesis-id/milestone-id/file.pdf');
 */
export async function getSignedUrl(
  bucket: string,
  filePath: string,
  expiresIn: number = DEFAULT_SIGNED_URL_TTL
): Promise<string | null> {
  try {
    const supabase = await createServerClient();

    const { data, error } = await supabase.storage
      .from(bucket)
      .createSignedUrl(filePath, expiresIn);

    if (error) {
      console.error(`Error generating signed URL for ${bucket}/${filePath}:`, error);
      return null;
    }

    if (!data?.signedUrl) {
      console.error(`No signed URL returned for ${bucket}/${filePath}`);
      return null;
    }

    return data.signedUrl;
  } catch (err) {
    console.error(`Exception generating signed URL for ${bucket}/${filePath}:`, err);
    return null;
  }
}

/**
 * Generate signed URLs for multiple files in batch
 * 
 * @param bucket - The bucket name
 * @param filePaths - Array of file paths
 * @param expiresIn - TTL in seconds (default: 1 hour)
 * @returns Map of filePath → signedUrl (null if generation failed)
 */
export async function getSignedUrls(
  bucket: string,
  filePaths: string[],
  expiresIn: number = DEFAULT_SIGNED_URL_TTL
): Promise<Map<string, string | null>> {
  const results = new Map<string, string | null>();

  // Generate signed URLs in parallel
  const promises = filePaths.map(async (path) => {
    const url = await getSignedUrl(bucket, path, expiresIn);
    return { path, url };
  });

  const resolved = await Promise.all(promises);

  for (const { path, url } of resolved) {
    results.set(path, url);
  }

  return results;
}

/**
 * Generate signed URL for thesis document
 * Convenience wrapper for thesis-docs bucket
 */
export async function getThesisDocumentUrl(
  filePath: string,
  expiresIn?: number
): Promise<string | null> {
  return getSignedUrl("thesis-docs", filePath, expiresIn);
}

/**
 * Generate signed URL for thesis review document
 * Convenience wrapper for thesis-reviews bucket
 */
export async function getThesisReviewUrl(
  filePath: string,
  expiresIn?: number
): Promise<string | null> {
  return getSignedUrl("thesis-reviews", filePath, expiresIn);
}

/**
 * Upload file to thesis-docs bucket
 * Returns the storage path on success, null on failure
 * 
 * @param file - File object from FormData
 * @param thesisId - UUID of the thesis
 * @param milestoneId - Optional milestone UUID
 * @returns Storage path or null
 */
export async function uploadThesisDocument(
  file: File,
  thesisId: string,
  milestoneId?: string
): Promise<string | null> {
  try {
    const supabase = await createServerClient();

    // Generate unique file path: thesis-id/milestone-id?/timestamp-filename
    const timestamp = Date.now();
    const sanitizedName = file.name.replace(/[^a-zA-Z0-9.-]/g, "_");
    const folder = milestoneId
      ? `${thesisId}/${milestoneId}`
      : `${thesisId}`;
    const filePath = `${folder}/${timestamp}-${sanitizedName}`;

    const { data, error } = await supabase.storage
      .from("thesis-docs")
      .upload(filePath, file, {
        cacheControl: "3600",
        upsert: false,
      });

    if (error) {
      console.error("Error uploading thesis document:", error);
      return null;
    }

    return data.path;
  } catch (err) {
    console.error("Exception uploading thesis document:", err);
    return null;
  }
}

/**
 * Upload review file to thesis-reviews bucket
 * Returns the storage path on success, null on failure
 * 
 * @param file - File object from FormData
 * @param thesisId - UUID of the thesis
 * @param reviewerId - UUID of the reviewer
 * @returns Storage path or null
 */
export async function uploadReviewDocument(
  file: File,
  thesisId: string,
  reviewerId: string
): Promise<string | null> {
  try {
    const supabase = await createServerClient();

    // Generate unique file path: thesis-id/reviewer-id/timestamp-filename
    const timestamp = Date.now();
    const sanitizedName = file.name.replace(/[^a-zA-Z0-9.-]/g, "_");
    const filePath = `${thesisId}/${reviewerId}/${timestamp}-${sanitizedName}`;

    const { data, error } = await supabase.storage
      .from("thesis-reviews")
      .upload(filePath, file, {
        cacheControl: "3600",
        upsert: false,
      });

    if (error) {
      console.error("Error uploading review document:", error);
      return null;
    }

    return data.path;
  } catch (err) {
    console.error("Exception uploading review document:", err);
    return null;
  }
}

/**
 * Delete file from storage
 * 
 * @param bucket - Bucket name
 * @param filePath - Path to file
 * @returns true on success, false on failure
 */
export async function deleteFile(
  bucket: string,
  filePath: string
): Promise<boolean> {
  try {
    const supabase = await createServerClient();

    const { error } = await supabase.storage.from(bucket).remove([filePath]);

    if (error) {
      console.error(`Error deleting file ${bucket}/${filePath}:`, error);
      return false;
    }

    return true;
  } catch (err) {
    console.error(`Exception deleting file ${bucket}/${filePath}:`, err);
    return false;
  }
}
