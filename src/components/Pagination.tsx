"use client";

import React, { useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
} from "lucide-react";

export type PageSizeOption = 10 | 20 | 30 | 50 | "all";

export interface PaginationProps {
  currentPage: number;
  totalItems: number;
  pageSize: PageSizeOption;
  onPageChange: (page: number) => void;
  onPageSizeChange: (size: PageSizeOption) => void;
  className?: string;
  itemLabel?: string;
}

export function usePagination<T>(items: T[], defaultPageSize: PageSizeOption = 10) {
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState<PageSizeOption>(defaultPageSize);

  const isAll = pageSize === "all";
  const numericPageSize = isAll ? Math.max(1, items.length) : (pageSize as number);
  const totalPages = isAll || items.length === 0 ? 1 : Math.ceil(items.length / numericPageSize);

  // Keep current page within valid range
  const safeCurrentPage = Math.min(Math.max(1, currentPage), totalPages);

  const paginatedItems = isAll
    ? items
    : items.slice((safeCurrentPage - 1) * numericPageSize, safeCurrentPage * numericPageSize);

  const handlePageSizeChange = (newSize: PageSizeOption) => {
    setPageSize(newSize);
    setCurrentPage(1);
  };

  return {
    currentPage: safeCurrentPage,
    pageSize,
    setCurrentPage,
    setPageSize: handlePageSizeChange,
    paginatedItems,
    totalItems: items.length,
    totalPages,
  };
}

export function Pagination({
  currentPage,
  totalItems,
  pageSize,
  onPageChange,
  onPageSizeChange,
  className = "",
  itemLabel = "records",
}: PaginationProps) {
  if (totalItems === 0) return null;

  const isAll = pageSize === "all";
  const numericPageSize = isAll ? totalItems : (pageSize as number);
  const totalPages = isAll ? 1 : Math.max(1, Math.ceil(totalItems / numericPageSize));

  const startItem = totalItems === 0 ? 0 : isAll ? 1 : (currentPage - 1) * numericPageSize + 1;
  const endItem = isAll ? totalItems : Math.min(currentPage * numericPageSize, totalItems);

  // Generate numbered pages with smart ellipsis
  const getPageNumbers = (): (number | "...")[] => {
    if (totalPages <= 7) {
      return Array.from({ length: totalPages }, (_, i) => i + 1);
    }
    if (currentPage <= 4) {
      return [1, 2, 3, 4, 5, "...", totalPages];
    }
    if (currentPage >= totalPages - 3) {
      return [1, "...", totalPages - 4, totalPages - 3, totalPages - 2, totalPages - 1, totalPages];
    }
    return [1, "...", currentPage - 1, currentPage, currentPage + 1, "...", totalPages];
  };

  const pageNumbers = getPageNumbers();

  return (
    <div
      className={`px-4 py-3.5 bg-white border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs select-none ${className}`}
    >
      {/* Left side: Page Size Selector & Showing Counter */}
      <div className="flex flex-wrap items-center gap-3 text-slate-500 w-full sm:w-auto justify-between sm:justify-start">
        <div className="flex items-center gap-1.5">
          <span>Show:</span>
          <select
            value={pageSize}
            onChange={(e) => {
              const val = e.target.value === "all" ? "all" : (Number(e.target.value) as PageSizeOption);
              onPageSizeChange(val);
              onPageChange(1);
            }}
            className="px-2 py-1 bg-slate-50 border border-slate-200 rounded-lg text-xs font-bold text-navy-950 focus:bg-white focus:outline-none focus:ring-1 focus:ring-brand-500 cursor-pointer"
          >
            <option value={10}>10</option>
            <option value={20}>20</option>
            <option value={30}>30</option>
            <option value={50}>50</option>
            <option value="all">All</option>
          </select>
          <span className="hidden sm:inline">per page</span>
        </div>

        <span className="text-slate-300 hidden sm:inline">|</span>

        <p className="text-slate-600">
          Showing <span className="font-bold text-navy-950">{startItem}</span> to{" "}
          <span className="font-bold text-navy-950">{endItem}</span> of{" "}
          <span className="font-bold text-navy-950">{totalItems}</span> {itemLabel}
        </p>
      </div>

      {/* Right side: Page Navigation Buttons */}
      {!isAll && totalPages > 1 && (
        <div className="flex items-center gap-1 w-full sm:w-auto justify-center sm:justify-end">
          {/* First Page */}
          <button
            type="button"
            onClick={() => onPageChange(1)}
            disabled={currentPage === 1}
            className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-600 disabled:opacity-30 disabled:cursor-not-allowed transition"
            title="First Page"
          >
            <ChevronsLeft className="w-4 h-4" />
          </button>

          {/* Previous Page */}
          <button
            type="button"
            onClick={() => onPageChange(Math.max(1, currentPage - 1))}
            disabled={currentPage === 1}
            className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-600 disabled:opacity-30 disabled:cursor-not-allowed transition"
            title="Previous Page"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          {/* Page Numbers */}
          <div className="flex items-center gap-1 mx-1">
            {pageNumbers.map((p, idx) =>
              p === "..." ? (
                <span key={`dots-${idx}`} className="px-1.5 py-1 text-slate-400 font-bold">
                  ...
                </span>
              ) : (
                <button
                  key={`page-${p}`}
                  type="button"
                  onClick={() => onPageChange(p as number)}
                  className={`min-w-[30px] h-7 px-2 rounded-lg font-bold text-xs transition ${
                    currentPage === p
                      ? "bg-brand-600 text-white shadow-xs"
                      : "border border-slate-200 hover:bg-slate-50 text-slate-700"
                  }`}
                >
                  {p}
                </button>
              )
            )}
          </div>

          {/* Next Page */}
          <button
            type="button"
            onClick={() => onPageChange(Math.min(totalPages, currentPage + 1))}
            disabled={currentPage === totalPages}
            className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-600 disabled:opacity-30 disabled:cursor-not-allowed transition"
            title="Next Page"
          >
            <ChevronRight className="w-4 h-4" />
          </button>

          {/* Last Page */}
          <button
            type="button"
            onClick={() => onPageChange(totalPages)}
            disabled={currentPage === totalPages}
            className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-600 disabled:opacity-30 disabled:cursor-not-allowed transition"
            title="Last Page"
          >
            <ChevronsRight className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
}
