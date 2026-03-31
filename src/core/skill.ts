import path from "node:path";

import { GLOBAL_STORE_DIR } from "../constants.js";
import { getStorePath, isSkillInStore } from "./store.js";
import { linkSkillAcrossAgents, unlinkSkill } from "./linker.js";
import { getProvider, registerProvider } from "../providers/base.js";
import { gitProvider } from "../providers/git.js";
import { httpProvider } from "../providers/http.js";
import { localProvider } from "../providers/local.js";
import { ensureDir } from "../utils/fs.js";
import { parseSource } from "../utils/parse-source.js";
import type { AgentConfig, LockEntry, SkillEntry } from "../types/index.js";

export async function ensureSkillStored(
  entry: SkillEntry,
  storeDir = GLOBAL_STORE_DIR,
): Promise<{ storePath: string; lock: LockEntry }> {
  ensureBuiltInProvidersRegistered();

  const parsedSource = parseSource(entry.source);
  const source = {
    ...parsedSource,
    ref: entry.ref || parsedSource.ref,
  };
  const provider = getProvider(source);
  const resolution = await provider.resolve(source);
  const storePath = getStorePath(entry.name, source.ref, storeDir);

  await ensureDir(path.dirname(storePath));

  if (!(await isSkillInStore(storePath))) {
    await provider.fetch(source, storePath);
  }

  return {
    storePath,
    lock: {
      name: entry.name,
      source: entry.source,
      ref: source.ref,
      resolved: resolution.resolved,
    },
  };
}

export async function installSkillLinks(
  projectRoot: string,
  agents: AgentConfig[],
  skillName: string,
  storePath: string,
): Promise<void> {
  await linkSkillAcrossAgents(agents, projectRoot, skillName, storePath);
}

export async function removeSkillLinks(
  projectRoot: string,
  agents: AgentConfig[],
  skillName: string,
): Promise<void> {
  for (const agent of agents) {
    await unlinkSkill(path.join(projectRoot, agent.skills_dir), skillName);
  }
}

function ensureBuiltInProvidersRegistered(): void {
  registerProvider(localProvider);
  registerProvider(gitProvider);
  registerProvider(httpProvider);
}
