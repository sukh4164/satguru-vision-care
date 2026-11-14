"use client";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import {
  Calendar,
  ChevronLeft,
  ChevronRight,
  MessageSquare,
  CheckCircle2,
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

export function FollowupsSlider({
  followups,
  totalCount,
  itemsPerSlide = 3,
}: FollowupsSliderProps) {
  const [currentSlide, setCurrentSlide] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const touchStartX = useRef<number | null>(null);

  // Chunk items into slides of itemsPerSlide (default 3)
  const slides: FollowupItem[][] = [];
  for (let i = 0; i < followups.length; i += itemsPerSlide) {
    slides.push(followups.slice(i, i + itemsPerSlide));
  }

  const totalSlides = slides.length;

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
      className="bg-white rounded-2xl border border-slate-200 shadow-xs p-5 sm:p-6 space-y-4"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
    >
      {/* Header with Title, Slider Controls & All Link */}
      <div className="flex items-center justify-between pb-3 border-b border-slate-100 gap-2">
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

      {/* Slider Viewport */}
      {followups.length === 0 ? (
        <div className="py-8 text-center text-slate-400 space-y-1">
          <CheckCircle2 className="w-8 h-8 text-emerald-400 mx-auto" />
          <p className="text-xs font-semibold text-slate-600">No pending follow-ups</p>
          <p className="text-[11px] text-slate-400">All scheduled customer recalls are completed!</p>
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
                  const waMsg = `Hello ${f.customer_name},\nThis is a friendly reminder from *SATGURU VISION CARE* regarding: *${f.type}*.\n\n${f.notes || "We look forward to welcoming you to the store."}\n\nFor any queries, contact us at +91 98708 33033.`;
                  const waUrl = formatWhatsAppUrl(phone, waMsg);

                  return (
                    <div
                      key={f.id}
                      className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 hover:bg-slate-100/70 hover:border-slate-300 transition space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-navy-950 truncate">
                          {f.customer_name}
                        </span>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-brand-100 text-brand-800 shrink-0">
                          {f.type}
                        </span>
                      </div>

                      <p className="text-[11px] text-slate-500 line-clamp-1">
                        {f.notes || "Recall scheduled"}
                      </p>

                      <div className="flex items-center justify-between text-[10px] text-slate-400 pt-1 border-t border-slate-200/50">
                        <span>Due: {formatDate(f.scheduled_date)}</span>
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
