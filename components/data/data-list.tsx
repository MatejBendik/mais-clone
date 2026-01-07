// components/data/data-list.tsx
"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

export type DataListItem = {
  id: string | number;
  content: React.ReactNode;
};

type DataListProps = {
  items: DataListItem[];
  className?: string;
  itemClassName?: string;
};

/**
 * Simple responsive list for mobile views used across pages.
 * Renders each item inside a bordered, rounded block.
 */
export function DataList({ items, className, itemClassName }: DataListProps) {
  return (
    <div role="list" className={cn("grid gap-3", className)}>
      {items.map((item) => (
        <div
          key={item.id}
          role="listitem"
          className={cn("rounded-lg border p-3", itemClassName)}
        >
          {item.content}
        </div>
      ))}
    </div>
  );
}

export default DataList;
