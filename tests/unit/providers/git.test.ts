import { execFile } from "node:child_process";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { promisify } from "node:util";

import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { gitProvider } from "../../../src/providers/git.js";

const execFileAsync = promisify(execFile);

let tempDir: string;
let repoDir: string;

beforeEach(async () => {
  tempDir = await fs.mkdtemp(path.join(os.tmpdir(), "skillset-git-provider-"));
  repoDir = path.join(tempDir, "repo");

  await fs.mkdir(repoDir);
  await runGit(["init", "-b", "main"], repoDir);
  await fs.writeFile(path.join(repoDir, "SKILL.md"), "# first");
  await runGit(["add", "."], repoDir);
  await runGit(["commit", "-m", "initial"], repoDir);
  await runGit(["tag", "v1.0.0"], repoDir);
});

afterEach(async () => {
  await fs.rm(tempDir, { recursive: true, force: true });
});

describe("gitProvider", () => {
  it("resolves the default branch ref", async () => {
    const expectedCommit = await gitOutput(["rev-parse", "main"], repoDir);

    await expect(
      gitProvider.resolve({
        type: "git",
        raw: `git+${repoDir}`,
        url: repoDir,
        ref: "main",
      }),
    ).resolves.toEqual({
      ref: "main",
      resolved: expectedCommit,
    });
  });

  it("resolves an explicit ref", async () => {
    const expectedCommit = await gitOutput(["rev-list", "-n", "1", "v1.0.0"], repoDir);

    await expect(
      gitProvider.resolve({
        type: "git",
        raw: `git+${repoDir}#v1.0.0`,
        url: repoDir,
        ref: "v1.0.0",
      }),
    ).resolves.toEqual({
      ref: "v1.0.0",
      resolved: expectedCommit,
    });
  });

  it("fetches repository contents without the nested git directory", async () => {
    const destDir = path.join(tempDir, "store");

    await gitProvider.fetch(
      {
        type: "git",
        raw: `git+${repoDir}`,
        url: repoDir,
        ref: "main",
      },
      destDir,
    );

    await expect(fs.readFile(path.join(destDir, "SKILL.md"), "utf8")).resolves.toBe(
      "# first",
    );
    await expect(fs.stat(path.join(destDir, ".git"))).rejects.toThrow();
  });
});

async function runGit(args: string[], cwd: string): Promise<void> {
  await execFileAsync("git", args, {
    cwd,
    env: {
      ...process.env,
      GIT_AUTHOR_NAME: "skillset",
      GIT_AUTHOR_EMAIL: "skillset@example.com",
      GIT_COMMITTER_NAME: "skillset",
      GIT_COMMITTER_EMAIL: "skillset@example.com",
    },
  });
}

async function gitOutput(args: string[], cwd: string): Promise<string> {
  const { stdout } = await execFileAsync("git", args, {
    cwd,
    env: {
      ...process.env,
      GIT_AUTHOR_NAME: "skillset",
      GIT_AUTHOR_EMAIL: "skillset@example.com",
      GIT_COMMITTER_NAME: "skillset",
      GIT_COMMITTER_EMAIL: "skillset@example.com",
    },
  });

  return stdout.trim();
}
