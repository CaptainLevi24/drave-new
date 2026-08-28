import { NextRequest, NextResponse } from "next/server";
import { isAdmin } from "@/lib/auth";
import { sendOrderStatusEmail } from "@/lib/email";
import { getOrder, saveOrder } from "@/lib/store";
import type { OrderStatus } from "@/lib/types";

const VALID_STATUSES: OrderStatus[] = [
  "pending",
  "confirmed",
  "shipped",
  "delivered",
  "cancelled",
];

export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  if (!(await isAdmin())) {
    return NextResponse.json({ error: "Not authorized" }, { status: 401 });
  }

  const order = await getOrder(params.id);
  if (!order) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const { status } = await request.json();
  if (!VALID_STATUSES.includes(status)) {
    return NextResponse.json({ error: "Invalid status" }, { status: 400 });
  }

  const updated = { ...order, status: status as OrderStatus };
  await saveOrder(updated);

  // Silently does nothing until RESEND_API_KEY is configured — see
  // src/lib/email.ts.
  await sendOrderStatusEmail(updated);

  return NextResponse.json({ order: updated });
}
