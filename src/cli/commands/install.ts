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
} from "../../core/config.js";
import { readLockFile, writeLockFile } from "../../core/lock.js";
import { ensureSkillStored, installSkillLinks } from "../../core/skill.js";
import { getStorePath, isSkillInStore } from "../../core/store.js";
import type { LockEntry } from "../../types/index.js";

export interface InstallCommandOptions {
  cwd?: string;
  globalConfigPath?: string;
  storeDir?: string;
}

export function createInstallCommand(): Command {
  return new Command("install")
    .description("Install all configured skills into the current project")
    .action(async () => {
      await runInstallCommand();
    });
}

export async function runInstallCommand(
  options: InstallCommandOptions = {},
): Promise<void> {
  const cwd = options.cwd ?? process.cwd();
  const storeDir = options.storeDir ?? GLOBAL_STORE_DIR;
  const projectConfigPath = path.join(cwd, PROJECT_CONFIG_FILENAME);
  const localAgentsPath = path.join(cwd, SKILLSET_DIRNAME, "agents.local.toml");
  const lockFilePath = path.join(cwd, SKILLSET_DIRNAME, LOCK_FILENAME);
  const projectConfig = await readProjectConfig(projectConfigPath);
  const existingLocks = await readLockFile(lockFilePath);
  const nextLocks: LockEntry[] = [];

  const globalAgents = (await readGlobalConfig(
    options.globalConfigPath ?? GLOBAL_CONFIG_PATH,
  )).agents;
  const localAgents = await readLocalAgents(localAgentsPath);
  const resolvedAgents = resolveAgents(globalAgents, localAgents);

  for (const skill of projectConfig.skills) {
    const existingLock = existingLocks.find((lock) => lock.name === skill.name);
    let storePath: string;
    let lockEntry: LockEntry;

    if (existingLock) {
      const lockedStorePath = getStorePath(existingLock.name, existingLock.ref, storeDir);

      if (await isSkillInStore(lockedStorePath)) {
        storePath = lockedStorePath;
        lockEntry = existingLock;
      } else {
        const stored = await ensureSkillStored(
          {
            name: skill.name,
            source: existingLock.source,
            ref: existingLock.ref,
          },
          storeDir,
        );

        storePath = stored.storePath;
        lockEntry = stored.lock;
      }
    } else {
      const stored = await ensureSkillStored(skill, storeDir);
      storePath = stored.storePath;
      lockEntry = stored.lock;
    }

    nextLocks.push(lockEntry);
    await installSkillLinks(cwd, resolvedAgents, skill.name, storePath);
  }

  await writeLockFile(lockFilePath, nextLocks);
}
