import type { RowDataPacket } from "mysql2";
import { NextResponse } from "next/server";
import { getPool } from "./db";
import { getStaffRole } from "./session";

// Hanya akun Kepala Sekolah yang boleh mengubah pengaturannya.
export async function wajibKepsek() {
  if ((await getStaffRole()) !== "kepsek") {
    return NextResponse.json({ error: "Sesi Kepala Sekolah habis. Silahkan masuk lagi." }, { status: 401 });
  }
  return null;
}

export async function bacaKepsek() {
  const pool = await getPool();
  const [rows] = await pool.query<RowDataPacket[]>("SELECT * FROM pengaturan_kepsek WHERE id = 1");
  return rows[0];
}

export const ymd = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
