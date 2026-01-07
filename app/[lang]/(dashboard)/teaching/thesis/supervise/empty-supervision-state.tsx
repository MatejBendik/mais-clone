"use client";

import { EmptyState } from "@/components/EmptyState";

export function EmptySupervisionState() {
  return (
    <EmptyState
      icon="users"
      title="No Theses"
      description="You are not currently supervising any theses. Students will appear here after you approve their assignment requests."
    />
  );
}
