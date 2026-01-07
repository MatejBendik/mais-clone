import type { Metadata } from "next";
import "../globals.css";

import { SidebarProvider } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/layout/app-sidebar";
import { TopBar } from "@/components/layout/top-bar";
import { Toaster } from "@/components/ui/sonner";
import { ThemeProvider } from "next-themes";
import { createServerClient, getCurrentUser } from "@/lib/supabase/server";
import { getSignedAvatarUrl } from "@/lib/supabase/storage-server";
import { getUserRoles } from "@/lib/auth/roles";
import type { Locale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/get-dictionary";

export const metadata: Metadata = {
  title: "MAIS Clone",
  description: "Educational, non-commercial MAIS Clone (modern UI/UX).",
};

export default async function LangLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ lang: Locale }>;
}) {
  const { lang } = await params;
  const dict = await getDictionary(lang);
  
  // Use cached getCurrentUser instead of creating new client
  const authUser = await getCurrentUser();

  // If user is logged in, fetch their profile
  let userData = null;
  let userRoles: string[] = [];
  if (authUser) {
    const supabase = await createServerClient();
    const { data: profile } = await supabase
      .from("profiles")
      .select("full_name, avatar_path")
      .eq("id", authUser.id)
      .single();

    const avatarUrl = (profile as any)?.avatar_path 
      ? getSignedAvatarUrl((profile as any).avatar_path) 
      : undefined;

    userData = {
      email: authUser.email || "",
      full_name: (profile as any)?.full_name || undefined,
      avatar_url: avatarUrl || undefined,
    };

    // Get user roles
    userRoles = await getUserRoles(authUser.id);
  }

  return (
    <html lang={lang} suppressHydrationWarning>
      <body className="min-h-screen bg-background text-foreground antialiased" suppressHydrationWarning>
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
          <SidebarProvider defaultOpen>
          {/* Left navigation */}
          <AppSidebar user={userData} userRoles={userRoles} locale={lang} navigation={dict.navigation} />

          {/* Main area with sticky header */}
          <main className="flex min-h-svh w-full flex-col overflow-x-hidden">
            <TopBar user={userData} currentLocale={lang} />
            <div className="container mx-auto max-w-7xl px-4 py-6">
              {children}
            </div>
          </main>
          </SidebarProvider>
          <Toaster />
        </ThemeProvider>
      </body>
    </html>
  );
}
