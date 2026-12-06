import { mkdir, unlink, writeFile } from "fs/promises";
import path from "path";
import { NextResponse } from "next/server";
import { cekFoto, cekProfil } from "../../../../lib/kepsek";
import { dbError, getPool } from "../../../../lib/server/db";
import { bacaKepsek, wajibKepsek } from "../../../../lib/server/kepsek";

export const runtime = "nodejs";

const DIR = path.join(process.cwd(), "uploads", "kepsek");

export async function POST(req: Request) {
  const no = await wajibKepsek();
  if (no) return no;

  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return NextResponse.json({ error: "Data tidak valid." }, { status: 400 });
  }
  const v = {
    nama: String(form.get("nama") ?? "").trim(),
    nip: String(form.get("nip") ?? "").trim(),
    jabatan: String(form.get("jabatan") ?? "").trim(),
    email: String(form.get("email") ?? "").trim().toLowerCase(),
  };
  const err = cekProfil(v);
  if (err) return NextResponse.json({ error: err }, { status: 400 });

  const raw = form.get("foto");
  const foto = raw instanceof File && raw.size > 0 ? raw : null;
  if (foto) {
    const e = cekFoto(foto.name, foto.size);
    if (e) return NextResponse.json({ error: e }, { status: 400 });
  }

  let baru: string | null = null;
  try {
    const pool = await getPool();
    const lama = await bacaKepsek();
    let namaFile: string | null = lama.foto_file;
    if (foto) {
      await mkdir(DIR, { recursive: true });
      const ext = foto.name.split(".").pop()!.toLowerCase();
      namaFile = `kepsek-${Date.now()}.${ext}`;
      baru = path.join(DIR, namaFile);
      await writeFile(baru, Buffer.from(await foto.arrayBuffer()));
    }
    await pool.execute(
      "UPDATE pengaturan_kepsek SET nama = ?, nip = ?, jabatan = ?, email = ?, foto_file = ? WHERE id = 1",
      [v.nama, v.nip, v.jabatan, v.email, namaFile]
    );
    if (foto && lama.foto_file) await unlink(path.join(DIR, path.basename(String(lama.foto_file)))).catch(() => {});
    return NextResponse.json({ ok: true, nama: v.nama, email: v.email, foto: !!namaFile });
  } catch (e) {
    if (baru) await unlink(baru).catch(() => {});
    return dbError(e);
  }
}
