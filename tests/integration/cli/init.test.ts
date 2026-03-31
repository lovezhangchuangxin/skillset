import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";

import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { runInitCommand } from "../../../src/cli/commands/init.js";
import { readLocalAgents, readProjectConfig } from "../../../src/core/config.js";

let tempDir: string;

beforeEach(async () => {
  tempDir = await fs.mkdtemp(path.join(os.tmpdir(), "skillset-init-cli-"));
});

afterEach(async () => {
  await fs.rm(tempDir, { recursive: true, force: true });
});

describe("init command", () => {
  it("initializes project files from prompt answers", async () => {
    await runInitCommand({
      cwd: tempDir,
      globalConfigPath: path.join(tempDir, "global-config.toml"),
      globalSetsDir: path.join(tempDir, "sets"),
      promptProjectName: async () => "demo-project",
      promptSetName: async () => undefined,
      promptAgents: async () => ["claude", "codex"],
    });

    await expect(readProjectConfig(path.join(tempDir, "skillset.toml"))).resolves.toEqual(
      {
        project: { name: "demo-project" },
        skills: [],
      },
    );
    await expect(
      readLocalAgents(path.join(tempDir, ".skillset", "agents.local.toml")),
    ).resolves.toEqual([{ name: "claude" }, { name: "codex" }]);
    await expect(fs.readFile(path.join(tempDir, ".gitignore"), "utf8")).resolves.toContain(
      ".skillset/agents.local.toml",
    );
  });

  it("does not duplicate the local agents ignore entry", async () => {
    await fs.writeFile(tempDir + "/.gitignore", ".skillset/agents.local.toml\n");

    await runInitCommand({
      cwd: tempDir,
      globalConfigPath: path.join(tempDir, "global-config.toml"),
      globalSetsDir: path.join(tempDir, "sets"),
      promptProjectName: async () => "demo-project",
      promptSetName: async () => undefined,
      promptAgents: async () => ["claude"],
    });

    await expect(fs.readFile(path.join(tempDir, ".gitignore"), "utf8")).resolves.toBe(
      ".skillset/agents.local.toml\n",
    );
  });
});
