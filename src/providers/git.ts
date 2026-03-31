import { execFile } from "node:child_process";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";

import { registerProvider } from "./base.js";
import { copyDirectory, removePath } from "../utils/fs.js";
import type { Provider } from "../types/index.js";

const execFileAsync = promisify(execFile);

export const gitProvider: Provider = {
  type: "git",
  async fetch(source, dest) {
    const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), "skillset-git-clone-"));
    const checkoutDir = path.join(tempDir, "repo");

    try {
      await runGit(["clone", source.url, checkoutDir]);
      await runGit(["-C", checkoutDir, "checkout", source.ref]);
      await removePath(path.join(checkoutDir, ".git"));
      await copyDirectory(checkoutDir, dest);
    } finally {
      await fs.rm(tempDir, { recursive: true, force: true });
    }
  },
  async resolve(source) {
    const { stdout } = await runGit(["ls-remote", source.url, source.ref]);
    const line = stdout
      .split("\n")
      .map((entry) => entry.trim())
      .find(Boolean);

    if (line) {
      const [resolved] = line.split(/\s+/);

      return {
        ref: source.ref,
        resolved,
      };
    }

    const localPath = tryResolveLocalGitPath(source.url);

    if (!localPath) {
      throw new Error(`Could not resolve git ref "${source.ref}" for ${source.url}`);
    }

    const fallback = await runGit(["-C", localPath, "rev-parse", source.ref]);

    return {
      ref: source.ref,
      resolved: fallback.stdout.trim(),
    };
  },
};

registerProvider(gitProvider);

async function runGit(args: string[]): Promise<{ stdout: string; stderr: string }> {
  return execFileAsync("git", args);
}

function tryResolveLocalGitPath(value: string): string | undefined {
  if (value.startsWith("file://")) {
    return fileURLToPath(value);
  }

  if (value.startsWith("./") || value.startsWith("../") || path.isAbsolute(value)) {
    return path.resolve(value);
  }

  return undefined;
}
