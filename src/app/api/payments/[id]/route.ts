import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser, hasPermission } from "@/lib/auth";
import { db } from "@/lib/db";
import { logActivity } from "@/lib/logger";

async function syncLinkedOrderAndInvoice(
  orderId: number | null,
  invoiceId: number | null,
  amountDelta: number
) {
  if (amountDelta === 0) return;

  if (orderId) {
    const order = (await db
      .prepare(`SELECT grand_total, advance_paid FROM orders WHERE id = ?`)
      .get(orderId)) as any;
    if (order) {
      const newPaid = Math.max(0, Number((order.advance_paid + amountDelta).toFixed(2)));
      const newBalance = Math.max(0, Number((order.grand_total - newPaid).toFixed(2)));
      await db
        .prepare(
          `UPDATE orders SET advance_paid = ?, remaining_balance = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?`
        )
        .run(newPaid, newBalance, orderId);
    }
  }

  if (invoiceId) {
    const inv = (await db
      .prepare(`SELECT grand_total, paid_amount FROM invoices WHERE id = ?`)
      .get(invoiceId)) as any;
    if (inv) {
      const newPaid = Math.max(0, Number((inv.paid_amount + amountDelta).toFixed(2)));
      const newBalance = Math.max(0, Number((inv.grand_total - newPaid).toFixed(2)));
      const newStatus = newBalance <= 0 ? "Paid" : newPaid > 0 ? "Partial" : "Unpaid";
      await db
        .prepare(`UPDATE invoices SET paid_amount = ?, remaining_balance = ?, status = ? WHERE id = ?`)
        .run(newPaid, newBalance, newStatus, invoiceId);
    }
  }
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user || !hasPermission(user, "billing.record_payment")) {
      return NextResponse.json(
        { error: "Access denied: Missing payment permission" },
        { status: 403 }
      );
    }

    const { id } = await params;
    const existing = (await db
      .prepare(`SELECT * FROM payments WHERE id = ?`)
      .get(id)) as any;

    if (!existing) {
      return NextResponse.json({ error: "Payment not found" }, { status: 404 });
    }

    const body = await req.json();
    const { amount, payment_date, payment_method, reference_number, notes } = body;

    const newAmount = amount !== undefined ? parseFloat(amount) : existing.amount;
    if (!newAmount || isNaN(newAmount) || newAmount <= 0) {
      return NextResponse.json({ error: "Valid payment amount is required" }, { status: 400 });
    }

    const newDate = payment_date || existing.payment_date;
    const newMethod = payment_method || existing.payment_method;
    const newRef = reference_number !== undefined ? reference_number || null : existing.reference_number;
    const newNotes = notes !== undefined ? notes || null : existing.notes;

    const amountDelta = Number((newAmount - existing.amount).toFixed(2));

    await db
      .prepare(
        `UPDATE payments
         SET amount = ?, payment_date = ?, payment_method = ?, reference_number = ?, notes = ?
         WHERE id = ?`
      )
      .run(newAmount, newDate, newMethod, newRef, newNotes, id);

    await syncLinkedOrderAndInvoice(existing.order_id, existing.invoice_id, amountDelta);

    await logActivity({
      userId: user.id,
      userName: user.name,
      action: "Payment Updated",
      entityType: "payment",
      entityId: existing.payment_code,
      details: `Updated ${existing.payment_code}: ₹${existing.amount} → ₹${newAmount} (${newMethod})`,
    });

    const updated = await db.prepare(`SELECT * FROM payments WHERE id = ?`).get(id);
    return NextResponse.json({ success: true, payment: updated });
  } catch (err: any) {
    console.error("Payment PATCH error:", err);
    return NextResponse.json({ error: "Failed to update payment" }, { status: 500 });
  }
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user || !hasPermission(user, "billing.record_payment")) {
      return NextResponse.json(
        { error: "Access denied: Missing payment permission" },
        { status: 403 }
      );
    }

    const { id } = await params;
    const existing = (await db
      .prepare(`SELECT * FROM payments WHERE id = ?`)
      .get(id)) as any;

    if (!existing) {
      return NextResponse.json({ error: "Payment not found" }, { status: 404 });
    }

    await db.prepare(`DELETE FROM payments WHERE id = ?`).run(id);

    await syncLinkedOrderAndInvoice(existing.order_id, existing.invoice_id, -existing.amount);

    await logActivity({
      userId: user.id,
      userName: user.name,
      action: "Payment Deleted",
      entityType: "payment",
      entityId: existing.payment_code,
      details: `Deleted ${existing.payment_code} of ₹${existing.amount} (${existing.payment_method})`,
    });

    return NextResponse.json({ success: true });
  } catch (err: any) {
    console.error("Payment DELETE error:", err);
    return NextResponse.json({ error: "Failed to delete payment" }, { status: 500 });
  }
}
