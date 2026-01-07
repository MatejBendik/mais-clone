import { redirect } from "next/navigation";
import { createServerClient } from "@/lib/supabase/server";
import { getSignedAvatarUrl } from "@/lib/supabase/storage-server";
import { getUserRoles } from "@/lib/auth/roles";
import { PageHeader } from "@/components/layout/page-header";
import { ProfileForm } from "./profile-form";
import type { ProfileRow } from "@/types/db";
import { getDictionary } from "@/lib/i18n/get-dictionary";
import type { Locale } from "@/lib/i18n/config";

export default async function ProfilePage({
  params,
}: {
  params: Promise<{ lang: Locale }>;
}) {
  const { lang } = await params;
  const dict = await getDictionary(lang);
  const supabase = await createServerClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    redirect("/login");
  }

  // Fetch profile
  let profile: ProfileRow | null = null;
  
  const { data, error: profileError } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .single();

  if (data) {
    profile = data as ProfileRow;
  } else if (profileError) {
    // If profile doesn't exist, create one (fallback in case trigger didn't work)
    if (profileError.code === "PGRST116") {
      const { error: insertError } = await supabase
        .from("profiles")
        .insert({
          id: user.id,
          email: user.email,
        } as any);

      if (!insertError) {
        // Fetch the newly created profile
        const { data: newData } = await supabase
          .from("profiles")
          .select("*")
          .eq("id", user.id)
          .single();
        
        profile = newData as ProfileRow | null;
      }
    } else {
      // Other database error
      console.error("Profile fetch error:", profileError);
    }
  }

  if (!profile) {
    return (
      <div>
        <PageHeader
          title={dict.profile.title}
          breadcrumbs={[{ label: dict.common.home, href: `/${lang}` }, { label: dict.profile.title }]}
        />
        <div className="p-4">
          <p className="text-destructive">{dict.profile.failedToLoad}</p>
        </div>
      </div>
    );
  }

  // Get signed avatar URL if avatar_path exists
  const avatarUrl = profile.avatar_path
    ? getSignedAvatarUrl(profile.avatar_path)
    : null;

  // Get user roles
  const userRoles = await getUserRoles(user.id);

  return (
    <div>
      <PageHeader
        title={dict.profile.title}
        breadcrumbs={[{ label: dict.common.home, href: `/${lang}` }, { label: dict.profile.title }]}
      />
      <ProfileForm 
        profile={profile} 
        userId={user.id} 
        avatarUrl={avatarUrl}
        userRoles={userRoles}
      />
    </div>
  );
}

