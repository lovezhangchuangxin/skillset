import fs from "node:fs/promises";
import path from "node:path";

import { ensureDir, pathExists, removePath, copyDirectory } from "../utils/fs.js";
import type { AgentConfig } from "../types/index.js";

export async function linkSkill(
  agentDir: string,
  skillName: string,
  storePath: string,
): Promise<"symlink" | "copy"> {
  const linkPath = path.join(agentDir, skillName);

  await ensureDir(agentDir);
  await assertNoConflict(linkPath);

  try {
    await fs.symlink(storePath, linkPath);
    return "symlink";
  } catch {
    await copyDirectory(storePath, linkPath);
    return "copy";
  }
}

export async function unlinkSkill(
  agentDir: string,
  skillName: string,
): Promise<void> {
  await removePath(path.join(agentDir, skillName));
}

export async function linkSkillAcrossAgents(
  agents: AgentConfig[],
  projectRoot: string,
  skillName: string,
  storePath: string,
): Promise<void> {
  for (const agent of agents) {
    await linkSkill(path.join(projectRoot, agent.skills_dir), skillName, storePath);
  }
}

async function assertNoConflict(linkPath: string): Promise<void> {
  if (!(await pathExists(linkPath))) {
    return;
  }

  const stats = await fs.lstat(linkPath);

  if (stats.isSymbolicLink()) {
    await removePath(linkPath);
    return;
  }

  throw new Error(`Link conflict at ${linkPath}`);
}
