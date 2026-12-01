/**
 * Text overrides edited from /admin. Keys are dot paths into SiteContent
 * ("home.hero.title", "home.hero.paragraphs.0"); values replace the base
 * string. Unknown paths and non-string targets are ignored, so a stale
 * override can never break a page.
 */

/** Keys that hold identifiers or routes, never visible copy. */
const NON_EDITABLE_KEYS = new Set(["href", "id", "sourceIds", "number"]);

export type EditableField = {path: string; value: string};

export function listEditableFields(content: unknown, prefix = ""): EditableField[] {
  if (typeof content === "string") return prefix ? [{path: prefix, value: content}] : [];
  if (!content || typeof content !== "object") return [];
  const out: EditableField[] = [];
  for (const [key, value] of Object.entries(content)) {
    if (NON_EDITABLE_KEYS.has(key)) continue;
    out.push(...listEditableFields(value, prefix ? `${prefix}.${key}` : key));
  }
  return out;
}

export function applyOverrides<T>(base: T, overrides: Record<string, string>): T {
  const result = structuredClone(base) as unknown;
  for (const [path, value] of Object.entries(overrides)) {
    if (typeof value !== "string") continue;
    const keys = path.split(".");
    let node = result as Record<string, unknown> | undefined;
    for (const key of keys.slice(0, -1)) {
      const next = node?.[key];
      node = next && typeof next === "object" ? (next as Record<string, unknown>) : undefined;
    }
    const last = keys[keys.length - 1] ?? "";
    if (node && typeof node[last] === "string" && !NON_EDITABLE_KEYS.has(last)) node[last] = value;
  }
  return result as T;
}
