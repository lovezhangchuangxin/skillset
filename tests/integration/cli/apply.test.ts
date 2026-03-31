import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";

import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { runApplyCommand } from "../../../src/cli/commands/apply.js";
import { runInitCommand } from "../../../src/cli/commands/init.js";
import { readProjectConfig, writeSetConfig } from "../../../src/core/config.js";

let tempDir: string;

beforeEach(async () => {
  tempDir = await fs.mkdtemp(path.join(os.tmpdir(), "skillset-apply-cli-"));
});

afterEach(async () => {
  await fs.rm(tempDir, { recursive: true, force: true });
});

describe("apply command", () => {
  it("requires a set name", async () => {
    await expect(
      runApplyCommand({
        cwd: tempDir,
        globalSetsDir: path.join(tempDir, "sets"),
      }),
    ).rejects.toThrow(/set name/i);
  });

  it("merges missing skills from the selected set without installing them", async () => {
    const projectRoot = path.join(tempDir, "project");
    const setsDir = path.join(tempDir, "sets");
    const globalConfigPath = path.join(tempDir, "global-config.toml");

    await fs.mkdir(projectRoot, { recursive: true });
    await fs.mkdir(setsDir, { recursive: true });
    await runInitCommand({
      cwd: projectRoot,
      globalConfigPath,
      globalSetsDir: setsDir,
      promptProjectName: async () => "demo-project",
      promptSetName: async () => undefined,
      promptAgents: async () => ["claude"],
    });

    await writeSetConfig(path.join(setsDir, "frontend.toml"), {
      set: {
        name: "frontend",
        description: "Frontend skills",
      },
      skills: [
        {
          name: "frontend-react",
          source: "github:user/skill-react",
          ref: "main",
        },
        {
          name: "css-patterns",
          source: "github:user/skill-css",
          ref: "v1.0.0",
        },
      ],
    });

    await runApplyCommand({
      cwd: projectRoot,
      setName: "frontend",
      globalSetsDir: setsDir,
    });

    await expect(readProjectConfig(path.join(projectRoot, "skillset.toml"))).resolves.toEqual(
      {
        project: { name: "demo-project" },
        skills: [
          {
            name: "frontend-react",
            source: "github:user/skill-react",
            ref: "main",
          },
          {
            name: "css-patterns",
            source: "github:user/skill-css",
            ref: "v1.0.0",
          },
        ],
      },
    );
    await expect(fs.lstat(path.join(projectRoot, ".claude/skills/frontend-react"))).rejects.toThrow();
  });
});
