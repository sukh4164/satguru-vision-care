"use client";

import React, { useState, useEffect, useRef, useMemo } from "react";
import Link from "next/link";
import {
  Calendar,
  ChevronLeft,
  ChevronRight,
  MessageSquare,
  CheckCircle2,
  Clock,
  AlertCircle,
  Filter,
  X,
} from "lucide-react";
import { formatDate, formatWhatsAppUrl } from "@/lib/utils";

export interface FollowupItem {
  id: number;
  customer_id?: number;
  customer_name: string;
  customer_mobile: string;
  customer_whatsapp?: string;
  type: string;
  scheduled_date: string;
  notes?: string;
  status?: string;
}

interface FollowupsSliderProps {
  followups: FollowupItem[];
  totalCount: number;
  itemsPerSlide?: number;
}

type DateFilterType = "all" | "today" | "week" | "future" | "custom";

export function FollowupsSlider({
  followups,
  totalCount,
  itemsPerSlide = 3,
}: FollowupsSliderProps) {
  const [currentSlide, setCurrentSlide] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [dateFilter, setDateFilter] = useState<DateFilterType>("all");
  const [customDate, setCustomDate] = useState("");
  const touchStartX = useRef<number | null>(null);

  // Helper to calculate days diff from today
  const getDaysDiff = (dateStr: string) => {
    if (!dateStr) return 0;
    const parts = dateStr.split("-").map(Number);
    if (parts.length !== 3) return 0;
    const target = new Date(parts[0], parts[1] - 1, parts[2]);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return Math.round((target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
  };

  // Helper to format due date badge with relative time
  const getDueDateInfo = (dateStr: string) => {
    const diff = getDaysDiff(dateStr);

    if (diff < 0) {
      return {
        label: `Overdue (${Math.abs(diff)}d ago)`,
        fullDate: formatDate(dateStr),
        badgeClass: "bg-rose-100 text-rose-700 border border-rose-200 font-bold",
        dotColor: "bg-rose-500",
      };
    }
    if (diff === 0) {
      return {
        label: "Today",
        fullDate: formatDate(dateStr),
        badgeClass: "bg-emerald-100 text-emerald-800 border border-emerald-300 font-bold",
        dotColor: "bg-emerald-500",
      };
    }
    if (diff === 1) {
      return {
        label: "Tomorrow",
        fullDate: formatDate(dateStr),
        badgeClass: "bg-amber-100 text-amber-800 border border-amber-300 font-bold",
        dotColor: "bg-amber-500",
      };
    }
    if (diff <= 7) {
      return {
        label: `In ${diff} days (${formatDate(dateStr)})`,
        fullDate: formatDate(dateStr),
        badgeClass: "bg-sky-100 text-sky-800 border border-sky-200 font-medium",
        dotColor: "bg-sky-500",
      };
    }
    if (diff <= 30) {
      const weeks = Math.round(diff / 7);
      return {
        label: `${formatDate(dateStr)} (in ${weeks}w)`,
        fullDate: formatDate(dateStr),
        badgeClass: "bg-slate-100 text-slate-700 border border-slate-200 font-medium",
        dotColor: "bg-slate-400",
      };
    }

    const months = Math.round(diff / 30.5);
    return {
      label: `${formatDate(dateStr)} (in ${months}m)`,
      fullDate: formatDate(dateStr),
      badgeClass: "bg-slate-100 text-slate-600 border border-slate-200 font-medium",
      dotColor: "bg-slate-400",
    };
  };

  // Counts for tabs
  const { todayCount, weekCount, futureCount } = useMemo(() => {
    let today = 0;
    let week = 0;
    let future = 0;

    followups.forEach((f) => {
      const diff = getDaysDiff(f.scheduled_date);
      if (diff === 0 || diff < 0) today++;
      if (diff >= 0 && diff <= 7) week++;
      if (diff > 7) future++;
    });

    return { todayCount: today, weekCount: week, futureCount: future };
  }, [followups]);

  // Filtered followups based on active date filter
  const filteredFollowups = useMemo(() => {
    return followups.filter((f) => {
      if (dateFilter === "all") return true;
      if (dateFilter === "custom" && customDate) {
        return f.scheduled_date === customDate;
      }
      const diff = getDaysDiff(f.scheduled_date);
      if (dateFilter === "today") return diff <= 0; // Today or overdue
      if (dateFilter === "week") return diff >= 0 && diff <= 7; // Next 7 days
      if (dateFilter === "future") return diff > 7; // Future / Later
      return true;
    });
  }, [followups, dateFilter, customDate]);

  // Chunk filtered items into slides of itemsPerSlide (default 3)
  const slides: FollowupItem[][] = useMemo(() => {
    const res: FollowupItem[][] = [];
    for (let i = 0; i < filteredFollowups.length; i += itemsPerSlide) {
      res.push(filteredFollowups.slice(i, i + itemsPerSlide));
    }
    return res;
  }, [filteredFollowups, itemsPerSlide]);

  const totalSlides = slides.length;

  // Reset slide when filter changes
  useEffect(() => {
    setCurrentSlide(0);
  }, [dateFilter, customDate]);

  // Auto slide every 5 seconds if multiple slides and not hovered
  useEffect(() => {
    if (totalSlides <= 1 || isPaused) return;

    const timer = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % totalSlides);
    }, 5000);

    return () => clearInterval(timer);
  }, [totalSlides, isPaused]);

  const handlePrev = () => {
    setCurrentSlide((prev) => (prev === 0 ? totalSlides - 1 : prev - 1));
  };

  const handleNext = () => {
    setCurrentSlide((prev) => (prev + 1) % totalSlides);
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null) return;
    const diff = touchStartX.current - e.changedTouches[0].clientX;
    if (Math.abs(diff) > 40) {
      if (diff > 0) {
        handleNext();
      } else {
        handlePrev();
      }
    }
    touchStartX.current = null;
  };

  return (
    <div
      className="bg-white rounded-2xl border border-slate-200 shadow-xs p-5 sm:p-6 space-y-3.5"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
    >
      {/* Header with Title, Slider Controls & All Link */}
      <div className="flex items-center justify-between pb-2.5 border-b border-slate-100 gap-2">
        <h3 className="font-bold text-navy-950 text-sm flex items-center gap-2">
          <Calendar className="w-4 h-4 text-sky-600 shrink-0" />
          <span>Upcoming Follow-ups & Recalls</span>
        </h3>

        <div className="flex items-center gap-2 shrink-0">
          {totalSlides > 1 && (
            <div className="flex items-center gap-1 bg-slate-50 border border-slate-200 rounded-lg p-0.5">
              <button
                type="button"
                onClick={handlePrev}
                className="p-1 rounded text-slate-500 hover:text-navy-950 hover:bg-white transition"
                title="Previous slide"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
              <span className="text-[10px] font-bold font-mono px-1 text-slate-600">
                {currentSlide + 1}/{totalSlides}
              </span>
              <button
                type="button"
                onClick={handleNext}
                className="p-1 rounded text-slate-500 hover:text-navy-950 hover:bg-white transition"
                title="Next slide"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          <Link
            href="/dashboard/followups"
            className="text-xs font-bold text-brand-600 hover:text-brand-700 hover:underline"
          >
            All ({totalCount})
          </Link>
        </div>
      </div>

      {/* Date-wise Quick Filter Tabs */}
      <div className="flex items-center justify-between gap-1 text-[11px] font-medium overflow-x-auto pb-1 no-scrollbar">
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setDateFilter("all")}
            className={`px-2.5 py-1 rounded-lg transition shrink-0 ${
              dateFilter === "all"
                ? "bg-navy-900 text-white font-bold shadow-xs"
                : "bg-slate-100 text-slate-600 hover:bg-slate-200"
            }`}
          >
            All ({followups.length})
          </button>

          <button
            type="button"
            onClick={() => setDateFilter("today")}
            className={`px-2.5 py-1 rounded-lg transition shrink-0 flex items-center gap-1 ${
              dateFilter === "today"
                ? "bg-emerald-700 text-white font-bold shadow-xs"
                : "bg-slate-100 text-slate-600 hover:bg-slate-200"
            }`}
          >
            <span
              className={`w-1.5 h-1.5 rounded-full ${
                todayCount > 0 ? "bg-emerald-500 animate-pulse" : "bg-slate-400"
              }`}
            />
            <span>Today ({todayCount})</span>
          </button>

          <button
            type="button"
            onClick={() => setDateFilter("week")}
            className={`px-2.5 py-1 rounded-lg transition shrink-0 ${
              dateFilter === "week"
                ? "bg-sky-700 text-white font-bold shadow-xs"
                : "bg-slate-100 text-slate-600 hover:bg-slate-200"
            }`}
          >
            7 Days ({weekCount})
          </button>

          <button
            type="button"
            onClick={() => setDateFilter("future")}
            className={`px-2.5 py-1 rounded-lg transition shrink-0 ${
              dateFilter === "future"
                ? "bg-brand-700 text-white font-bold shadow-xs"
                : "bg-slate-100 text-slate-600 hover:bg-slate-200"
            }`}
          >
            Upcoming ({futureCount})
          </button>
        </div>

        {/* Date Selector input */}
        <div className="relative shrink-0 flex items-center">
          <input
            type="date"
            value={customDate}
            onChange={(e) => {
              setCustomDate(e.target.value);
              setDateFilter(e.target.value ? "custom" : "all");
            }}
            className="w-7 h-7 opacity-0 absolute cursor-pointer"
            title="Filter by specific date"
          />
          <button
            type="button"
            className={`p-1.5 rounded-lg border transition ${
              customDate
                ? "bg-brand-50 border-brand-300 text-brand-700"
                : "bg-white border-slate-200 text-slate-500 hover:bg-slate-50"
            }`}
            title={customDate ? `Filtered: ${customDate}` : "Pick specific date"}
          >
            <Calendar className="w-3.5 h-3.5" />
          </button>
          {customDate && (
            <button
              type="button"
              onClick={() => {
                setCustomDate("");
                setDateFilter("all");
              }}
              className="ml-1 text-slate-400 hover:text-slate-600 p-0.5"
              title="Clear date filter"
            >
              <X className="w-3 h-3" />
            </button>
          )}
        </div>
      </div>

      {/* Slider Viewport */}
      {filteredFollowups.length === 0 ? (
        <div className="py-8 text-center text-slate-400 space-y-2 bg-slate-50/50 rounded-xl border border-slate-100">
          <Clock className="w-7 h-7 text-slate-300 mx-auto" />
          <div>
            <p className="text-xs font-bold text-navy-950">
              {dateFilter === "today"
                ? "No follow-ups due today"
                : dateFilter === "week"
                ? "No follow-ups scheduled for next 7 days"
                : customDate
                ? `No follow-ups scheduled for ${formatDate(customDate)}`
                : "No pending follow-ups"}
            </p>
            <p className="text-[11px] text-slate-500 mt-0.5">
              {dateFilter !== "all" ? (
                <button
                  type="button"
                  onClick={() => {
                    setDateFilter("all");
                    setCustomDate("");
                  }}
                  className="text-brand-600 font-bold hover:underline"
                >
                  View all upcoming recalls ({followups.length})
                </button>
              ) : (
                "All scheduled customer recalls are completed!"
              )}
            </p>
          </div>
        </div>
      ) : (
        <div
          className="overflow-hidden relative touch-pan-y"
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
        >
          <div
            className="flex transition-transform duration-500 ease-in-out"
            style={{ transform: `translateX(-${currentSlide * 100}%)` }}
          >
            {slides.map((slideItems, slideIdx) => (
              <div
                key={`slide-${slideIdx}`}
                className="w-full shrink-0 flex flex-col space-y-2.5"
              >
                {slideItems.map((f) => {
                  const phone = f.customer_whatsapp || f.customer_mobile || "";
                  const dueInfo = getDueDateInfo(f.scheduled_date);
                  const waMsg = `Hello ${f.customer_name},\nThis is a friendly reminder from *SATGURU VISION CARE* regarding: *${f.type}* scheduled on *${dueInfo.fullDate}*.\n\n${f.notes || "We look forward to welcoming you to the store."}\n\nFor any queries, contact us at +91 98708 33033.`;
                  const waUrl = formatWhatsAppUrl(phone, waMsg);

                  return (
                    <div
                      key={f.id}
                      className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 hover:bg-slate-100/70 hover:border-slate-300 transition space-y-1.5"
                    >
                      {/* Top: Customer Name & Type Badge */}
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-navy-950 truncate">
                          {f.customer_name}
                        </span>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-brand-100 text-brand-800 shrink-0">
                          {f.type}
                        </span>
                      </div>

                      {/* Middle: Notes */}
                      <p className="text-[11px] text-slate-500 line-clamp-1">
                        {f.notes || "Recall scheduled"}
                      </p>

                      {/* Bottom: Date-wise status & WhatsApp */}
                      <div className="flex items-center justify-between text-[10px] pt-1 border-t border-slate-200/60">
                        {/* Date Status Badge */}
                        <div className="flex items-center gap-1.5">
                          <span className={`w-1.5 h-1.5 rounded-full ${dueInfo.dotColor}`} />
                          <span className={`px-1.5 py-0.5 rounded text-[10px] ${dueInfo.badgeClass}`}>
                            Due: {dueInfo.label}
                          </span>
                        </div>

                        {/* WhatsApp CTA */}
                        {phone ? (
                          <a
                            href={waUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-emerald-700 font-bold hover:underline flex items-center gap-1 hover:text-emerald-800"
                          >
                            <MessageSquare className="w-3 h-3" />
                            <span>WhatsApp</span>
                          </a>
                        ) : (
                          <span className="text-slate-400">No Mobile</span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Dots Indicator */}
      {totalSlides > 1 && (
        <div className="flex items-center justify-center gap-1.5 pt-1">
          {slides.map((_, idx) => (
            <button
              key={`dot-${idx}`}
              type="button"
              onClick={() => setCurrentSlide(idx)}
              className={`h-1.5 rounded-full transition-all duration-300 ${
                currentSlide === idx
                  ? "w-6 bg-brand-600"
                  : "w-1.5 bg-slate-300 hover:bg-slate-400"
              }`}
              title={`Go to slide ${idx + 1}`}
            />
          ))}
        </div>
      )}
    </div>
  );
}
