import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";

import { afterEach, beforeEach, describe, expect, it } from "vitest";

import {
  readLockFile,
  removeLockEntry,
  upsertLockEntry,
  writeLockFile,
} from "../../../src/core/lock.js";
import type { LockEntry } from "../../../src/types/index.js";

let tempDir: string;

beforeEach(async () => {
  tempDir = await fs.mkdtemp(path.join(os.tmpdir(), "skillset-lock-"));
});

afterEach(async () => {
  await fs.rm(tempDir, { recursive: true, force: true });
});

describe("lock file helpers", () => {
  it("writes and reads an empty lock file", async () => {
    const filePath = path.join(tempDir, "lock.toml");

    await writeLockFile(filePath, []);

    await expect(readLockFile(filePath)).resolves.toEqual([]);
  });

  it("writes and reads multiple lock entries", async () => {
    const filePath = path.join(tempDir, "lock.toml");
    const entries: LockEntry[] = [
      {
        name: "frontend-react",
        source: "github:user/skill-react",
        ref: "main",
        resolved: "abc123",
        integrity: "sha256-1",
      },
      {
        name: "css-patterns",
        source: "github:user/skill-css",
        ref: "v1.0.0",
        resolved: "def456",
      },
    ];

    await writeLockFile(filePath, entries);

    await expect(readLockFile(filePath)).resolves.toEqual(entries);
  });

  it("returns an empty list when the file is missing", async () => {
    await expect(readLockFile(path.join(tempDir, "missing.toml"))).resolves.toEqual(
      [],
    );
  });

  it("replaces entries with the same name on upsert", () => {
    const entries: LockEntry[] = [
      {
        name: "frontend-react",
        source: "github:user/skill-react",
        ref: "main",
        resolved: "abc123",
      },
    ];

    expect(
      upsertLockEntry(entries, {
        name: "frontend-react",
        source: "github:user/skill-react",
        ref: "main",
        resolved: "xyz789",
      }),
    ).toEqual([
      {
        name: "frontend-react",
        source: "github:user/skill-react",
        ref: "main",
        resolved: "xyz789",
      },
    ]);
  });

  it("removes entries by name", () => {
    const entries: LockEntry[] = [
      {
        name: "frontend-react",
        source: "github:user/skill-react",
        ref: "main",
        resolved: "abc123",
      },
      {
        name: "css-patterns",
        source: "github:user/skill-css",
        ref: "v1.0.0",
        resolved: "def456",
      },
    ];

    expect(removeLockEntry(entries, "frontend-react")).toEqual([
      {
        name: "css-patterns",
        source: "github:user/skill-css",
        ref: "v1.0.0",
        resolved: "def456",
      },
    ]);
  });
});
