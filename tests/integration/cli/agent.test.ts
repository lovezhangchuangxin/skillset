import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";

import { afterEach, beforeEach, describe, expect, it } from "vitest";

import {
  runAgentAddCommand,
  runAgentListCommand,
} from "../../../src/cli/commands/agent.js";
import { readGlobalConfig } from "../../../src/core/config.js";

let tempDir: string;

beforeEach(async () => {
  tempDir = await fs.mkdtemp(path.join(os.tmpdir(), "skillset-agent-cli-"));
});

afterEach(async () => {
  await fs.rm(tempDir, { recursive: true, force: true });
});

describe("agent command group", () => {
  it("lists effective agents from the global config fallback", async () => {
    const globalConfigPath = path.join(tempDir, "config.toml");

    await expect(runAgentListCommand({ globalConfigPath })).resolves.toEqual([
      { name: "claude", skills_dir: ".claude/skills" },
      { name: "codex", skills_dir: ".codex/skills" },
      { name: "gemini", skills_dir: ".gemini/skills" },
    ]);
  });

  it("adds a custom agent and preserves built-ins", async () => {
    const globalConfigPath = path.join(tempDir, "config.toml");

    await runAgentAddCommand({
      name: "cursor",
      globalConfigPath,
    });

    await expect(readGlobalConfig(globalConfigPath)).resolves.toEqual({
      agents: [
        { name: "claude", skills_dir: ".claude/skills" },
        { name: "codex", skills_dir: ".codex/skills" },
        { name: "gemini", skills_dir: ".gemini/skills" },
        { name: "cursor", skills_dir: ".cursor/skills" },
      ],
    });
  });

  it("supports a custom directory override", async () => {
    const globalConfigPath = path.join(tempDir, "config.toml");

    await runAgentAddCommand({
      name: "cursor",
      dir: ".cursor/rules",
      globalConfigPath,
    });

    await expect(readGlobalConfig(globalConfigPath)).resolves.toEqual({
      agents: [
        { name: "claude", skills_dir: ".claude/skills" },
        { name: "codex", skills_dir: ".codex/skills" },
        { name: "gemini", skills_dir: ".gemini/skills" },
        { name: "cursor", skills_dir: ".cursor/rules" },
      ],
    });
  });
});
