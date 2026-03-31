import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";

import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { runInitCommand } from "../../../src/cli/commands/init.js";
import { runInstallCommand } from "../../../src/cli/commands/install.js";
import { writeProjectConfig } from "../../../src/core/config.js";
import { readLockFile, writeLockFile } from "../../../src/core/lock.js";

let tempDir: string;

beforeEach(async () => {
  tempDir = await fs.mkdtemp(path.join(os.tmpdir(), "skillset-install-cli-"));
});

afterEach(async () => {
  await fs.rm(tempDir, { recursive: true, force: true });
});

describe("install command", () => {
  it("reuses locked store entries and restores links", async () => {
    const projectRoot = path.join(tempDir, "project");
    const storeDir = path.join(tempDir, "store");
    const globalConfigPath = path.join(tempDir, "global-config.toml");
    const sourceDir = path.join(tempDir, "missing-source");

    await fs.mkdir(projectRoot, { recursive: true });
    await runInitCommand({
      cwd: projectRoot,
      globalConfigPath,
      globalSetsDir: path.join(tempDir, "sets"),
      promptProjectName: async () => "demo-project",
      promptSetName: async () => undefined,
      promptAgents: async () => ["claude", "codex"],
    });

    await writeProjectConfig(path.join(projectRoot, "skillset.toml"), {
      project: { name: "demo-project" },
      skills: [
        {
          name: "demo-skill",
          source: sourceDir,
          ref: "latest",
        },
      ],
    });
    await writeLockFile(path.join(projectRoot, ".skillset", "lock.toml"), [
      {
        name: "demo-skill",
        source: sourceDir,
        ref: "latest",
        resolved: "locked123",
      },
    ]);
    await fs.mkdir(path.join(storeDir, "demo-skill", "latest"), { recursive: true });
    await fs.writeFile(path.join(storeDir, "demo-skill", "latest", "SKILL.md"), "# demo");

    await runInstallCommand({
      cwd: projectRoot,
      storeDir,
      globalConfigPath,
    });

    await expect(
      readLockFile(path.join(projectRoot, ".skillset", "lock.toml")),
    ).resolves.toEqual([
      {
        name: "demo-skill",
        source: sourceDir,
        ref: "latest",
        resolved: "locked123",
      },
    ]);
    await expect(
      fs.readFile(path.join(projectRoot, ".claude/skills/demo-skill", "SKILL.md"), "utf8"),
    ).resolves.toBe("# demo");
    await expect(
      fs.readFile(path.join(projectRoot, ".codex/skills/demo-skill", "SKILL.md"), "utf8"),
    ).resolves.toBe("# demo");
  });

  it("creates lock entries when none exist", async () => {
    const projectRoot = path.join(tempDir, "project");
    const storeDir = path.join(tempDir, "store");
    const globalConfigPath = path.join(tempDir, "global-config.toml");
    const sourceDir = path.join(tempDir, "source-skill");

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

    await writeProjectConfig(path.join(projectRoot, "skillset.toml"), {
      project: { name: "demo-project" },
      skills: [
        {
          name: "demo-skill",
          source: sourceDir,
          ref: "latest",
        },
      ],
    });

    await runInstallCommand({
      cwd: projectRoot,
      storeDir,
      globalConfigPath,
    });

    const [lock] = await readLockFile(path.join(projectRoot, ".skillset", "lock.toml"));
    expect(lock.name).toBe("demo-skill");
    expect(lock.source).toBe(sourceDir);
    expect(lock.ref).toBe("latest");
    expect(lock.resolved).toMatch(/^[0-9a-f]{64}$/);
    await expect(
      fs.readFile(path.join(projectRoot, ".claude/skills/demo-skill", "SKILL.md"), "utf8"),
    ).resolves.toBe("# demo");
  });
});
