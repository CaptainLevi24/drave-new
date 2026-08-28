import { NextRequest, NextResponse } from "next/server";
import { checkPassword, createAdminSession } from "@/lib/auth";

export async function POST(request: NextRequest) {
  const { password } = await request.json();

  if (!process.env.ADMIN_PASSWORD) {
    return NextResponse.json(
      {
        error:
          "No ADMIN_PASSWORD is set on this deployment yet. Set it in Netlify: Site settings → Environment variables.",
      },
      { status: 500 }
    );
  }

  if (!checkPassword(password)) {
    return NextResponse.json({ error: "Wrong password" }, { status: 401 });
  }

  await createAdminSession();
  return NextResponse.json({ ok: true });
}
