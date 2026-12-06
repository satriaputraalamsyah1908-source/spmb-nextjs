import { readFile } from "fs/promises";
import path from "path";
import { NextResponse } from "next/server";
import { bacaKepsek } from "../../../lib/server/kepsek";
import { getStaffRole } from "../../../lib/server/session";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const TIPE: Record<string, string> = { jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", webp: "image/webp" };

export async function GET() {
  if (!(await getStaffRole())) return new NextResponse("Sesi habis.", { status: 401 });
  try {
    const k = await bacaKepsek();
    if (!k?.foto_file) return new NextResponse("Tidak ada foto.", { status: 404 });
    const nama = path.basename(String(k.foto_file));
    const data = await readFile(path.join(process.cwd(), "uploads", "kepsek", nama));
    const ext = nama.split(".").pop()!.toLowerCase();
    return new NextResponse(new Uint8Array(data), {
      headers: { "Content-Type": TIPE[ext] ?? "application/octet-stream", "Cache-Control": "private, no-store" },
    });
  } catch {
    return new NextResponse("Foto tidak ditemukan.", { status: 404 });
  }
}
