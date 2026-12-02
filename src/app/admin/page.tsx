import {baseContent} from "@/content";
import {listEditableFields} from "@/content/overrides";
import {parseTeamContent, teamContent, type TeamContent} from "@/content/team";
import {isAdminConfigured, isAuthenticated} from "@/lib/admin/auth";
import {EDITABLE_IMAGES} from "@/lib/admin/images";
import {readRepoFile, storageMode} from "@/lib/admin/storage";
import {AdminEditor} from "@/components/admin/AdminEditor";
import {LoginForm} from "@/components/admin/LoginForm";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  if (!isAdminConfigured()) {
    return (
      <main className="admin-center">
        <p>El panel no está configurado. Define ADMIN_USER, ADMIN_PASSWORD y ADMIN_SESSION_SECRET en el servidor.</p>
      </main>
    );
  }
  if (!(await isAuthenticated())) return <LoginForm />;

  // Read the latest saved overrides (GitHub in production) so edits show up
  // here right away, even before the redeploy finishes.
  let overrides: Record<string, Record<string, string>> = {en: {}, es: {}};
  try {
    overrides = JSON.parse(await readRepoFile("src/content/overrides.json"));
  } catch {
    // Fall back to empty overrides: the editor still shows the base copy.
  }

  let team: TeamContent = teamContent;
  try {
    team = parseTeamContent(JSON.parse(await readRepoFile("src/content/team.json")));
  } catch {
    // Fall back to the copy bundled at build time.
  }

  return (
    <AdminEditor
      fields={{en: listEditableFields(baseContent.en), es: listEditableFields(baseContent.es)}}
      images={EDITABLE_IMAGES.map((image) => ({...image, url: image.path.replace(/^public/, "")}))}
      overrides={{en: overrides.en ?? {}, es: overrides.es ?? {}}}
      storage={storageMode()}
      team={team}
    />
  );
}
