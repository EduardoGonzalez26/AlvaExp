import {NextResponse} from "next/server";
import {parseTeamContent, type TeamContent} from "@/content/team";
import {isAuthenticated} from "@/lib/admin/auth";
import {writeRepoFile} from "@/lib/admin/storage";

const TEAM_PATH = "src/content/team.json";

/**
 * Field limits alone still let a client send a very large JSON body, so the
 * raw request is capped before parsing. Keep in sync with MAX_IMAGE_BYTES.
 */
const MAX_TEAM_BODY_BYTES = 4 * 1024 * 1024;

/** Saves the full team and footer contact. The parser normalizes the payload. */
export async function POST(request: Request) {
  if (!(await isAuthenticated())) return NextResponse.json({ok: false}, {status: 401});

  const declaredLength = Number(request.headers.get("content-length") ?? "");
  if (Number.isFinite(declaredLength) && declaredLength > MAX_TEAM_BODY_BYTES) {
    return NextResponse.json({ok: false, code: "TOO_LARGE"}, {status: 413});
  }

  let raw: string;
  try {
    raw = await request.text();
  } catch {
    return NextResponse.json({ok: false, code: "INVALID_INPUT"}, {status: 400});
  }
  // Streamed requests may omit content-length: enforce the cap on what arrived.
  if (Buffer.byteLength(raw, "utf8") > MAX_TEAM_BODY_BYTES) {
    return NextResponse.json({ok: false, code: "TOO_LARGE"}, {status: 413});
  }

  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    return NextResponse.json({ok: false, code: "INVALID_INPUT"}, {status: 400});
  }

  let team: TeamContent;
  try {
    team = parseTeamContent(body);
  } catch {
    return NextResponse.json({ok: false, code: "INVALID_INPUT"}, {status: 400});
  }

  try {
    await writeRepoFile(
      TEAM_PATH,
      Buffer.from(`${JSON.stringify(team, null, 2)}\n`),
      "Admin: actualiza equipo y contacto"
    );
  } catch (error) {
    const code = error instanceof Error && error.message === "STORAGE_NOT_CONFIGURED" ? "NOT_CONFIGURED" : "SAVE_FAILED";
    return NextResponse.json({ok: false, code}, {status: 502});
  }
  return NextResponse.json({ok: true});
}
