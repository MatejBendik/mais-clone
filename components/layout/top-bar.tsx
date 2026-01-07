"use client";

import * as React from "react";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
} from "@/components/ui/dropdown-menu";
import { Search, Globe } from "lucide-react";
import { UserMenu } from "@/components/layout/user-menu";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { usePathname, useRouter } from "next/navigation";
import type { Locale } from "@/lib/i18n/config";
import { localeNames } from "@/lib/i18n/config";

export function TopBar({ 
  user, 
  currentLocale 
}: { 
  user?: { email: string; full_name?: string | null; avatar_url?: string | null } | null;
  currentLocale: Locale;
}) {
  const router = useRouter();
  const pathname = usePathname();

  const switchLanguage = (newLocale: Locale) => {
    // Set cookie for persistence
    document.cookie = `NEXT_LOCALE=${newLocale}; path=/; max-age=31536000`; // 1 year
    
    // Replace current locale in pathname
    const segments = pathname.split('/');
    segments[1] = newLocale;
    const newPathname = segments.join('/');
    
    router.push(newPathname);
    router.refresh();
  };

  return (
    <header className="sticky top-0 z-40 flex h-16 shrink-0 items-center gap-2 border-b bg-background/95 px-4 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      {/* Sidebar toggle */}
      <SidebarTrigger className="shrink-0" />

      {/* Search */}
      <div className="flex-1 min-w-0 max-w-md">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search courses, rooms, people..."
            className="w-full pl-9"
          />
        </div>
      </div>

      {/* Spacer to push right controls to the right */}
      <div className="flex-1" />

      {/* Right controls */}
      <div className="flex items-center gap-2 shrink-0">
        {/* Theme Toggle */}
        <ThemeToggle />
        {/* Language menu */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              size="sm"
              className="items-center gap-1"
            >
              <Globe className="h-4 w-4" />
              <span className="hidden sm:inline">{currentLocale.toUpperCase()}</span>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" sideOffset={8}>
            <DropdownMenuItem onClick={() => switchLanguage("en")}>
              English
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => switchLanguage("sk")}>
              Slovenčina
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>

        {/* User Menu */}
        {user && <UserMenu user={user} />}
      </div>
    </header>
  );
}
