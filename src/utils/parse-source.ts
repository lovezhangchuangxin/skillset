import path from "node:path";

import type { SkillSource } from "../types/index.js";

const DEFAULT_GIT_REF = "main";
const DEFAULT_NON_GIT_REF = "latest";

export function parseSource(raw: string): SkillSource {
  const trimmed = raw.trim();

  if (!trimmed) {
    throw new Error("Invalid source: source cannot be empty.");
  }

  if (
    trimmed.startsWith("git+https://") ||
    trimmed.startsWith("git+http://")
  ) {
    const [url, ref] = splitRef(trimmed.slice("git+".length));

    return {
      type: "git",
      raw: trimmed,
      url,
      ref: ref ?? DEFAULT_GIT_REF,
    };
  }

  if (trimmed.startsWith("github:")) {
    const [repo, ref] = splitRef(trimmed.slice("github:".length));

    return {
      type: "git",
      raw: trimmed,
      url: `https://github.com/${repo}.git`,
      ref: ref ?? DEFAULT_GIT_REF,
    };
  }

  if (trimmed.startsWith("https://") || trimmed.startsWith("http://")) {
    return {
      type: "http",
      raw: trimmed,
      url: trimmed,
      ref: DEFAULT_NON_GIT_REF,
    };
  }

  if (
    trimmed.startsWith("file://") ||
    trimmed.startsWith("./") ||
    trimmed.startsWith("../") ||
    path.isAbsolute(trimmed)
  ) {
    return {
      type: "local",
      raw: trimmed,
      url: trimmed,
      ref: DEFAULT_NON_GIT_REF,
    };
  }

  throw new Error(`Invalid source: unsupported format "${trimmed}".`);
}

export function deriveSkillName(raw: string): string {
  const trimmed = raw.trim();

  if (!trimmed) {
    throw new Error("Invalid source: source cannot be empty.");
  }

  if (trimmed.startsWith("github:")) {
    return stripKnownSuffixes(lastSegment(splitRef(trimmed.slice("github:".length))[0]));
  }

  if (
    trimmed.startsWith("git+https://") ||
    trimmed.startsWith("git+http://") ||
    trimmed.startsWith("https://") ||
    trimmed.startsWith("http://") ||
    trimmed.startsWith("file://")
  ) {
    const url = new URL(splitRef(trimmed.startsWith("git+") ? trimmed.slice(4) : trimmed)[0]);

    return stripKnownSuffixes(lastSegment(url.pathname));
  }

  if (trimmed.startsWith("./") || trimmed.startsWith("../") || path.isAbsolute(trimmed)) {
    return stripKnownSuffixes(lastSegment(trimmed));
  }

  throw new Error(`Invalid source: unsupported format "${trimmed}".`);
}

function splitRef(value: string): [string, string | undefined] {
  const separatorIndex = value.lastIndexOf("#");

  if (separatorIndex === -1) {
    return [value, undefined];
  }

  return [value.slice(0, separatorIndex), value.slice(separatorIndex + 1)];
}

function lastSegment(value: string): string {
  return value.split("/").filter(Boolean).at(-1) ?? value;
}

function stripKnownSuffixes(value: string): string {
  for (const suffix of [".tar.gz", ".tgz", ".git"]) {
    if (value.endsWith(suffix)) {
      return value.slice(0, -suffix.length);
    }
  }

  return value;
}
