import { NextResponse } from "next/server";
import {
  clearSessionCookie,
  getSessionUser,
  hashPassword,
  setSessionCookie,
} from "@/lib/auth";
import {
  deleteUser,
  updateUserPassword,
  updateUserProfile,
} from "@/lib/db";
import { saveUploadedImage } from "@/lib/upload";

export async function PATCH(req: Request) {
  const session = await getSessionUser();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const contentType = req.headers.get("content-type") || "";
  if (contentType.includes("multipart/form-data")) {
    const formData = await req.formData();
    const fullName = String(formData.get("full_name") || "").trim();
    const email = String(formData.get("email") || "").trim();
    const phone = formData.get("phone")
      ? String(formData.get("phone")).trim()
      : undefined;
    const address = formData.get("address")
      ? String(formData.get("address")).trim()
      : undefined;
    const file = formData.get("profile_pic");

    if (!fullName || !email) {
      return NextResponse.json(
        { error: "Nama dan email wajib diisi." },
        { status: 400 }
      );
    }

    let profilePicture: string | undefined;
    if (file instanceof File && file.size > 0) {
      const saved = await saveUploadedImage(
        file,
        "uploads",
        `user_${session.userId}`
      );
      if (!saved.ok) {
        return NextResponse.json({ error: saved.error }, { status: 400 });
      }
      profilePicture = saved.url;
    }

    await updateUserProfile(session.userId, {
      full_name: fullName,
      email,
      phone,
      address,
      profile_picture: profilePicture,
    });

    await setSessionCookie({
      ...session,
      fullName,
      email,
    });

    return NextResponse.json({ ok: true, message: "Profile updated successfully!" });
  }

  const body = await req.json();
  if (body.action === "change_password") {
    const newPass = String(body.new_password || "");
    if (newPass.length < 4) {
      return NextResponse.json(
        { error: "Password minimal 4 karakter." },
        { status: 400 }
      );
    }
    const hashed = await hashPassword(newPass);
    await updateUserPassword(session.userId, hashed);
    return NextResponse.json({ ok: true, message: "Password changed successfully!" });
  }

  return NextResponse.json({ error: "Invalid request" }, { status: 400 });
}

export async function DELETE() {
  const session = await getSessionUser();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  await deleteUser(session.userId);
  await clearSessionCookie();
  return NextResponse.json({ ok: true });
}
