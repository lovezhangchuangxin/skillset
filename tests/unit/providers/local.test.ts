import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";

import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { localProvider } from "../../../src/providers/local.js";

let tempDir: string;

beforeEach(async () => {
  tempDir = await fs.mkdtemp(path.join(os.tmpdir(), "skillset-local-provider-"));
});

afterEach(async () => {
  await fs.rm(tempDir, { recursive: true, force: true });
});

describe("localProvider", () => {
  it("resolves a local directory to a stable hash", async () => {
    const sourceDir = path.join(tempDir, "skill");
    await fs.mkdir(path.join(sourceDir, "nested"), { recursive: true });
    await fs.writeFile(path.join(sourceDir, "SKILL.md"), "# demo");
    await fs.writeFile(path.join(sourceDir, "nested", "notes.txt"), "hello");

    const first = await localProvider.resolve({
      type: "local",
      raw: sourceDir,
      url: sourceDir,
      ref: "latest",
    });
    const second = await localProvider.resolve({
      type: "local",
      raw: sourceDir,
      url: sourceDir,
      ref: "latest",
    });

    expect(first.ref).toBe("latest");
    expect(first.resolved).toMatch(/^[0-9a-f]{64}$/);
    expect(second).toEqual(first);
  });

  it("fetches a local directory into the destination", async () => {
    const sourceDir = path.join(tempDir, "skill");
    const destDir = path.join(tempDir, "store");

    await fs.mkdir(path.join(sourceDir, "nested"), { recursive: true });
    await fs.writeFile(path.join(sourceDir, "SKILL.md"), "# demo");
    await fs.writeFile(path.join(sourceDir, "nested", "notes.txt"), "hello");

    await localProvider.fetch(
      {
        type: "local",
        raw: sourceDir,
        url: sourceDir,
        ref: "latest",
      },
      destDir,
    );

    await expect(fs.readFile(path.join(destDir, "SKILL.md"), "utf8")).resolves.toBe(
      "# demo",
    );
    await expect(
      fs.readFile(path.join(destDir, "nested", "notes.txt"), "utf8"),
    ).resolves.toBe("hello");
  });

  it("supports file URLs", async () => {
    const sourceDir = path.join(tempDir, "skill");
    await fs.mkdir(sourceDir);
    await fs.writeFile(path.join(sourceDir, "SKILL.md"), "# demo");

    const result = await localProvider.resolve({
      type: "local",
      raw: `file://${sourceDir}`,
      url: `file://${sourceDir}`,
      ref: "latest",
    });

    expect(result.resolved).toMatch(/^[0-9a-f]{64}$/);
  });
});
