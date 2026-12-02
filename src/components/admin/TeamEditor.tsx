"use client";

import {useState, type FormEvent} from "react";
import type {TeamContact, TeamContent, TeamMember} from "@/content/team";

type Locale = "es" | "en";
type Storage = "github" | "local" | "unavailable";

/** Bio is edited as plain text (blank line = new paragraph) and saved as an array. */
type Draft = Omit<TeamMember, "bio"> & {bio: Record<Locale, string>};

const MAX_IMAGE_BYTES = 4 * 1024 * 1024;

const IMAGE_ERRORS: Record<string, string> = {
  TOO_LARGE: "La imagen pesa más de 4 MB.",
  NOT_JPEG: "La imagen debe ser JPG.",
  SAVE_FAILED: "No se pudo guardar la imagen en el repositorio.",
  NOT_CONFIGURED: "El guardado no está configurado en el servidor.",
  INVALID_INPUT: "La ruta de la imagen no es válida."
};

const SAVE_ERRORS: Record<string, string> = {
  NOT_CONFIGURED: "El guardado no está configurado en el servidor (faltan GITHUB_TOKEN y GITHUB_REPO).",
  SAVE_FAILED: "No se pudo guardar el equipo. Intenta de nuevo.",
  INVALID_INPUT: "El contenido del equipo no es válido. Revisa los campos.",
  TOO_LARGE: "El contenido del equipo supera los 4 MB."
};

function toDraft(member: TeamMember): Draft {
  return {
    ...member,
    bio: {es: member.bio.es.join("\n\n"), en: member.bio.en.join("\n\n")}
  };
}

/** Blank lines separate paragraphs; single line breaks collapse to spaces. */
function toParagraphs(text: string): string[] {
  return text
    .split(/\n\s*\n/)
    .map((paragraph) => paragraph.replace(/\s*\n\s*/g, " ").trim())
    .filter(Boolean);
}

function withValue(
  values: Record<Locale, string>,
  locale: Locale,
  value: string
): Record<Locale, string> {
  return locale === "es" ? {...values, es: value} : {...values, en: value};
}

/** Slug for a new id: lowercase ASCII, hyphens, 2 to 40 characters. */
function slugify(value: string): string {
  const base = value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40)
    .replace(/-+$/g, "");
  return base.length >= 2 ? base : "member";
}

function uniqueId(value: string, used: Set<string>): string {
  const base = slugify(value);
  if (!used.has(base)) return base;
  let suffix = 2;
  while (true) {
    const tail = `-${suffix}`;
    const candidate = `${base.slice(0, 40 - tail.length).replace(/-+$/g, "")}${tail}`;
    if (!used.has(candidate)) return candidate;
    suffix += 1;
  }
}

