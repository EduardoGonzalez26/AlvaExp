import {readFile, writeFile} from "node:fs/promises";
import path from "node:path";

/**
 * Where admin edits are saved.
 *
 * Production: each save is a commit to the GitHub repo (GITHUB_TOKEN with
 * contents:write, GITHUB_REPO "owner/name", GITHUB_BRANCH default "main").
 * The host redeploys on push, so changes go live in a couple of minutes and
 * every edit stays in git history (easy to review or revert).
 *
 * Local development without GITHUB_TOKEN: files are written to disk.
 */
export function storageMode(): "github" | "local" | "unavailable" {
  if (process.env.GITHUB_TOKEN && process.env.GITHUB_REPO) return "github";
  return process.env.NODE_ENV === "production" ? "unavailable" : "local";
}

async function github(pathname: string, init?: RequestInit) {
  return fetch(`https://api.github.com/repos/${process.env.GITHUB_REPO}/contents/${pathname}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${process.env.GITHUB_TOKEN}`,
      Accept: "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28",
      ...init?.headers
    },
    cache: "no-store"
  });
}

const branch = () => process.env.GITHUB_BRANCH || "main";

export async function readRepoFile(repoPath: string): Promise<string> {
  if (storageMode() !== "github") {
    return readFile(path.join(process.cwd(), repoPath), "utf8");
  }
  const res = await github(`${repoPath}?ref=${branch()}`);
  if (!res.ok) throw new Error(`GitHub read failed (${res.status})`);
  const data = (await res.json()) as {content: string};
  return Buffer.from(data.content, "base64").toString("utf8");
}

export async function writeRepoFile(repoPath: string, content: Buffer, message: string) {
  const mode = storageMode();
  if (mode === "unavailable") throw new Error("STORAGE_NOT_CONFIGURED");
  if (mode === "local") {
    await writeFile(path.join(process.cwd(), repoPath), content);
    return;
  }
  const current = await github(`${repoPath}?ref=${branch()}`);
  const sha = current.ok ? ((await current.json()) as {sha: string}).sha : undefined;
  const res = await github(repoPath, {
    method: "PUT",
    body: JSON.stringify({message, content: content.toString("base64"), sha, branch: branch()})
  });
  if (!res.ok) throw new Error(`GitHub write failed (${res.status})`);
}
