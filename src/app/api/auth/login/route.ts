import { NextResponse } from "next/server";
import { setSessionCookie, verifyPassword } from "@/lib/auth";
import { findUserByEmail } from "@/lib/db";
import type { UserRole } from "@/lib/types";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const email = String(body.email || "").trim().toLowerCase();
    const password = String(body.password || "");
    const role = (body.role === "admin" ? "admin" : "user") as UserRole;

    if (!email || !password) {
      return NextResponse.json(
        { error: "Email dan password wajib diisi." },
        { status: 400 }
      );
    }

    const user = await findUserByEmail(email);
    if (!user) {
      return NextResponse.json(
        { error: "Email belum terdaftar. Silakan buat akun terlebih dahulu." },
        { status: 401 }
      );
    }

    if (user.role !== role) {
      const roleLabel =
        user.role === "admin" ? "Store Administrator" : "Customer / User";
      return NextResponse.json(
        {
          error: `Akun ini terdaftar sebagai ${roleLabel}. Ubah pilihan "Login As" lalu coba lagi.`,
        },
        { status: 401 }
      );
    }

    const valid = await verifyPassword(password, user.password);
    if (!valid) {
      return NextResponse.json(
        { error: "Password salah. Silakan cek lagi." },
        { status: 401 }
      );
    }

    await setSessionCookie({
      userId: user.id,
      fullName: user.full_name,
      email: user.email,
      role: user.role,
    });

    return NextResponse.json({
      ok: true,
      redirectTo: user.role === "admin" ? "/admin" : "/dashboard",
    });
  } catch {
    return NextResponse.json(
      { error: "Gagal memproses login." },
      { status: 500 }
    );
  }
}
