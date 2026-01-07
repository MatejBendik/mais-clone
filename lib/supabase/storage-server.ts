/**
 * Server-only storage utilities
 * This file uses next/headers and should only be imported by server components
 */

/**
 * Get public URL for avatar (Server-side)
 * Since the bucket is public, we can construct the URL directly
 */
export function getAvatarPublicUrl(path: string | null): string | null {
  if (!path) return null;

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!supabaseUrl) {
    console.error("NEXT_PUBLIC_SUPABASE_URL is not defined");
    return null;
  }

  // Construct public URL manually
  const publicUrl = `${supabaseUrl}/storage/v1/object/public/avatars/${path}`;

  // Add cache-busting query parameter
  return `${publicUrl}?v=${Date.now()}`;
}

// Export alias for consistency
export { getAvatarPublicUrl as getSignedAvatarUrl };
