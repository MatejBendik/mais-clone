"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSidebar } from "@/components/ui/sidebar";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
  SidebarSeparator,
} from "@/components/ui/sidebar";
import {
  Home,
  BedDouble,
  BookOpen,
  Calendar,
  GraduationCap,
  CalendarRange,
  ClipboardList,
  FileText,
  MessageSquare,
  BookMarked,
  Shield,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { Locale } from "@/lib/i18n/config";

type NavItem = {
  href: string;
  labelKey: keyof typeof NAV_KEYS;
  icon: React.ComponentType<React.SVGProps<SVGSVGElement>>;
  roles?: string[]; // If specified, only show for these roles
};

const NAV_KEYS = {
  dashboard: "dashboard",
  accommodation: "accommodation",
  enrollment: "enrollment",
  appointments: "appointments",
  studies: "studies",
  schedule: "schedule",
  thesis: "thesis",
  certificates: "certificates",
  messages: "messages",
  teaching: "teaching",
  admin: "admin",
} as const;

export function AppSidebar({ 
  user,
  userRoles = [],
  locale,
  navigation,
}: { 
  user?: { email: string; full_name?: string; avatar_url?: string } | null;
  userRoles?: string[];
  locale: Locale;
  navigation: Record<string, string>;
}) {
  const pathname = usePathname();

  const NAV: NavItem[] = [
    { href: `/${locale}`, labelKey: "dashboard", icon: Home },
    { href: `/${locale}/accommodation`, labelKey: "accommodation", icon: BedDouble },
    { href: `/${locale}/enrollment`, labelKey: "enrollment", icon: BookOpen },
    { href: `/${locale}/appointments`, labelKey: "appointments", icon: Calendar },
    { href: `/${locale}/studies`, labelKey: "studies", icon: GraduationCap },
    { href: `/${locale}/schedule`, labelKey: "schedule", icon: CalendarRange },
    { href: `/${locale}/thesis`, labelKey: "thesis", icon: ClipboardList },
    { href: `/${locale}/certificates`, labelKey: "certificates", icon: FileText },
    { href: `/${locale}/messages`, labelKey: "messages", icon: MessageSquare },
    { href: `/${locale}/teaching`, labelKey: "teaching", icon: BookMarked, roles: ["teacher"] },
    { href: `/${locale}/admin`, labelKey: "admin", icon: Shield, roles: ["admin", "accommodation_admin"] },
  ];

  const { state } = useSidebar(); // "expanded" | "collapsed" | "mobile"

  return (
    <Sidebar collapsible="icon" className="border-r">
      <SidebarHeader
        className={state === "collapsed" ? "px-0 py-3" : "px-3 py-3"}
      >
        <Link
          href="/"
          className={`flex items-center gap-3 w-full ${state === "collapsed" ? "justify-center" : ""}`}
        >
          <div className="h-9 w-9 rounded-xl bg-primary/10 flex items-center justify-center ring-1 ring-primary/20">
            <GraduationCap className="h-5 w-5 text-primary" />
          </div>

          {state !== "collapsed" && (
            <div className="leading-tight">
              <div className="font-semibold tracking-tight">MAIS</div>
              <div className="text-xs text-muted-foreground -mt-0.5">
                Student Portal
              </div>
            </div>
          )}
        </Link>
      </SidebarHeader>

      <SidebarSeparator />

      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Navigation</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {NAV.filter(item => {
                // If item has no roles specified, show to everyone
                if (!item.roles || item.roles.length === 0) return true;
                // Otherwise, check if user has any of the required roles
                return item.roles.some(role => userRoles.includes(role));
              }).map((item) => {
                const Icon = item.icon;
                const active = pathname === item.href;
                const label = navigation[item.labelKey] || item.labelKey;
                return (
                  <SidebarMenuItem key={item.href}>
                    <SidebarMenuButton
                      asChild
                      isActive={active}
                      tooltip={label} // shows when collapsed
                    >
                      <Link
                        href={item.href}
                        className={cn(active && "font-medium")}
                      >
                        <Icon />
                        <span>{label}</span>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      {/* Desktop rail to click-collapse/expand */}
      <SidebarRail />
    </Sidebar>
  );
}
