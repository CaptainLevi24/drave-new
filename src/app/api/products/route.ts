import { NextRequest, NextResponse } from "next/server";
import { isAdmin } from "@/lib/auth";
import { listProducts, saveProduct } from "@/lib/store";
import type { Product } from "@/lib/types";

export async function GET() {
  const products = await listProducts();
  return NextResponse.json({ products });
}

export async function POST(request: NextRequest) {
  if (!(await isAdmin())) {
    return NextResponse.json({ error: "Not authorized" }, { status: 401 });
  }

  const body = await request.json();
  const { name, colorway, img, imgBack, price, oldPrice, badge, desc } = body;

  if (!name || !colorway || !img || !price) {
    return NextResponse.json(
      { error: "Missing required fields" },
      { status: 400 }
    );
  }

  const id = `draev-${Date.now().toString(36)}`;
  const product: Product = {
    id,
    name,
    colorway,
    img,
    imgBack: imgBack || undefined,
    price: Number(price),
    oldPrice: Number(oldPrice) || Number(price),
    badge: badge || "New",
    sold: false,
    desc: desc || "",
  };

  await saveProduct(product);
  return NextResponse.json({ product });
}
