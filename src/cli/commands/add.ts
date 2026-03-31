import path from "node:path";

import { Command } from "commander";

import {
  GLOBAL_CONFIG_PATH,
  GLOBAL_STORE_DIR,
  LOCK_FILENAME,
  PROJECT_CONFIG_FILENAME,
  SKILLSET_DIRNAME,
} from "../../constants.js";
import {
  readGlobalConfig,
  readLocalAgents,
  readProjectConfig,
  resolveAgents,
  writeProjectConfig,
} from "../../core/config.js";
import { readLockFile, upsertLockEntry, writeLockFile } from "../../core/lock.js";
import { ensureSkillStored, installSkillLinks } from "../../core/skill.js";
import { deriveSkillName, parseSource } from "../../utils/parse-source.js";
import type { SkillEntry } from "../../types/index.js";

export interface AddCommandOptions {
  cwd?: string;
  source: string;
  skillName?: string;
  globalOnly?: boolean;
  globalConfigPath?: string;
  storeDir?: string;
}

export function createAddCommand(): Command {
  return new Command("add")
    .description("Add a skill to the current project")
    .argument("<source>")
    .option("-n, --name <skillName>", "Use a custom skill name")
    .option("-g, --global", "Store the skill globally without updating the project")
    .action(async (source: string, options: { name?: string; global?: boolean }) => {
      await runAddCommand({
        source,
        skillName: options.name,
        globalOnly: options.global ?? false,
      });
    });
}

export async function runAddCommand(options: AddCommandOptions): Promise<void> {
  const cwd = options.cwd ?? process.cwd();
  const parsedSource = parseSource(options.source);
  const entry: SkillEntry = {
    name: options.skillName ?? deriveSkillName(options.source),
    source: options.source,
    ref: parsedSource.ref,
  };
  const { storePath, lock } = await ensureSkillStored(
    entry,
    options.storeDir ?? GLOBAL_STORE_DIR,
  );

  if (options.globalOnly) {
    return;
  }

  const projectConfigPath = path.join(cwd, PROJECT_CONFIG_FILENAME);
  const lockFilePath = path.join(cwd, SKILLSET_DIRNAME, LOCK_FILENAME);
  const localAgentsPath = path.join(cwd, SKILLSET_DIRNAME, "agents.local.toml");
  const projectConfig = await readProjectConfig(projectConfigPath);
  const projectSkills = upsertSkillEntry(projectConfig.skills, entry);

  await writeProjectConfig(projectConfigPath, {
    project: projectConfig.project,
    skills: projectSkills,
  });

  const existingLocks = await readLockFile(lockFilePath);
  await writeLockFile(lockFilePath, upsertLockEntry(existingLocks, lock));

  const globalAgents = (await readGlobalConfig(
    options.globalConfigPath ?? GLOBAL_CONFIG_PATH,
  )).agents;
  const localAgents = await readLocalAgents(localAgentsPath);
  const resolvedAgents = resolveAgents(globalAgents, localAgents);

  await installSkillLinks(cwd, resolvedAgents, entry.name, storePath);
}

function upsertSkillEntry(entries: SkillEntry[], entry: SkillEntry): SkillEntry[] {
  const index = entries.findIndex((current) => current.name === entry.name);

  if (index === -1) {
    return [...entries, entry];
  }

  const nextEntries = [...entries];
  nextEntries[index] = entry;
  return nextEntries;
}
