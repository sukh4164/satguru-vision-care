"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Receipt, ArrowLeft, AlertCircle, CreditCard, Pencil, Trash2 } from "lucide-react";
import { PrintableInvoice } from "@/components/PrintableInvoice";
import { EditPaymentModal, EditablePayment } from "@/components/EditPaymentModal";
import { formatCurrency, formatDate } from "@/lib/utils";

export default function InvoiceDetailPage() {
  const params = useParams();
  const invoiceId = params.id as string;

  const [data, setData] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editingPayment, setEditingPayment] = useState<EditablePayment | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  const fetchInvoice = () => {
    if (!invoiceId) return;
    setLoading(true);
    fetch(`/api/invoices/${invoiceId}`)
      .then((res) => res.json())
      .then((resData) => {
        if (resData.error) throw new Error(resData.error);
        setData(resData);
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchInvoice();
  }, [invoiceId]);

  const handleDeletePayment = async (p: any) => {
    if (
      !window.confirm(
        `Delete payment ${p.payment_code} (${formatCurrency(p.amount)})? Invoice balance will be updated.`
      )
    ) {
      return;
    }
    setDeletingId(p.id);
    try {
      const res = await fetch(`/api/payments/${p.id}`, { method: "DELETE" });
      const resData = await res.json();
      if (!res.ok) {
        alert(resData.error || "Failed to delete payment");
        return;
      }
      fetchInvoice();
    } catch (err) {
      console.error(err);
      alert("Failed to delete payment");
    } finally {
      setDeletingId(null);
    }
  };

  if (loading) {
    return (
      <div className="py-24 text-center text-slate-400">
        <span className="inline-block w-8 h-8 border-2 border-brand-500 border-t-transparent rounded-full animate-spin mb-2" />
        <p className="text-sm">Loading Tax Invoice...</p>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="bg-white rounded-3xl p-8 border border-rose-200 text-center max-w-lg mx-auto space-y-4 my-12">
        <AlertCircle className="w-12 h-12 text-rose-500 mx-auto" />
        <h2 className="text-lg font-bold text-navy-950">Invoice Not Found</h2>
        <Link href="/dashboard/billing" className="inline-block px-4 py-2 bg-navy-900 text-white rounded-xl text-xs font-bold">
          Back to Billing
        </Link>
      </div>
    );
  }

  const { invoice, payments, storeSettings } = data;

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3 print:hidden">
        <Link
          href="/dashboard/billing"
          className="p-2 rounded-xl border border-slate-200 hover:bg-slate-100 text-slate-500 transition"
        >
          <ArrowLeft className="w-4 h-4" />
        </Link>
        <div>
          <h1 className="text-xl font-black text-navy-950 font-sans flex items-center gap-2">
            <Receipt className="w-5 h-5 text-brand-600" />
            Tax Invoice: {invoice.invoice_code}
          </h1>
          <p className="text-xs text-slate-500">
            Customer: <Link href={`/dashboard/customers/${invoice.customer_id}`} className="font-bold text-navy-950 hover:underline">{invoice.customer_name}</Link>
          </p>
        </div>
      </div>

      <PrintableInvoice
        invoice={invoice}
        payments={payments}
        storeSettings={storeSettings}
      />

      <div className="print:hidden bg-white rounded-3xl border border-slate-200 p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-black text-navy-950 flex items-center gap-2">
            <CreditCard className="w-4 h-4 text-emerald-600" />
            Payment History & Corrections
          </h2>
          <span className="text-xs text-slate-500 font-medium">
            {payments?.length || 0} payment(s) recorded
          </span>
        </div>

        {!payments || payments.length === 0 ? (
          <p className="text-xs text-slate-400 py-4 text-center">
            No payments recorded for this invoice yet.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-100 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  <th className="py-2.5 px-3">Payment ID</th>
                  <th className="py-2.5 px-3">Date</th>
                  <th className="py-2.5 px-3">Method</th>
                  <th className="py-2.5 px-3">Ref / Txn ID</th>
                  <th className="py-2.5 px-3 text-right">Amount</th>
                  <th className="py-2.5 px-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {payments.map((p: any) => (
                  <tr key={p.id} className="hover:bg-slate-50/80">
                    <td className="py-2.5 px-3 font-mono font-bold text-emerald-800">
                      {p.payment_code}
                    </td>
                    <td className="py-2.5 px-3 text-slate-600">{formatDate(p.payment_date)}</td>
                    <td className="py-2.5 px-3">
                      <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 font-bold text-[10px]">
                        {p.payment_method}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 font-mono text-slate-500">
                      {p.reference_number || "—"}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono font-bold text-emerald-700">
                      {formatCurrency(p.amount)}
                    </td>
                    <td className="py-2.5 px-3 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() =>
                            setEditingPayment({ ...p, customer_name: invoice.customer_name })
                          }
                          title="Edit payment"
                          className="p-1.5 rounded-lg text-slate-500 hover:text-brand-600 hover:bg-brand-50 transition"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeletePayment(p)}
                          disabled={deletingId === p.id}
                          title="Delete payment"
                          className="p-1.5 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50 transition disabled:opacity-40"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {editingPayment && (
        <EditPaymentModal
          payment={editingPayment}
          onClose={() => setEditingPayment(null)}
          onSuccess={fetchInvoice}
        />
      )}
    </div>
  );
}

