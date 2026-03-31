import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";

import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { runAddCommand } from "../../../src/cli/commands/add.js";
import { runInitCommand } from "../../../src/cli/commands/init.js";
import { runRemoveCommand } from "../../../src/cli/commands/remove.js";
import { readProjectConfig } from "../../../src/core/config.js";
import { readLockFile } from "../../../src/core/lock.js";

let tempDir: string;

beforeEach(async () => {
  tempDir = await fs.mkdtemp(path.join(os.tmpdir(), "skillset-remove-cli-"));
});

afterEach(async () => {
  await fs.rm(tempDir, { recursive: true, force: true });
});

describe("remove command", () => {
  it("removes project links, config entries, and lock entries but preserves store contents", async () => {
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
      promptAgents: async () => ["claude"],
    });
    await runAddCommand({
      cwd: projectRoot,
      source: sourceDir,
      storeDir,
      globalConfigPath,
    });

    await runRemoveCommand({
      cwd: projectRoot,
      name: "local-skill",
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
    await expect(fs.lstat(path.join(projectRoot, ".claude/skills/local-skill"))).rejects.toThrow();
    await expect(fs.readFile(path.join(storeDir, "local-skill", "latest", "SKILL.md"), "utf8")).resolves.toBe(
      "# demo",
    );
  });

  it("removes store contents when -g is provided", async () => {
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
      promptAgents: async () => ["claude"],
    });
    await runAddCommand({
      cwd: projectRoot,
      source: sourceDir,
      storeDir,
      globalConfigPath,
    });

    await runRemoveCommand({
      cwd: projectRoot,
      name: "local-skill",
      globalOnly: true,
      storeDir,
      globalConfigPath,
    });

    await expect(fs.lstat(path.join(storeDir, "local-skill", "latest"))).rejects.toThrow();
  });
});
