import * as React from "react";
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

/**
 * Simple data table wrapper built on shadcn/ui Table (no TanStack).
 * Pass column headers and rows as arrays. Use strings or React nodes.
 */
export function DataTable({
  columns,
  rows,
  caption,
}: {
  columns: (string | React.ReactNode)[];
  rows: Array<string | React.ReactNode>[];
  caption?: string;
}) {
  return (
    <div className="overflow-x-auto rounded-md border border-border">
      <Table>
        {caption && <TableCaption>{caption}</TableCaption>}
        <TableHeader>
          <TableRow>
            {columns.map((col, i) => (
              <TableHead key={i}>{col}</TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.length === 0 ? (
            <TableRow>
              <TableCell
                className="text-muted-foreground"
                colSpan={columns.length}
              >
                No data
              </TableCell>
            </TableRow>
          ) : (
            rows.map((r, ri) => (
              <TableRow key={ri}>
                {r.map((cell, ci) => (
                  <TableCell key={ci}>{cell}</TableCell>
                ))}
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>
    </div>
  );
}
