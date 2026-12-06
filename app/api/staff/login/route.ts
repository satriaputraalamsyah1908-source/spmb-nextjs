import { compare } from "bcryptjs";
import { NextResponse } from "next/server";
import { STAFF_ACCOUNTS } from "../../../lib/auth";
import { dbError, getPool } from "../../../lib/server/db";
import { bacaKepsek } from "../../../lib/server/kepsek";
import { setStaffCookie } from "../../../lib/server/session";

export const runtime = "nodejs";

export async function POST(req: Request) {
  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Data tidak valid." }, { status: 400 });
  }

  const role = body.role === "admin" || body.role === "kepsek" ? body.role : null;
  const email = String(body.email ?? "").trim().toLowerCase();
  const password = String(body.password ?? "");
  if (!role) return NextResponse.json({ error: "Role tidak valid." }, { status: 400 });
  if (!email || !password) {
    return NextResponse.json({ error: "Email dan password wajib diisi." }, { status: 400 });
  }

  // Kepala Sekolah: email, password, dan status akun diambil dari database (bisa diubah di menu Pengaturan).
  if (role === "kepsek") {
    try {
      const k = await bacaKepsek();
      const emailOk = email === String(k.email).toLowerCase();
      const passOk = k.password_hash
        ? await compare(password, String(k.password_hash))
        : password === STAFF_ACCOUNTS.kepsek.password;
      if (!emailOk || !passOk) {
        return NextResponse.json({ error: "Email atau password salah." }, { status: 401 });
      }
      if (!k.aktif) {
        return NextResponse.json(
          { error: "Akun Kepala Sekolah sedang dinonaktifkan. Hubungi pengelola sistem untuk mengaktifkannya kembali." },
          { status: 403 }
        );
      }
      const pool = await getPool();
      await pool.execute("UPDATE pengaturan_kepsek SET login_terakhir = NOW() WHERE id = 1");
      await setStaffCookie("kepsek");
      return NextResponse.json({ nama: k.nama, email: k.email });
    } catch (e) {
      return dbError(e);
    }
  }

  const acc = STAFF_ACCOUNTS[role];
  if (email !== acc.email.toLowerCase() || password !== acc.password) {
    return NextResponse.json({ error: "Email atau password salah." }, { status: 401 });
  }

  await setStaffCookie(role);
  return NextResponse.json({ nama: acc.nama, email: acc.email });
}
