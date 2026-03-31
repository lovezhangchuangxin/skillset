import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";

import { afterEach, beforeEach, describe, expect, it } from "vitest";

import {
  ensureSkillStored,
  installSkillLinks,
  removeSkillLinks,
} from "../../src/core/skill.js";
import type { AgentConfig, SkillEntry } from "../../src/types/index.js";

let tempDir: string;

beforeEach(async () => {
  tempDir = await fs.mkdtemp(path.join(os.tmpdir(), "skillset-integration-"));
});

afterEach(async () => {
  await fs.rm(tempDir, { recursive: true, force: true });
});

describe("provider/store/linker integration", () => {
  it("stores a local skill and links it into enabled agents", async () => {
    const projectRoot = path.join(tempDir, "project");
    const sourceDir = path.join(tempDir, "source-skill");
    const storeDir = path.join(tempDir, "store");
    const agents: AgentConfig[] = [
      { name: "claude", skills_dir: ".claude/skills" },
      { name: "codex", skills_dir: ".codex/skills" },
    ];
    const entry: SkillEntry = {
      name: "demo-skill",
      source: sourceDir,
      ref: "latest",
    };

    await fs.mkdir(projectRoot, { recursive: true });
    await fs.mkdir(path.join(sourceDir, "nested"), { recursive: true });
    await fs.writeFile(path.join(sourceDir, "SKILL.md"), "# demo");
    await fs.writeFile(path.join(sourceDir, "nested", "notes.txt"), "hello");

    const { storePath, lock } = await ensureSkillStored(entry, storeDir);

    expect(lock.name).toBe("demo-skill");
    expect(lock.source).toBe(sourceDir);
    expect(lock.ref).toBe("latest");
    expect(lock.resolved).toMatch(/^[0-9a-f]{64}$/);
    await expect(fs.readFile(path.join(storePath, "SKILL.md"), "utf8")).resolves.toBe(
      "# demo",
    );

    await installSkillLinks(projectRoot, agents, entry.name, storePath);

    await expect(
      fs.lstat(path.join(projectRoot, ".claude/skills/demo-skill")),
    ).resolves.toMatchObject({ isSymbolicLink: expect.any(Function) });
    await expect(
      fs.lstat(path.join(projectRoot, ".codex/skills/demo-skill")),
    ).resolves.toMatchObject({ isSymbolicLink: expect.any(Function) });

    await removeSkillLinks(projectRoot, agents, entry.name);

    await expect(
      fs.lstat(path.join(projectRoot, ".claude/skills/demo-skill")),
    ).rejects.toThrow();
    await expect(
      fs.lstat(path.join(projectRoot, ".codex/skills/demo-skill")),
    ).rejects.toThrow();
  });
});
