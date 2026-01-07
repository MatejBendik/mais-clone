"use client";

import { EmptyState } from "@/components/EmptyState";

export function EmptyRequestsState() {
  return (
    <EmptyState
      icon="clipboard-list"
      title="No Pending Requests"
      description="There are currently no pending thesis assignment requests."
    />
  );
}
