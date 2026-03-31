import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";

import * as tar from "tar";

import { registerProvider } from "./base.js";
import { ensureDir } from "../utils/fs.js";
import { sha256File } from "../utils/hash.js";
import type { Provider } from "../types/index.js";

export const httpProvider: Provider = {
  type: "http",
  async fetch(source, dest) {
    assertSupportedArchive(source.url);

    const { archivePath, tempDir } = await downloadArchive(source.url);

    try {
      await ensureDir(dest);
      await tar.x({
        cwd: dest,
        file: archivePath,
      });
    } finally {
      await fs.rm(tempDir, { recursive: true, force: true });
    }
  },
  async resolve(source) {
    assertSupportedArchive(source.url);

    const { archivePath, tempDir } = await downloadArchive(source.url);

    try {
      return {
        ref: source.ref,
        resolved: await sha256File(archivePath),
      };
    } finally {
      await fs.rm(tempDir, { recursive: true, force: true });
    }
  },
};

registerProvider(httpProvider);

async function downloadArchive(
  url: string,
): Promise<{ archivePath: string; tempDir: string }> {
  const response = await fetch(url);

  if (!response.ok) {
    throw new Error(`HTTP ${response.status} while downloading ${url}`);
  }

  const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), "skillset-http-provider-"));
  const archivePath = path.join(tempDir, "archive.tgz");
  const body = Buffer.from(await response.arrayBuffer());

  await fs.writeFile(archivePath, body);

  return { archivePath, tempDir };
}

function assertSupportedArchive(url: string): void {
  const pathname = new URL(url).pathname;

  if (!pathname.endsWith(".tgz") && !pathname.endsWith(".tar.gz")) {
    throw new Error(`Unsupported archive format for ${url}`);
  }
}
