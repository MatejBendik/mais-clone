"use client";

import * as React from "react";
import { AppSidebarLayout } from "@/components/layout/app-sidebar";

export function AppShell({
  children,
  user,
}: {
  children: React.ReactNode;
  user: { email?: string | null } | null;
}) {
  return (
    <AppSidebarLayout userEmail={user?.email ?? null}>
      {children}
    </AppSidebarLayout>
  );
}
