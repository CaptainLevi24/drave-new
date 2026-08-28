import { NextRequest, NextResponse } from "next/server";
import { isAdmin } from "@/lib/auth";
import { getProduct, listOrders, saveOrder, saveProduct } from "@/lib/store";
import type { Order, OrderItemLine } from "@/lib/types";

export async function GET() {
  if (!(await isAdmin())) {
    return NextResponse.json({ error: "Not authorized" }, { status: 401 });
  }
  const orders = await listOrders();
  return NextResponse.json({ orders });
}

export async function POST(request: NextRequest) {
  const body = await request.json();
  const { name, phone, address, email, cart } = body as {
    name: string;
    phone: string;
    address: string;
    email?: string;
    cart: { id: string; size: string; qty: number }[];
  };

  if (!name || !phone || !address || !Array.isArray(cart) || cart.length === 0) {
    return NextResponse.json(
      { error: "Missing required fields" },
      { status: 400 }
    );
  }

  let subtotal = 0;
  const items: OrderItemLine[] = [];
  for (const line of cart) {
    const product = await getProduct(line.id);
    if (!product || product.sold) continue;
    const lineTotal = product.price * line.qty;
    subtotal += lineTotal;
    items.push({
      productId: product.id,
      name: product.name,
      colorway: product.colorway,
      size: line.size,
      qty: line.qty,
      lineTotal,
    });
    // Every piece is 1-of-1 hand-painted — once ordered, it's gone for
    // everyone else, immediately, not just in this browser.
    await saveProduct({ ...product, sold: true });
  }

  if (items.length === 0) {
    return NextResponse.json({ error: "Cart items not found" }, { status: 400 });
  }

  const order: Order = {
    orderId: "DRAEV-" + Math.floor(1000 + Math.random() * 9000),
    name,
    phone,
    address,
    email: email || undefined,
    payMethod: "cod",
    items,
    subtotal,
    status: "pending",
    createdAt: new Date().toISOString(),
  };

  await saveOrder(order);
  return NextResponse.json({ order });
}
