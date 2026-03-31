import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";

import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { runAddCommand } from "../../../src/cli/commands/add.js";
import { runInitCommand } from "../../../src/cli/commands/init.js";
import { runListCommand } from "../../../src/cli/commands/list.js";

let tempDir: string;

beforeEach(async () => {
  tempDir = await fs.mkdtemp(path.join(os.tmpdir(), "skillset-list-cli-"));
});

afterEach(async () => {
  await fs.rm(tempDir, { recursive: true, force: true });
});

describe("list command", () => {
  it("shows a clean message for an empty project", async () => {
    const projectRoot = path.join(tempDir, "project");
    const globalConfigPath = path.join(tempDir, "global-config.toml");

    await fs.mkdir(projectRoot, { recursive: true });
    await runInitCommand({
      cwd: projectRoot,
      globalConfigPath,
      globalSetsDir: path.join(tempDir, "sets"),
      promptProjectName: async () => "demo-project",
      promptSetName: async () => undefined,
      promptAgents: async () => ["claude"],
    });

    await expect(
      runListCommand({
        cwd: projectRoot,
        globalConfigPath,
      }),
    ).resolves.toContain("No skills configured.");
  });

  it("prints skill rows with link status", async () => {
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

    await expect(
      runListCommand({
        cwd: projectRoot,
        globalConfigPath,
      }),
    ).resolves.toContain("local-skill");
    await expect(
      runListCommand({
        cwd: projectRoot,
        globalConfigPath,
      }),
    ).resolves.toContain("linked");
  });
});