export function TeamEditor({
  initial,
  storage
}: {
  initial: TeamContent;
  storage: Storage;
}) {
  const [members, setMembers] = useState<Draft[]>(() => initial.members.map(toDraft));
  const [contact, setContact] = useState<TeamContact>(() => ({
    email: initial.contact.email,
    phone: initial.contact.phone,
    address: {...initial.contact.address}
  }));
  const [newName, setNewName] = useState("");
  const [busy, setBusy] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [status, setStatus] = useState("");
  const [statusError, setStatusError] = useState(false);
  const [uploading, setUploading] = useState<Record<string, boolean>>({});
  const [photoErrors, setPhotoErrors] = useState<Record<string, string>>({});
  const [photoVersions, setPhotoVersions] = useState<Record<string, number>>({});

  function markDirty() {
    setDirty(true);
    setStatus("");
    setStatusError(false);
  }

  function updateMember(id: string, update: (member: Draft) => Draft) {
    setMembers((prev) =>
      prev.map((member) => (member.id === id ? update(member) : member))
    );
    markDirty();
  }

  function addMember(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const name = newName.trim();
    if (!name || members.length >= 20) return;
    const id = uniqueId(name, new Set(members.map((member) => member.id)));
    setMembers((prev) => [
      ...prev,
      {
        id,
        name: {es: "", en: name},
        visible: true,
        photo: null,
        role: {es: "", en: ""},
        location: {es: "", en: ""},
        email: "",
        phone: "",
        summary: {es: "", en: ""},
        bio: {es: "", en: ""}
      }
    ]);
    setNewName("");
    markDirty();
    setStatus(`Integrante «${name}» añadido. Guarda para publicarlo.`);
  }

  function move(index: number, direction: -1 | 1) {
    setMembers((prev) => {
      const target = index + direction;
      const current = prev[index];
      const other = prev[target];
      if (!current || !other) return prev;
      const next = [...prev];
      next[index] = other;
      next[target] = current;
      return next;
    });
    markDirty();
  }

  function remove(member: Draft) {
    const label = member.name.es || member.name.en || member.id;
    if (!window.confirm(`¿Eliminar a «${label}»? Esta acción no se puede deshacer.`)) {
      return;
    }
    setMembers((prev) => prev.filter((item) => item.id !== member.id));
    markDirty();
  }

  function updateName(id: string, locale: Locale, value: string) {
    updateMember(id, (member) => ({
      ...member,
      name: withValue(member.name, locale, value)
    }));
  }

  function updateSummary(id: string, locale: Locale, value: string) {
    updateMember(id, (member) => ({
      ...member,
      summary: withValue(member.summary, locale, value)
    }));
  }

  function updateBio(id: string, locale: Locale, value: string) {
    updateMember(id, (member) => ({
      ...member,
      bio: withValue(member.bio, locale, value)
    }));
  }

  function updateRole(id: string, locale: Locale, value: string) {
    updateMember(id, (member) => ({
      ...member,
      role: withValue(member.role, locale, value)
    }));
  }

  function updateLocation(id: string, locale: Locale, value: string) {
    updateMember(id, (member) => ({
      ...member,
      location: withValue(member.location, locale, value)
    }));
  }

  function updateMemberContact(
    id: string,
    field: "email" | "phone",
    value: string
  ) {
    updateMember(id, (member) => ({...member, [field]: value}));
  }

  function removePhoto(id: string) {
    updateMember(id, (member) => ({...member, photo: null}));
    setPhotoVersions((prev) => {
      const next = {...prev};
      delete next[id];
      return next;
    });
  }

  function updateContact(field: "email" | "phone", value: string) {
    setContact((prev) => ({...prev, [field]: value}));
    markDirty();
  }

  function updateAddress(locale: Locale, value: string) {
    setContact((prev) => ({
      ...prev,
      address: withValue(prev.address, locale, value)
    }));
    markDirty();
  }

  async function uploadPhoto(member: Draft, file: File) {
    const jpeg = file.type === "image/jpeg" || /\.jpe?g$/i.test(file.name);
    if (!jpeg) {
      setPhotoErrors((prev) => ({...prev, [member.id]: "Selecciona un archivo JPG."}));
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      setPhotoErrors((prev) => ({...prev, [member.id]: "La imagen pesa más de 4 MB."}));
      return;
    }

    setPhotoErrors((prev) => ({...prev, [member.id]: ""}));
    setUploading((prev) => ({...prev, [member.id]: true}));
    const form = new FormData();
    form.set("path", `public/images/team/${member.id}.jpg`);
    form.set("file", file);

    try {
      const res = await fetch("/api/admin/image", {method: "POST", body: form});
      if (res.ok) {
        updateMember(member.id, (current) => ({
          ...current,
          photo: `/images/team/${member.id}.jpg`
        }));
        setPhotoVersions((prev) => ({...prev, [member.id]: Date.now()}));
        return;
      }
      if (res.status === 401) {
        window.location.reload();
        return;
      }
      const data = (await res.json().catch(() => null)) as {code?: string} | null;
      const code = data?.code;
      setPhotoErrors((prev) => ({
        ...prev,
        [member.id]:
          (code ? IMAGE_ERRORS[code] : undefined) ??
          `No se pudo subir la imagen (${code ?? `HTTP ${res.status}`}).`
      }));
    } catch {
      setPhotoErrors((prev) => ({
        ...prev,
        [member.id]: "No se pudo conectar con el servidor."
      }));
    } finally {
      setUploading((prev) => ({...prev, [member.id]: false}));
    }
  }

  /** Same limits the server parser enforces, checked early with a clearer message. */
  function validate(): string | null {
    if (members.length > 20) return "El equipo admite hasta 20 integrantes.";
    for (const member of members) {
      const label = member.name.es || member.name.en || member.id;
      if (!member.name.es.trim() || !member.name.en.trim()) {
        return `Completa el nombre en español e inglés de «${label}».`;
      }
      if (member.summary.es.length > 2000 || member.summary.en.length > 2000) {
        return `El resumen de «${label}» supera los 2000 caracteres.`;
      }
      if (member.role.es.trim().length > 120 || member.role.en.trim().length > 120) {
        return `El puesto de «${label}» supera los 120 caracteres.`;
      }
      if (
        member.location.es.trim().length > 200 ||
        member.location.en.trim().length > 200
      ) {
        return `La ubicación de «${label}» supera los 200 caracteres.`;
      }
      const memberEmail = member.email.trim();
      if (memberEmail.length > 254) {
        return `El correo de «${label}» supera los 254 caracteres.`;
      }
      if (memberEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(memberEmail)) {
        return `El correo de «${label}» no es válido.`;
      }
      const memberPhone = member.phone.trim();
      if (memberPhone.length > 40) {
        return `El teléfono de «${label}» supera los 40 caracteres.`;
      }
      if (memberPhone && !/^[+0-9()\-.\s]{3,40}$/.test(memberPhone)) {
        return `El teléfono de «${label}» no es válido.`;
      }
      for (const locale of ["es", "en"] as const) {
        const paragraphs = toParagraphs(member.bio[locale]);
        if (paragraphs.length > 12) {
          return `La biografía de «${label}» supera los 12 párrafos.`;
        }
        if (paragraphs.some((paragraph) => paragraph.length > 5000)) {
          return `Un párrafo de la biografía de «${label}» supera los 5000 caracteres.`;
        }
      }
    }
    const email = contact.email.trim();
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return "El email del pie de página no es válido.";
    }
    const phone = contact.phone.trim();
    if (phone && !/^[+0-9()\-.\s]{3,40}$/.test(phone)) {
      return "El teléfono del pie de página no es válido.";
    }
    return null;
  }

  async function save() {
    if (busy) return;
    const problem = validate();
    if (problem) {
      setStatusError(true);
      setStatus(problem);
      return;
    }
    setBusy(true);
    setStatus("Guardando…");
    setStatusError(false);

    const payload = {
      members: members.map((member) => ({
        ...member,
        name: {es: member.name.es.trim(), en: member.name.en.trim()},
        role: {es: member.role.es.trim(), en: member.role.en.trim()},
        location: {
          es: member.location.es.trim(),
          en: member.location.en.trim()
        },
        email: member.email.trim(),
        phone: member.phone.trim(),
        summary: {es: member.summary.es.trim(), en: member.summary.en.trim()},
        bio: {es: toParagraphs(member.bio.es), en: toParagraphs(member.bio.en)}
      })),
      contact: {
        email: contact.email.trim(),
        phone: contact.phone.trim(),
        address: {
          es: contact.address.es.trim(),
          en: contact.address.en.trim()
        }
      }
    };

    try {
      const res = await fetch("/api/admin/team", {
        method: "POST",
        headers: {"Content-Type": "application/json"},
        body: JSON.stringify(payload)
      });
      if (res.ok) {
        setDirty(false);
        setStatus(
          storage === "github"
            ? "Equipo guardado. Los cambios se publican tras el redeploy."
            : "Equipo guardado en local. Recarga el sitio para verlo."
        );
        return;
      }
      if (res.status === 401) {
        window.location.reload();
        return;
      }
      const data = (await res.json().catch(() => null)) as {code?: string} | null;
      const code = data?.code;
      setStatusError(true);
      setStatus(
        (code ? SAVE_ERRORS[code] : undefined) ??
          `No se pudo guardar el equipo (${code ?? `HTTP ${res.status}`}).`
      );
    } catch {
      setStatusError(true);
      setStatus("No se pudo conectar con el servidor.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="admin-team">
      <p className="admin-hint">
        La visibilidad y el orden se aplican al guardar. Las fotos se suben al instante.
      </p>

      <form className="admin-team-add" onSubmit={addMember}>
        <label className="admin-field">
          Nombre EN del nuevo integrante
          <input
            onChange={(event) => setNewName(event.target.value)}
            placeholder="Por ejemplo, Ana Pérez"
            required
            value={newName}
          />
        </label>
        <button className="admin-primary" disabled={members.length >= 20} type="submit">
          Añadir integrante
        </button>
      </form>

      <div className="admin-team-list">
        {members.map((member, index) => {
          const label = member.name.es || member.name.en || member.id;
          const photoError = photoErrors[member.id];
          const version = photoVersions[member.id];
          const isUploading = Boolean(uploading[member.id]);

          return (
            <article className="admin-card admin-team-member" key={member.id}>
              <header className="admin-team-head">
                <div>
                  <strong>{label}</strong>{" "}
                  <span className="admin-team-id">id: {member.id}</span>
                </div>
                <div className="admin-team-actions">
                  <label className="admin-check">
                    <input
                      checked={member.visible}
                      onChange={(event) =>
                        updateMember(member.id, (current) => ({
                          ...current,
                          visible: event.target.checked
                        }))
                      }
                      type="checkbox"
                    />
                    Visible
                  </label>
                  <button
                    aria-label={`Subir a ${label}`}
                    disabled={index === 0}
                    onClick={() => move(index, -1)}
                    type="button"
                  >
                    ↑ Subir
                  </button>
                  <button
                    aria-label={`Bajar a ${label}`}
                    disabled={index === members.length - 1}
                    onClick={() => move(index, 1)}
                    type="button"
                  >
                    ↓ Bajar
                  </button>
                  <button
                    className="admin-team-danger"
                    onClick={() => remove(member)}
                    type="button"
                  >
                    Eliminar
                  </button>
                </div>
              </header>

              <div className="admin-team-pair">
                <label className="admin-field">
                  Nombre ES
                  <input
                    maxLength={120}
                    onChange={(event) => updateName(member.id, "es", event.target.value)}
                    value={member.name.es}
                  />
                </label>
                <label className="admin-field">
                  Nombre EN
                  <input
                    maxLength={120}
                    onChange={(event) => updateName(member.id, "en", event.target.value)}
                    value={member.name.en}
                  />
                </label>
              </div>

              <div className="admin-team-pair">
                <label className="admin-field">
                  Puesto ES
                  <input
                    maxLength={120}
                    onChange={(event) => updateRole(member.id, "es", event.target.value)}
                    value={member.role.es}
                  />
                </label>
                <label className="admin-field">
                  Puesto EN
                  <input
                    maxLength={120}
                    onChange={(event) => updateRole(member.id, "en", event.target.value)}
                    value={member.role.en}
                  />
                </label>
              </div>

              <div className="admin-team-pair">
                <label className="admin-field">
                  Ubicación ES
                  <input
                    maxLength={200}
                    onChange={(event) =>
                      updateLocation(member.id, "es", event.target.value)
                    }
                    value={member.location.es}
                  />
                </label>
                <label className="admin-field">
                  Ubicación EN
                  <input
                    maxLength={200}
                    onChange={(event) =>
                      updateLocation(member.id, "en", event.target.value)
                    }
                    value={member.location.en}
                  />
                </label>
              </div>

              <div className="admin-team-pair">
                <label className="admin-field">
                  Correo
                  <input
                    maxLength={254}
                    onChange={(event) =>
                      updateMemberContact(member.id, "email", event.target.value)
                    }
                    type="email"
                    value={member.email}
                  />
                </label>
                <label className="admin-field">
                  Teléfono
                  <input
                    maxLength={40}
                    onChange={(event) =>
                      updateMemberContact(member.id, "phone", event.target.value)
                    }
                    type="tel"
                    value={member.phone}
                  />
                </label>
              </div>
              <p className="admin-team-note">
                Puesto, ubicación, correo y teléfono son opcionales: lo que quede
                vacío no se muestra en la tarjeta.
              </p>

              <div className="admin-team-pair">
                <label className="admin-field">
                  Resumen ES (Inicio)
                  <textarea
                    maxLength={2000}
                    onChange={(event) => updateSummary(member.id, "es", event.target.value)}
                    rows={3}
                    value={member.summary.es}
                  />
                </label>
                <label className="admin-field">
                  Resumen EN (Home)
                  <textarea
                    maxLength={2000}
                    onChange={(event) => updateSummary(member.id, "en", event.target.value)}
                    rows={3}
                    value={member.summary.en}
                  />
                </label>
              </div>

              <div className="admin-team-pair">
                <label className="admin-field">
                  Biografía ES (Nosotros)
                  <textarea
                    onChange={(event) => updateBio(member.id, "es", event.target.value)}
                    rows={7}
                    value={member.bio.es}
                  />
                  <span className="admin-team-note">
                    Separa los párrafos con una línea en blanco.
                  </span>
                </label>
                <label className="admin-field">
                  Biografía EN (About)
                  <textarea
                    onChange={(event) => updateBio(member.id, "en", event.target.value)}
                    rows={7}
                    value={member.bio.en}
                  />
                  <span className="admin-team-note">
                    Separate paragraphs with a blank line.
                  </span>
                </label>
              </div>

              <div className="admin-team-photo">
                {member.photo ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    alt=""
                    src={version ? `${member.photo}?v=${version}` : member.photo}
                  />
                ) : (
                  <span className="admin-team-photo-empty">Sin foto</span>
                )}
                <div className="admin-team-photo-actions">
                  <label className="admin-upload">
                    {isUploading ? "Subiendo…" : member.photo ? "Reemplazar foto" : "Subir foto"}
                    <input
                      accept="image/jpeg,.jpg,.jpeg"
                      disabled={isUploading}
                      onChange={(event) => {
                        const file = event.target.files?.[0];
                        if (file) void uploadPhoto(member, file);
                        event.target.value = "";
                      }}
                      type="file"
                    />
                  </label>
                  {member.photo ? (
                    <button onClick={() => removePhoto(member.id)} type="button">
                      Quitar foto
                    </button>
                  ) : null}
                  <span className="admin-team-note">
                    JPG, máximo 4 MB. La imagen se sube al instante.
                  </span>
                </div>
              </div>
              {photoError ? <p className="admin-error">{photoError}</p> : null}
            </article>
          );
        })}
      </div>

      <div className="admin-card admin-team-contact">
        <h2>Contacto del pie de página</h2>
        <div className="admin-team-pair">
          <label className="admin-field">
            Email
            <input
              maxLength={254}
              onChange={(event) => updateContact("email", event.target.value)}
              type="email"
              value={contact.email}
            />
          </label>
          <label className="admin-field">
            Teléfono
            <input
              maxLength={40}
              onChange={(event) => updateContact("phone", event.target.value)}
              type="tel"
              value={contact.phone}
            />
          </label>
        </div>
        <div className="admin-team-pair">
          <label className="admin-field">
            Dirección ES
            <textarea
              maxLength={300}
              onChange={(event) => updateAddress("es", event.target.value)}
              rows={2}
              value={contact.address.es}
            />
          </label>
          <label className="admin-field">
            Dirección EN
            <textarea
              maxLength={300}
              onChange={(event) => updateAddress("en", event.target.value)}
              rows={2}
              value={contact.address.en}
            />
          </label>
        </div>
      </div>

      <div className="admin-team-save">
        <button
          className="admin-primary"
          disabled={busy || !dirty}
          onClick={save}
          type="button"
        >
          {busy ? "Guardando…" : "Guardar equipo"}
        </button>
        <span className="admin-team-note">
          {storage === "local"
            ? "Los cambios se guardan en local. Recarga el sitio para verlo."
            : "Los cambios se publican tras el redeploy."}
        </span>
      </div>
      {status ? (
        <p
          className={statusError ? "admin-error admin-status-error" : "admin-status"}
          role="status"
        >
          {status}
        </p>
      ) : null}
    </section>
  );
}
