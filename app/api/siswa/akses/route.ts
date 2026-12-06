import { NextResponse } from "next/server";
import { aksesSiswa } from "../../../lib/server/akses";
import { dbError, getPool } from "../../../lib/server/db";
import { getSiswaId } from "../../../lib/server/session";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Menu mana yang terbuka untuk siswa (dipakai sidebar & halaman dashboard).
export async function GET() {
  const akunId = await getSiswaId();
  if (!akunId) return NextResponse.json({ error: "Sesi habis. Silahkan masuk lagi." }, { status: 401 });
  try {
    return NextResponse.json(await aksesSiswa(await getPool(), akunId));
  } catch (e) {
    return dbError(e);
  }
}
