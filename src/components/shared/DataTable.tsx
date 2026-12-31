"use client";

import * as React from "react";
import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";

export interface DataTableColumn<T> {
  key: string;
  header: string;
  cell: (row: T) => React.ReactNode;
  headerClassName?: string;
  cellClassName?: string;
}

export interface DataTableProps<T> {
  columns: DataTableColumn<T>[];
  data: T[];
  rowKey: (row: T, index: number) => string;
  caption?: string;
  emptyMessage?: string;
  searchable?: boolean;
  searchPlaceholder?: string;
  searchFilter?: (row: T, query: string) => boolean;
  responsiveStack?: boolean;
  className?: string;
}

export function DataTable<T>({
  columns,
  data,
  rowKey,
  caption,
  emptyMessage = "Chưa có dữ liệu hiển thị.",
  searchable = false,
  searchPlaceholder = "Tìm kiếm...",
  searchFilter,
  responsiveStack = true,
  className,
}: DataTableProps<T>) {
  const [query, setQuery] = React.useState("");
  const captionId = React.useId();

  const filteredData = React.useMemo(() => {
    const trimmed = query.trim().toLowerCase();
    if (!searchable || !trimmed || !searchFilter) return data;
    return data.filter((row) => searchFilter(row, trimmed));
  }, [data, query, searchable, searchFilter]);

  return (
    <div className={cn("space-y-3", className)}>
      {searchable && searchFilter ? (
        <div className="relative max-w-sm">
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
          />
          <Input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={searchPlaceholder}
            aria-label={searchPlaceholder}
            enterKeyHint="search"
            className="pl-9"
          />
        </div>
      ) : null}

      <div
        tabIndex={0}
        role="region"
        aria-labelledby={caption ? captionId : undefined}
        aria-label={caption ? undefined : "Bảng dữ liệu"}
        className="acadeos-table-wrapper rounded-xl border border-border bg-card shadow-xs"
      >
        <Table className={responsiveStack ? "acadeos-table--responsive" : undefined}>
          {caption ? (
            <caption id={captionId} className="sr-only">
              {caption}
            </caption>
          ) : null}
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              {columns.map((col) => (
                <TableHead key={col.key} className={col.headerClassName}>
                  {col.header}
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredData.length === 0 ? (
              <TableRow className="hover:bg-transparent">
                <TableCell
                  colSpan={columns.length}
                  className="py-10 text-center text-sm text-muted-foreground"
                >
                  {emptyMessage}
                </TableCell>
              </TableRow>
            ) : (
              filteredData.map((row, idx) => (
                <TableRow key={rowKey(row, idx)}>
                  {columns.map((col) => (
                    <TableCell
                      key={col.key}
                      data-label={col.header}
                      className={col.cellClassName}
                    >
                      {col.cell(row)}
                    </TableCell>
                  ))}
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}