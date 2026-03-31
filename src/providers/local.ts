import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { registerProvider } from "./base.js";
import { copyDirectory, isDirectory } from "../utils/fs.js";
import { sha256File, sha256Text } from "../utils/hash.js";
import type { Provider } from "../types/index.js";

export const localProvider: Provider = {
  type: "local",
  async fetch(source, dest) {
    const sourcePath = resolveLocalPath(source.url);

    await assertLocalDirectory(sourcePath);
    await copyDirectory(sourcePath, dest);
  },
  async resolve(source) {
    const sourcePath = resolveLocalPath(source.url);

    await assertLocalDirectory(sourcePath);

    return {
      ref: source.ref,
      resolved: await hashDirectory(sourcePath),
    };
  },
};

registerProvider(localProvider);

async function assertLocalDirectory(sourcePath: string): Promise<void> {
  if (!(await isDirectory(sourcePath))) {
    throw new Error(`Local provider source must be an existing directory: ${sourcePath}`);
  }
}

function resolveLocalPath(value: string): string {
  if (value.startsWith("file://")) {
    return fileURLToPath(value);
  }

  return path.resolve(value);
}

async function hashDirectory(directoryPath: string): Promise<string> {
  const manifest = await buildDirectoryManifest(directoryPath, directoryPath);
  return sha256Text(manifest.join("\n"));
}

async function buildDirectoryManifest(
  rootPath: string,
  currentPath: string,
): Promise<string[]> {
  const dirents = await fs.readdir(currentPath, { withFileTypes: true });
  const manifest: string[] = [];

  for (const dirent of dirents.sort((left, right) => left.name.localeCompare(right.name))) {
    const absolutePath = path.join(currentPath, dirent.name);
    const relativePath = path.relative(rootPath, absolutePath);

    if (dirent.isDirectory()) {
      manifest.push(`dir:${relativePath}`);
      manifest.push(...(await buildDirectoryManifest(rootPath, absolutePath)));
      continue;
    }

    if (dirent.isFile()) {
      manifest.push(`file:${relativePath}:${await sha256File(absolutePath)}`);
    }
  }

  return manifest;
}
