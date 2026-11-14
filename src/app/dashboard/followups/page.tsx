"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import {
  CalendarClock,
  Search,
  Filter,
  Plus,
  CheckCircle2,
  Clock,
  MessageSquare,
  Phone,
  AlertTriangle,
  User,
  X,
} from "lucide-react";
import { formatDate, formatWhatsAppUrl } from "@/lib/utils";
import { Pagination, usePagination } from "@/components/Pagination";

export default function FollowupsPage() {
  const [followups, setFollowups] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState("Pending");
  const [typeFilter, setTypeFilter] = useState("");

  const {
    currentPage,
    pageSize,
    setCurrentPage,
    setPageSize,
    paginatedItems: paginatedFollowups,
    totalItems,
  } = usePagination(followups, 10);

  const fetchFollowups = async () => {
    setLoading(true);
    try {
      let url = `/api/followups?status=${encodeURIComponent(statusFilter)}`;
      if (typeFilter) url += `&type=${encodeURIComponent(typeFilter)}`;
      const res = await fetch(url);
      const data = await res.json();
      if (data.followups) {
        setFollowups(data.followups);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFollowups();
  }, [statusFilter, typeFilter]);

  const handleMarkComplete = async (id: number) => {
    try {
      const res = await fetch(`/api/followups/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "Completed" }),
      });
      if (res.ok) fetchFollowups();
    } catch {
      alert("Failed to update status");
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl lg:text-2xl font-black text-navy-950 font-sans flex items-center gap-2">
            <CalendarClock className="w-6 h-6 text-brand-600" />
            Customer Follow-ups & Eye Recalls
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Annual vision tests, spectacle delivery pickups, and balance reminders
          </p>
        </div>

        <Link
          href="/dashboard/followups/new"
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-bold bg-brand-600 text-white hover:bg-brand-500 transition shadow-md"
        >
          <Plus className="w-4 h-4" />
          <span>+ Add Reminder</span>
        </Link>
      </div>

      {/* Filter Tabs */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          {["Pending", "Completed", "All"].map((st) => (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                statusFilter === st
                  ? "bg-navy-950 text-white"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              {st} Reminders
            </button>
          ))}
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5 text-xs text-slate-500">
            <Filter className="w-3.5 h-3.5" />
            <span>Type:</span>
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="bg-slate-50 border border-slate-200 rounded-lg px-2 py-1 text-xs font-medium text-navy-950"
            >
              <option value="">All Types</option>
              <option value="Eye Checkup">Annual Eye Checkup</option>
              <option value="Delivery Ready">Delivery Pickup</option>
              <option value="Pending Payment">Pending Payment</option>
              <option value="Prescription Follow-up">Progressive Adaptation</option>
            </select>
          </div>
          <span className="text-xs font-semibold text-slate-400">
            Total: {followups.length}
          </span>
        </div>
      </div>

      {/* Followups Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {loading ? (
          <div className="col-span-3 py-16 text-center text-slate-400">
            <span className="inline-block w-6 h-6 border-2 border-brand-500 border-t-transparent rounded-full animate-spin mb-2" />
            <p className="text-xs">Loading follow-ups...</p>
          </div>
        ) : followups.length === 0 ? (
          <div className="col-span-3 py-16 text-center text-slate-400 bg-white rounded-3xl border border-slate-200 p-8">
            <CalendarClock className="w-12 h-12 text-slate-300 mx-auto mb-2" />
            <h3 className="font-bold text-navy-950 text-sm">No follow-ups in this view</h3>
            <p className="text-xs text-slate-500 mt-0.5">All scheduled customer recalls are completed!</p>
          </div>
        ) : (
          paginatedFollowups.map((f) => {
            const isCompleted = f.status === "Completed";
            const waMsg = `Hello ${f.customer_name},\nThis is a friendly reminder from *SATGURU VISION CARE* regarding: *${f.type}*.\n\n${f.notes || "We look forward to welcoming you to the store."}\n\nFor any queries, contact us at +91 98708 33033.`;
            const waLink = formatWhatsAppUrl(f.customer_whatsapp || f.customer_mobile, waMsg);

            return (
              <div
                key={f.id}
                className={`bg-white rounded-2xl p-5 border shadow-xs space-y-3 transition ${
                  isCompleted ? "border-slate-200 opacity-75" : "border-slate-200 hover:border-brand-300"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <span
                    className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                      f.type === "Delivery Ready"
                        ? "bg-cyan-100 text-cyan-800"
                        : f.type === "Eye Checkup"
                        ? "bg-purple-100 text-purple-800"
                        : f.type === "Pending Payment"
                        ? "bg-rose-100 text-rose-800"
                        : "bg-blue-100 text-blue-800"
                    }`}
                  >
                    {f.type}
                  </span>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Due: {formatDate(f.scheduled_date)}
                  </span>
                </div>

                <div>
                  <Link
                    href={`/dashboard/customers/${f.customer_id}`}
                    className="font-bold text-sm text-navy-950 hover:text-brand-600 block"
                  >
                    {f.customer_name}
                  </Link>
                  <p className="text-xs text-slate-500 font-mono mt-0.5">{f.customer_mobile}</p>
                </div>

                {f.notes && (
                  <p className="text-xs text-slate-600 line-clamp-2 bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                    {f.notes}
                  </p>
                )}

                <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs">
                  <a
                    href={waLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-50 text-emerald-800 border border-emerald-200 font-bold hover:bg-emerald-100 transition"
                  >
                    <MessageSquare className="w-3.5 h-3.5" />
                    <span>WhatsApp</span>
                  </a>

                  {!isCompleted ? (
                    <button
                      onClick={() => handleMarkComplete(f.id)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-navy-900 text-white font-bold hover:bg-navy-800 transition"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Complete</span>
                    </button>
                  ) : (
                    <span className="text-emerald-700 font-bold flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Done
                    </span>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Pagination */}
      <Pagination
        currentPage={currentPage}
        totalItems={totalItems}
        pageSize={pageSize}
        onPageChange={setCurrentPage}
        onPageSizeChange={setPageSize}
        itemLabel="follow-ups"
        className="rounded-2xl border border-slate-200 shadow-xs"
      />
    </div>
  );
}

