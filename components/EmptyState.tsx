// components/EmptyState.tsx
"use client";

import * as React from "react";
import {
  Calendar,
  FileText,
  Inbox,
  BookOpen,
  GraduationCap,
  Home,
  Users,
  ClipboardList,
  MessageSquare,
  Search,
  FolderOpen,
  AlertCircle,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

// Map of icon names to components - add more as needed
const iconMap = {
  calendar: Calendar,
  "file-text": FileText,
  inbox: Inbox,
  "book-open": BookOpen,
  "graduation-cap": GraduationCap,
  home: Home,
  users: Users,
  "clipboard-list": ClipboardList,
  "message-square": MessageSquare,
  search: Search,
  "folder-open": FolderOpen,
  "alert-circle": AlertCircle,
} as const;

type IconName = keyof typeof iconMap;

type Action =
  | {
      label: string;
      onClick: () => void;
    }
  | undefined;

type EmptyStateProps = {
  icon: IconName;
  title: string;
  description?: string;
  className?: string;
  primaryAction?: Action;
  secondaryAction?: Action;
};

export function EmptyState({
  icon,
  title,
  description,
  className,
  primaryAction,
  secondaryAction,
}: EmptyStateProps) {
  const Icon = iconMap[icon] || Calendar;
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center rounded-lg border p-8 text-center",
        className,
      )}
    >
      <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-muted">
        <Icon className="h-6 w-6 text-muted-foreground" />
      </div>
      <h3 className="mb-1 text-lg font-semibold">{title}</h3>
      {description ? (
        <p className="mb-4 max-w-md text-sm text-muted-foreground">
          {description}
        </p>
      ) : null}
      {(primaryAction || secondaryAction) && (
        <div className="mt-2 flex flex-wrap items-center justify-center gap-2">
          {primaryAction ? (
            <Button onClick={primaryAction.onClick}>
              {primaryAction.label}
            </Button>
          ) : null}
          {secondaryAction ? (
            <Button variant="outline" onClick={secondaryAction.onClick}>
              {secondaryAction.label}
            </Button>
          ) : null}
        </div>
      )}
    </div>
  );
}
