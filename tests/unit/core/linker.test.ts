import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  linkSkill,
  linkSkillAcrossAgents,
  unlinkSkill,
} from "../../../src/core/linker.js";
import type { AgentConfig } from "../../../src/types/index.js";

let tempDir: string;

beforeEach(async () => {
  tempDir = await fs.mkdtemp(path.join(os.tmpdir(), "skillset-linker-"));
});

afterEach(async () => {
  vi.restoreAllMocks();
  await fs.rm(tempDir, { recursive: true, force: true });
});

describe("linker", () => {
  it("creates a symlink under an agent skill directory", async () => {
    const agentDir = path.join(tempDir, "agent");
    const storePath = path.join(tempDir, "store");

    await fs.mkdir(agentDir, { recursive: true });
    await fs.mkdir(storePath, { recursive: true });
    await fs.writeFile(path.join(storePath, "SKILL.md"), "# demo");

    await expect(linkSkill(agentDir, "demo-skill", storePath)).resolves.toBe(
      "symlink",
    );

    const linkPath = path.join(agentDir, "demo-skill");
    const stats = await fs.lstat(linkPath);

    expect(stats.isSymbolicLink()).toBe(true);
    await expect(fs.readlink(linkPath)).resolves.toBe(storePath);
  });

  it("removes an existing skill link", async () => {
    const agentDir = path.join(tempDir, "agent");
    const storePath = path.join(tempDir, "store");
    const linkPath = path.join(agentDir, "demo-skill");

    await fs.mkdir(agentDir, { recursive: true });
    await fs.mkdir(storePath, { recursive: true });
    await fs.symlink(storePath, linkPath);

    await unlinkSkill(agentDir, "demo-skill");

    await expect(fs.lstat(linkPath)).rejects.toThrow();
  });

  it("falls back to copying when symlink creation fails", async () => {
    const agentDir = path.join(tempDir, "agent");
    const storePath = path.join(tempDir, "store");

    await fs.mkdir(agentDir, { recursive: true });
    await fs.mkdir(path.join(storePath, "nested"), { recursive: true });
    await fs.writeFile(path.join(storePath, "nested", "notes.txt"), "hello");

    vi.spyOn(fs, "symlink").mockRejectedValueOnce(
      new Error("symlink not permitted"),
    );

    await expect(linkSkill(agentDir, "demo-skill", storePath)).resolves.toBe(
      "copy",
    );

    await expect(
      fs.readFile(path.join(agentDir, "demo-skill", "nested", "notes.txt"), "utf8"),
    ).resolves.toBe("hello");
  });

  it("rejects conflicts with existing regular files", async () => {
    const agentDir = path.join(tempDir, "agent");
    const storePath = path.join(tempDir, "store");

    await fs.mkdir(agentDir, { recursive: true });
    await fs.mkdir(storePath, { recursive: true });
    await fs.writeFile(path.join(agentDir, "demo-skill"), "occupied");

    await expect(linkSkill(agentDir, "demo-skill", storePath)).rejects.toThrow(
      /conflict/i,
    );
  });

  it("links the same skill across multiple agents", async () => {
    const projectRoot = path.join(tempDir, "project");
    const storePath = path.join(tempDir, "store");
    const agents: AgentConfig[] = [
      { name: "claude", skills_dir: ".claude/skills" },
      { name: "codex", skills_dir: ".codex/skills" },
    ];

    await fs.mkdir(projectRoot, { recursive: true });
    await fs.mkdir(storePath, { recursive: true });
    await fs.writeFile(path.join(storePath, "SKILL.md"), "# demo");

    await linkSkillAcrossAgents(agents, projectRoot, "demo-skill", storePath);

    await expect(
      fs.lstat(path.join(projectRoot, ".claude/skills/demo-skill")),
    ).resolves.toMatchObject({ isSymbolicLink: expect.any(Function) });
    await expect(
      fs.lstat(path.join(projectRoot, ".codex/skills/demo-skill")),
    ).resolves.toMatchObject({ isSymbolicLink: expect.any(Function) });
  });
});
