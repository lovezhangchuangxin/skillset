import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";

import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { runApplyCommand } from "../../../src/cli/commands/apply.js";
import { runInitCommand } from "../../../src/cli/commands/init.js";
import { runInstallCommand } from "../../../src/cli/commands/install.js";
import { runListCommand } from "../../../src/cli/commands/list.js";
import { runRemoveCommand } from "../../../src/cli/commands/remove.js";
import {
  runSetAddCommand,
  runSetCreateCommand,
} from "../../../src/cli/commands/set.js";
import { buildProgram } from "../../../src/cli/index.js";

let tempDir: string;

beforeEach(async () => {
  tempDir = await fs.mkdtemp(path.join(os.tmpdir(), "skillset-v1-regression-"));
});

afterEach(async () => {
  await fs.rm(tempDir, { recursive: true, force: true });
});

describe("V1 regression", () => {
  it("runs the happy path from init through remove", async () => {
    const projectRoot = path.join(tempDir, "project");
    const setsDir = path.join(tempDir, "sets");
    const storeDir = path.join(tempDir, "store");
    const globalConfigPath = path.join(tempDir, "global-config.toml");
    const skillDir = path.join(tempDir, "react-skill");

    await fs.mkdir(projectRoot, { recursive: true });
    await fs.mkdir(skillDir, { recursive: true });
    await fs.writeFile(path.join(skillDir, "SKILL.md"), "# react");

    const help = buildProgram().helpInformation();
    expect(help).toContain("apply");
    expect(help).toContain("set");
    expect(help).toContain("store");
    expect(help).toContain("agent");

    await runInitCommand({
      cwd: projectRoot,
      globalConfigPath,
      globalSetsDir: setsDir,
      promptProjectName: async () => "demo-project",
      promptSetName: async () => undefined,
      promptAgents: async () => ["claude"],
    });
    await runSetCreateCommand({
      name: "frontend",
      globalSetsDir: setsDir,
    });
    await runSetAddCommand({
      setName: "frontend",
      source: skillDir,
      globalSetsDir: setsDir,
    });
    await runApplyCommand({
      cwd: projectRoot,
      setName: "frontend",
      globalSetsDir: setsDir,
    });
    await runInstallCommand({
      cwd: projectRoot,
      storeDir,
      globalConfigPath,
    });

    await expect(
      runListCommand({
        cwd: projectRoot,
        globalConfigPath,
      }),
    ).resolves.toContain("react-skill");

    await runRemoveCommand({
      cwd: projectRoot,
      name: "react-skill",
      storeDir,
      globalConfigPath,
    });

    await expect(
      runListCommand({
        cwd: projectRoot,
        globalConfigPath,
      }),
    ).resolves.toContain("No skills configured.");
  });
});
