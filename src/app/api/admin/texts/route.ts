import {NextResponse} from "next/server";
import {baseContent} from "@/content";
import {listEditableFields} from "@/content/overrides";
import {isAuthenticated} from "@/lib/admin/auth";
import {writeRepoFile} from "@/lib/admin/storage";

const OVERRIDES_PATH = "src/content/overrides.json";

/** Saves the full overrides map. Only real paths whose value differs from the base copy are kept. */
export async function POST(request: Request) {
  if (!(await isAuthenticated())) return NextResponse.json({ok: false}, {status: 401});

  const body = (await request.json().catch(() => null)) as Record<string, Record<string, string>> | null;
  if (!body) return NextResponse.json({ok: false, code: "INVALID_INPUT"}, {status: 400});

  const clean: Record<string, Record<string, string>> = {};
  for (const locale of ["en", "es"] as const) {
    clean[locale] = {};
    const incoming = body[locale] ?? {};
    for (const field of listEditableFields(baseContent[locale])) {
      const value = incoming[field.path];
      if (typeof value === "string" && value.length <= 5000 && value !== field.value) {
        clean[locale][field.path] = value;
      }
    }
  }

  try {
    await writeRepoFile(
      OVERRIDES_PATH,
      Buffer.from(`${JSON.stringify(clean, null, 2)}\n`),
      "Admin: actualiza textos del sitio"
    );
  } catch (error) {
    const code = error instanceof Error && error.message === "STORAGE_NOT_CONFIGURED" ? "NOT_CONFIGURED" : "SAVE_FAILED";
    return NextResponse.json({ok: false, code}, {status: 502});
  }
  return NextResponse.json({ok: true});
}
