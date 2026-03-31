import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";

import { afterEach, beforeEach, describe, expect, it } from "vitest";

import {
  copyDirectory,
  ensureDir,
  ensureParentDir,
  isDirectory,
  isSymlink,
  pathExists,
  removePath,
} from "../../../src/utils/fs.js";

let tempDir: string;

beforeEach(async () => {
  tempDir = await fs.mkdtemp(path.join(os.tmpdir(), "skillset-fs-"));
});

afterEach(async () => {
  await fs.rm(tempDir, { recursive: true, force: true });
});

describe("fs utilities", () => {
  it("creates directories recursively", async () => {
    const target = path.join(tempDir, "a", "b", "c");

    await ensureDir(target);

    expect(await isDirectory(target)).toBe(true);
  });

  it("creates a parent directory for a file path", async () => {
    const filePath = path.join(tempDir, "nested", "value.txt");

    await ensureParentDir(filePath);

    expect(await isDirectory(path.dirname(filePath))).toBe(true);
  });

  it("detects whether a path exists", async () => {
    const filePath = path.join(tempDir, "file.txt");
    await fs.writeFile(filePath, "hello");

    await expect(pathExists(filePath)).resolves.toBe(true);
    await expect(pathExists(path.join(tempDir, "missing.txt"))).resolves.toBe(
      false,
    );
  });

  it("distinguishes directories from regular files", async () => {
    const filePath = path.join(tempDir, "file.txt");
    await fs.writeFile(filePath, "hello");

    await expect(isDirectory(tempDir)).resolves.toBe(true);
    await expect(isDirectory(filePath)).resolves.toBe(false);
  });

  it("detects symbolic links", async () => {
    const target = path.join(tempDir, "target");
    const link = path.join(tempDir, "link");

    await fs.mkdir(target);
    await fs.symlink(target, link);

    await expect(isSymlink(link)).resolves.toBe(true);
    await expect(isSymlink(target)).resolves.toBe(false);
  });

  it("removes files and directories idempotently", async () => {
    const nestedDir = path.join(tempDir, "nested");
    const filePath = path.join(nestedDir, "file.txt");

    await fs.mkdir(nestedDir);
    await fs.writeFile(filePath, "hello");

    await removePath(nestedDir);
    await removePath(nestedDir);

    await expect(pathExists(nestedDir)).resolves.toBe(false);
  });

  it("copies directories recursively", async () => {
    const source = path.join(tempDir, "source");
    const target = path.join(tempDir, "target");

    await fs.mkdir(path.join(source, "nested"), { recursive: true });
    await fs.writeFile(path.join(source, "root.txt"), "root");
    await fs.writeFile(path.join(source, "nested", "child.txt"), "child");

    await copyDirectory(source, target);

    await expect(fs.readFile(path.join(target, "root.txt"), "utf8")).resolves.toBe(
      "root",
    );
    await expect(
      fs.readFile(path.join(target, "nested", "child.txt"), "utf8"),
    ).resolves.toBe("child");
  });
});
