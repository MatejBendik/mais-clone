// components/FilterBar.tsx
"use client";

import * as React from "react";
import { Search } from "lucide-react";
import { cn } from "@/lib/utils";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

type FilterBarProps = {
  searchPlaceholder?: string;
  searchValue: string;
  onSearchChange: (v: string) => void;
  /** Additional filter controls (e.g., <Select/>) */
  filters?: React.ReactNode;
  /** Called when the Reset button is clicked */
  onReset?: () => void;
  className?: string;
};

export function FilterBar({
  searchPlaceholder = "Search…",
  searchValue,
  onSearchChange,
  filters,
  onReset,
  className,
}: FilterBarProps) {
  return (
    <div
      className={cn(
        "rounded-lg border bg-background p-3 md:p-4 mb-6",
        className,
      )}
    >
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        {/* Search */}
        <div className="w-full md:max-w-md">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              value={searchValue}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder={searchPlaceholder}
              className="pl-9"
            />
          </div>
        </div>

        {/* Right side: filters + reset */}
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-end">
          {filters ? (
            <div className="flex flex-col gap-2 sm:flex-row">{filters}</div>
          ) : null}
          {onReset ? (
            <Button variant="outline" onClick={onReset} className="shrink-0">
              Reset
            </Button>
          ) : null}
        </div>
      </div>
    </div>
  );
}
