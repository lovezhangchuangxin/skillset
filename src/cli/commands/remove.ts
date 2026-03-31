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
import { readLockFile, removeLockEntry, writeLockFile } from "../../core/lock.js";
import { removeSkillLinks } from "../../core/skill.js";
import { removeStoredSkill } from "../../core/store.js";

export interface RemoveCommandOptions {
  cwd?: string;
  name: string;
  globalOnly?: boolean;
  globalConfigPath?: string;
  storeDir?: string;
}

export function createRemoveCommand(): Command {
  return new Command("remove")
    .description("Remove a skill from the current project")
    .argument("<name>")
    .option("-g, --global", "Also remove the stored skill contents")
    .action(async (name: string, options: { global?: boolean }) => {
      await runRemoveCommand({
        name,
        globalOnly: options.global ?? false,
      });
    });
}

export async function runRemoveCommand(options: RemoveCommandOptions): Promise<void> {
  const cwd = options.cwd ?? process.cwd();
  const projectConfigPath = path.join(cwd, PROJECT_CONFIG_FILENAME);
  const localAgentsPath = path.join(cwd, SKILLSET_DIRNAME, "agents.local.toml");
  const lockFilePath = path.join(cwd, SKILLSET_DIRNAME, LOCK_FILENAME);
  const projectConfig = await readProjectConfig(projectConfigPath);
  const locks = await readLockFile(lockFilePath);
  const skill = projectConfig.skills.find((entry) => entry.name === options.name);
  const lock = locks.find((entry) => entry.name === options.name);

  const globalAgents = (await readGlobalConfig(
    options.globalConfigPath ?? GLOBAL_CONFIG_PATH,
  )).agents;
  const localAgents = await readLocalAgents(localAgentsPath);
  const resolvedAgents = resolveAgents(globalAgents, localAgents);

  await removeSkillLinks(cwd, resolvedAgents, options.name);
  await writeProjectConfig(projectConfigPath, {
    project: projectConfig.project,
    skills: projectConfig.skills.filter((entry) => entry.name !== options.name),
  });
  await writeLockFile(lockFilePath, removeLockEntry(locks, options.name));

  if (options.globalOnly) {
    const ref = lock?.ref ?? skill?.ref;

    if (ref) {
      await removeStoredSkill(options.name, ref, options.storeDir ?? GLOBAL_STORE_DIR);
    }
  }
}
