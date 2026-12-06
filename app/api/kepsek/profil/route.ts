import { NextResponse } from "next/server";
import { dbError } from "../../../lib/server/db";
import { bacaKepsek, wajibKepsek } from "../../../lib/server/kepsek";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Data singkat untuk header halaman Kepala Sekolah + batas waktu logout otomatis.
export async function GET() {
  const no = await wajibKepsek();
  if (no) return no;
  try {
    const k = await bacaKepsek();
    return NextResponse.json({
      nama: k.nama,
      jabatan: k.jabatan,
      foto: !!k.foto_file,
      v: new Date(k.diubah_pada).getTime(),
      logout_menit: k.logout_menit,
    });
  } catch (e) {
    return dbError(e);
  }
}
