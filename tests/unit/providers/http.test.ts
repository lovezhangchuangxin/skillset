import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";

import * as tar from "tar";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { httpProvider } from "../../../src/providers/http.js";
import { sha256File } from "../../../src/utils/hash.js";

let tempDir: string;
let archivePath: string;

beforeEach(async () => {
  tempDir = await fs.mkdtemp(path.join(os.tmpdir(), "skillset-http-provider-"));
  const sourceDir = path.join(tempDir, "source");
  archivePath = path.join(tempDir, "skill.tgz");

  await fs.mkdir(path.join(sourceDir, "nested"), { recursive: true });
  await fs.writeFile(path.join(sourceDir, "SKILL.md"), "# demo");
  await fs.writeFile(path.join(sourceDir, "nested", "notes.txt"), "hello");

  await tar.create(
    {
      gzip: true,
      cwd: sourceDir,
      file: archivePath,
    },
    ["."],
  );
});

afterEach(async () => {
  vi.unstubAllGlobals();
  await fs.rm(tempDir, { recursive: true, force: true });
});

describe("httpProvider", () => {
  it("resolves an archive to the archive hash", async () => {
    const expectedHash = await sha256File(archivePath);
    const archiveBuffer = await fs.readFile(archivePath);

    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response(archiveBuffer, { status: 200 })),
    );

    await expect(
      httpProvider.resolve({
        type: "http",
        raw: "https://example.com/skill.tgz",
        url: "https://example.com/skill.tgz",
        ref: "latest",
      }),
    ).resolves.toEqual({
      ref: "latest",
      resolved: expectedHash,
    });
  });

  it("downloads and extracts archive contents", async () => {
    const destDir = path.join(tempDir, "store");
    const archiveBuffer = await fs.readFile(archivePath);

    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response(archiveBuffer, { status: 200 })),
    );

    await httpProvider.fetch(
      {
        type: "http",
        raw: "https://example.com/skill.tgz",
        url: "https://example.com/skill.tgz",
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

  it("rejects non-200 responses", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response("missing", { status: 404 })),
    );

    await expect(
      httpProvider.resolve({
        type: "http",
        raw: "https://example.com/missing.tgz",
        url: "https://example.com/missing.tgz",
        ref: "latest",
      }),
    ).rejects.toThrow(/http 404/i);
  });
});
