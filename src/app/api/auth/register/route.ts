import { NextResponse } from "next/server";
import { hashPassword } from "@/lib/auth";
import { createUser } from "@/lib/db";
import type { UserRole } from "@/lib/types";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const full_name = String(body.name || "").trim();
    const email = String(body.email || "").trim().toLowerCase();
    const phone = String(body.phone || "").trim();
    const address = String(body.location || "").trim();
    const rawPassword = String(body.password || "");
    const role = (body.role === "admin" ? "admin" : "user") as UserRole;

    if (!full_name || !email || !phone || !address || !rawPassword) {
      return NextResponse.json(
        { error: "Semua field wajib diisi." },
        { status: 400 }
      );
    }

    if (rawPassword.length < 4) {
      return NextResponse.json(
        { error: "Password minimal 4 karakter." },
        { status: 400 }
      );
    }

    const password = await hashPassword(rawPassword);
    const result = await createUser({
      full_name,
      email,
      phone,
      address,
      password,
      role,
    });

    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: 400 });
    }

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json(
      { error: "Gagal mendaftarkan akun." },
      { status: 500 }
    );
  }
}
