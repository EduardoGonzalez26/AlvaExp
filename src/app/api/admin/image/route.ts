import {NextResponse} from "next/server";
import {isAuthenticated} from "@/lib/admin/auth";
import {
  EDITABLE_IMAGES,
  isTeamPhotoPath,
  MAX_IMAGE_BYTES
} from "@/lib/admin/images";
import {writeRepoFile} from "@/lib/admin/storage";

const JPEG_MAGIC = [0xff, 0xd8, 0xff];

/** Replaces one of the allow-listed JPEG images or a team member photo. */
export async function POST(request: Request) {
  if (!(await isAuthenticated())) return NextResponse.json({ok: false}, {status: 401});

  const form = await request.formData().catch(() => null);
  const target = String(form?.get("path") ?? "");
  const file = form?.get("file");
  const image = EDITABLE_IMAGES.find((item) => item.path === target);
  const teamPhoto = isTeamPhotoPath(target);
  if ((!image && !teamPhoto) || !(file instanceof File)) {
    return NextResponse.json({ok: false, code: "INVALID_INPUT"}, {status: 400});
  }
  if (file.size > MAX_IMAGE_BYTES) {
    return NextResponse.json({ok: false, code: "TOO_LARGE"}, {status: 413});
  }
  const bytes = Buffer.from(await file.arrayBuffer());
  if (!JPEG_MAGIC.every((byte, i) => bytes[i] === byte)) {
    return NextResponse.json({ok: false, code: "NOT_JPEG"}, {status: 415});
  }

  // Never trust the uploaded file name: the destination is the validated path.
  const basename = target.slice(target.lastIndexOf("/") + 1);
  const message = image
    ? `Admin: reemplaza imagen (${image.label})`
    : `Admin: reemplaza foto de equipo (${basename})`;

  try {
    await writeRepoFile(target, bytes, message);
  } catch {
    return NextResponse.json({ok: false, code: "SAVE_FAILED"}, {status: 502});
  }
  return NextResponse.json({ok: true});
}
