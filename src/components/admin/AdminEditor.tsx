"use client";

import {useMemo, useState} from "react";
import type {EditableField} from "@/content/overrides";
import type {TeamContent} from "@/content/team";
import {TeamEditor} from "./TeamEditor";

type Locale = "es" | "en";
type Image = {path: string; label: string; url: string};
type Tab = Locale | "team" | "images";

const TABS: {key: Tab; label: string}[] = [
  {key: "es", label: "Textos ES"},
  {key: "en", label: "Textos EN"},
  {key: "team", label: "Equipo"},
  {key: "images", label: "Imágenes"}
];

const SECTION_LABELS: Record<string, string> = {
  home: "Inicio",
  howWeWork: "Cómo trabajamos",
  whyLatinAmerica: "Por qué Latinoamérica",
  about: "Nosotros",
  startAConversation: "Contacto",
  cookiePolicy: "Política de cookies",
  privacyNotice: "Aviso de privacidad"
};

/** "home.hero.paragraphs.0" → "hero › paragraphs › 1" */
function prettyPath(path: string) {
  return path
    .split(".")
    .slice(1)
    .map((part) => (/^\d+$/.test(part) ? String(Number(part) + 1) : part))
    .join(" › ");
}

export function AdminEditor({
  fields,
  overrides,
  images,
  storage,
  team
}: {
  fields: Record<Locale, EditableField[]>;
  overrides: Record<Locale, Record<string, string>>;
  images: Image[];
  storage: "github" | "local" | "unavailable";
  team: TeamContent;
}) {
  const [tab, setTab] = useState<Tab>("es");
  const [values, setValues] = useState(overrides);
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [imageVersion, setImageVersion] = useState<Record<string, number>>({});

  const locale: Locale = tab === "en" ? "en" : "es";
  const grouped = useMemo(() => {
    const q = query.trim().toLowerCase();
    const groups: Record<string, EditableField[]> = {};
    for (const field of fields[locale]) {
      const current = values[locale][field.path] ?? field.value;
      if (q && !current.toLowerCase().includes(q) && !field.path.toLowerCase().includes(q)) continue;
      (groups[field.path.split(".")[0] ?? ""] ??= []).push(field);
    }
    return groups;
  }, [fields, locale, query, values]);

  function update(path: string, value: string, base: string) {
    setDirty(true);
    setValues((prev) => {
      const next = {...prev[locale]};
      if (value === base) delete next[path];
      else next[path] = value;
      return {...prev, [locale]: next};
    });
  }

  async function save() {
    setBusy(true);
    setStatus("Guardando…");
    const res = await fetch("/api/admin/texts/", {
      method: "POST",
      headers: {"Content-Type": "application/json"},
      body: JSON.stringify(values)
    });
    setBusy(false);
    if (res.ok) {
      setDirty(false);
      setStatus(
        storage === "github"
          ? "Guardado. El sitio se actualiza en unos minutos."
          : "Guardado en local. Recarga el sitio para verlo."
      );
    } else if (res.status === 401) {
      window.location.reload();
    } else {
      setStatus("No se pudo guardar. Intenta de nuevo.");
    }
  }

  async function uploadImage(image: Image, file: File) {
    setStatus(`Subiendo «${image.label}»…`);
    const form = new FormData();
    form.set("path", image.path);
    form.set("file", file);
    const res = await fetch("/api/admin/image/", {method: "POST", body: form});
    const messages: Record<number, string> = {
      413: "La imagen pesa más de 4 MB.",
      415: "La imagen debe ser JPG."
    };
    if (res.ok) {
      setImageVersion((prev) => ({...prev, [image.path]: Date.now()}));
      setStatus(
        storage === "github"
          ? `Imagen «${image.label}» reemplazada. El sitio se actualiza en unos minutos.`
          : `Imagen «${image.label}» reemplazada.`
      );
    } else {
      setStatus(messages[res.status] ?? "No se pudo subir la imagen.");
    }
  }

  async function logout() {
    await fetch("/api/admin/logout/", {method: "POST"});
    window.location.reload();
  }

  return (
    <div className="admin-shell">
      <header className="admin-bar">
        <strong>Alva · Administración</strong>
        <nav aria-label="Secciones">
          {TABS.map(({key, label}) => (
            <button aria-pressed={tab === key} key={key} onClick={() => setTab(key)} type="button">
              {label}
            </button>
          ))}
        </nav>
        <div className="admin-bar-actions">
          {(tab === "es" || tab === "en") && (
            <button className="admin-primary" disabled={busy || !dirty} onClick={save} type="button">
              Guardar cambios
            </button>
          )}
          <button onClick={logout} type="button">Salir</button>
        </div>
      </header>

      {storage === "unavailable" && (
        <p className="admin-error admin-banner">
          El guardado no está configurado en el servidor (faltan GITHUB_TOKEN y GITHUB_REPO).
        </p>
      )}
      {status && <p className="admin-status" role="status">{status}</p>}

      {tab === "images" ? (
        <section className="admin-images">
          <p className="admin-hint">Sube una foto JPG (máx. 4 MB) para reemplazar la actual. Se recomienda horizontal y de al menos 1600 px de ancho.</p>
          <div className="admin-grid">
            {images.map((image) => (
              <figure className="admin-card" key={image.path}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img alt="" src={`${image.url}?v=${imageVersion[image.path] ?? 0}`} />
                <figcaption>{image.label}</figcaption>
                <label className="admin-upload">
                  Reemplazar
                  <input
                    accept="image/jpeg"
                    onChange={(event) => {
                      const file = event.target.files?.[0];
                      if (file) void uploadImage(image, file);
                      event.target.value = "";
                    }}
                    type="file"
                  />
                </label>
              </figure>
            ))}
          </div>
        </section>
      ) : tab === "team" ? (
        <TeamEditor initial={team} storage={storage} />
      ) : (
        <section className="admin-texts">
          <input
            aria-label="Buscar texto"
            className="admin-search"
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Buscar un texto…"
            value={query}
          />
          {Object.entries(grouped).map(([section, list]) => (
            <details className="admin-card" key={section} open={Boolean(query)}>
              <summary>
                {SECTION_LABELS[section] ?? section} <span>({list.length})</span>
              </summary>
              {list.map((field) => {
                const current = values[locale][field.path] ?? field.value;
                const changed = field.path in values[locale];
                return (
                  <label className="admin-field" key={field.path}>
                    <span>
                      {prettyPath(field.path)}
                      {changed && (
                        <button
                          className="admin-link"
                          onClick={(event) => {
                            event.preventDefault();
                            update(field.path, field.value, field.value);
                          }}
                          type="button"
                        >
                          restaurar original
                        </button>
                      )}
                    </span>
                    <textarea
                      onChange={(event) => update(field.path, event.target.value, field.value)}
                      rows={Math.min(8, Math.max(1, Math.ceil(current.length / 90)))}
                      value={current}
                    />
                  </label>
                );
              })}
            </details>
          ))}
        </section>
      )}
    </div>
  );
}
