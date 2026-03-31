import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";

import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { sha256File, sha256Text } from "../../../src/utils/hash.js";

let tempDir: string;

beforeEach(async () => {
  tempDir = await fs.mkdtemp(path.join(os.tmpdir(), "skillset-hash-"));
});

afterEach(async () => {
  await fs.rm(tempDir, { recursive: true, force: true });
});

describe("hash utilities", () => {
  it("hashes plain text", () => {
    expect(sha256Text("hello world")).toBe(
      "b94d27b9934d3e08a52e52d7da7dabfac484efe37a5380ee9088f7ace2efcde9",
    );
  });

  it("hashes file contents", async () => {
    const filePath = path.join(tempDir, "value.txt");
    await fs.writeFile(filePath, "hello world");

    await expect(sha256File(filePath)).resolves.toBe(
      "b94d27b9934d3e08a52e52d7da7dabfac484efe37a5380ee9088f7ace2efcde9",
    );
  });

  it("returns lowercase hex output", async () => {
    const filePath = path.join(tempDir, "value.txt");
    await fs.writeFile(filePath, "another");

    await expect(sha256File(filePath)).resolves.toMatch(/^[0-9a-f]{64}$/);
  });
});
