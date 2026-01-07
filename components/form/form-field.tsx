import * as React from "react";
import { cn } from "@/lib/utils";

export function FormField({
  label,
  help,
  error,
  children,
  className,
}: {
  label: string;
  help?: string;
  error?: string;
  children: React.ReactNode;
  className?: string;
}) {
  const id = React.useId();
  const helpId = help ? `${id}-help` : undefined;
  const errorId = error ? `${id}-error` : undefined;

  return (
    <div className={cn("space-y-1.5", className)}>
      <label className="text-sm font-medium" htmlFor={id}>
        {label}
      </label>
      <div
        id={id}
        aria-describedby={[helpId, errorId].filter(Boolean).join(" ")}
      >
        {children}
      </div>
      {help && (
        <p id={helpId} className="text-xs text-muted-foreground">
          {help}
        </p>
      )}
      {error && (
        <p id={errorId} className="text-xs text-red-600">
          {error}
        </p>
      )}
    </div>
  );
}
