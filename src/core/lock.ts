import fs from "node:fs/promises";

import { parse, stringify } from "smol-toml";

import { ensureParentDir, pathExists } from "../utils/fs.js";
import type { LockEntry } from "../types/index.js";

export async function readLockFile(filePath: string): Promise<LockEntry[]> {
  if (!(await pathExists(filePath))) {
    return [];
  }

  const document = parse(await fs.readFile(filePath, "utf8")) as Record<
    string,
    unknown
  >;

  if (!Array.isArray(document.locks)) {
    return [];
  }

  return document.locks.map((entry) => {
    const lock = asRecord(entry);

    return {
      name: String(lock?.name ?? ""),
      source: String(lock?.source ?? ""),
      ref: String(lock?.ref ?? ""),
      resolved: String(lock?.resolved ?? ""),
      ...(typeof lock?.integrity === "string"
        ? { integrity: lock.integrity }
        : {}),
    };
  });
}

export async function writeLockFile(
  filePath: string,
  entries: LockEntry[],
): Promise<void> {
  await ensureParentDir(filePath);
  await fs.writeFile(
    filePath,
    stringify({
      locks: entries.map(copyLockEntry),
    }),
    "utf8",
  );
}

export function upsertLockEntry(
  entries: LockEntry[],
  entry: LockEntry,
): LockEntry[] {
  const index = entries.findIndex((current) => current.name === entry.name);

  if (index === -1) {
    return [...entries, copyLockEntry(entry)];
  }

  const nextEntries = [...entries];
  nextEntries[index] = copyLockEntry(entry);
  return nextEntries;
}

export function removeLockEntry(
  entries: LockEntry[],
  name: string,
): LockEntry[] {
  return entries.filter((entry) => entry.name !== name);
}

function copyLockEntry(entry: LockEntry): LockEntry {
  return {
    name: entry.name,
    source: entry.source,
    ref: entry.ref,
    resolved: entry.resolved,
    ...(entry.integrity ? { integrity: entry.integrity } : {}),
  };
}

function asRecord(value: unknown): Record<string, unknown> | undefined {
  if (value === null || typeof value !== "object" || Array.isArray(value)) {
    return undefined;
  }

  return value as Record<string, unknown>;
}
