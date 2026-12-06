import { compare, hash } from "bcryptjs";
import { NextResponse } from "next/server";
import { STAFF_ACCOUNTS } from "../../../../lib/auth";
import { cekPasswordBaru } from "../../../../lib/kepsek";
import { dbError, getPool } from "../../../../lib/server/db";
import { bacaKepsek, wajibKepsek } from "../../../../lib/server/kepsek";

export const runtime = "nodejs";

export async function POST(req: Request) {
  const no = await wajibKepsek();
  if (no) return no;

  let b: Record<string, unknown>;
  try {
    b = await req.json();
  } catch {
    return NextResponse.json({ error: "Data tidak valid." }, { status: 400 });
  }
  const lama = String(b.lama ?? "");
  const baru = String(b.baru ?? "");
  const ulangi = String(b.ulangi ?? "");
  const err = cekPasswordBaru(lama, baru, ulangi);
  if (err) return NextResponse.json({ error: err }, { status: 400 });

  try {
    const k = await bacaKepsek();
    // Belum pernah ganti password -> password awal bawaan sistem
    const benar = k.password_hash
      ? await compare(lama, String(k.password_hash))
      : lama === STAFF_ACCOUNTS.kepsek.password;
    if (!benar) return NextResponse.json({ error: "Password lama salah." }, { status: 400 });

    const pool = await getPool();
    await pool.execute("UPDATE pengaturan_kepsek SET password_hash = ? WHERE id = 1", [await hash(baru, 10)]);
    return NextResponse.json({ ok: true });
  } catch (e) {
    return dbError(e);
  }
}
