import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";

import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { runAddCommand } from "../../../src/cli/commands/add.js";
import { runInitCommand } from "../../../src/cli/commands/init.js";
import { readProjectConfig } from "../../../src/core/config.js";
import { readLockFile } from "../../../src/core/lock.js";

let tempDir: string;

beforeEach(async () => {
  tempDir = await fs.mkdtemp(path.join(os.tmpdir(), "skillset-add-cli-"));
});

afterEach(async () => {
  await fs.rm(tempDir, { recursive: true, force: true });
});

describe("add command", () => {
  it("adds a local skill with the derived name and links only enabled agents", async () => {
    const projectRoot = path.join(tempDir, "project");
    const sourceDir = path.join(tempDir, "local-skill");
    const storeDir = path.join(tempDir, "store");
    const globalConfigPath = path.join(tempDir, "global-config.toml");

    await fs.mkdir(projectRoot, { recursive: true });
    await fs.mkdir(path.join(sourceDir, "nested"), { recursive: true });
    await fs.writeFile(path.join(sourceDir, "SKILL.md"), "# demo");
    await fs.writeFile(path.join(sourceDir, "nested", "notes.txt"), "hello");

    await runInitCommand({
      cwd: projectRoot,
      globalConfigPath,
      globalSetsDir: path.join(tempDir, "sets"),
      promptProjectName: async () => "demo-project",
      promptSetName: async () => undefined,
      promptAgents: async () => ["claude"],
    });

    await runAddCommand({
      cwd: projectRoot,
      source: sourceDir,
      storeDir,
      globalConfigPath,
    });

    await expect(readProjectConfig(path.join(projectRoot, "skillset.toml"))).resolves.toEqual(
      {
        project: { name: "demo-project" },
        skills: [
          {
            name: "local-skill",
            source: sourceDir,
            ref: "latest",
          },
        ],
      },
    );

    const [lock] = await readLockFile(path.join(projectRoot, ".skillset", "lock.toml"));
    expect(lock.name).toBe("local-skill");
    expect(lock.source).toBe(sourceDir);
    expect(lock.ref).toBe("latest");
    expect(lock.resolved).toMatch(/^[0-9a-f]{64}$/);

    await expect(
      fs.readFile(path.join(projectRoot, ".claude/skills/local-skill", "SKILL.md"), "utf8"),
    ).resolves.toBe("# demo");
    await expect(
      fs.lstat(path.join(projectRoot, ".codex/skills/local-skill")),
    ).rejects.toThrow();
  });

  it("supports a custom name and global-only mode", async () => {
    const projectRoot = path.join(tempDir, "project");
    const sourceDir = path.join(tempDir, "local-skill");
    const storeDir = path.join(tempDir, "store");
    const globalConfigPath = path.join(tempDir, "global-config.toml");

    await fs.mkdir(projectRoot, { recursive: true });
    await fs.mkdir(sourceDir, { recursive: true });
    await fs.writeFile(path.join(sourceDir, "SKILL.md"), "# demo");

    await runInitCommand({
      cwd: projectRoot,
      globalConfigPath,
      globalSetsDir: path.join(tempDir, "sets"),
      promptProjectName: async () => "demo-project",
      promptSetName: async () => undefined,
      promptAgents: async () => ["claude", "codex"],
    });

    await runAddCommand({
      cwd: projectRoot,
      source: sourceDir,
      skillName: "react",
      globalOnly: true,
      storeDir,
      globalConfigPath,
    });

    await expect(readProjectConfig(path.join(projectRoot, "skillset.toml"))).resolves.toEqual(
      {
        project: { name: "demo-project" },
        skills: [],
      },
    );
    await expect(
      readLockFile(path.join(projectRoot, ".skillset", "lock.toml")),
    ).resolves.toEqual([]);
    await expect(fs.readFile(path.join(storeDir, "react", "latest", "SKILL.md"), "utf8")).resolves.toBe(
      "# demo",
    );
    await expect(fs.lstat(path.join(projectRoot, ".claude/skills/react"))).rejects.toThrow();
    await expect(fs.lstat(path.join(projectRoot, ".codex/skills/react"))).rejects.toThrow();
  });
});
