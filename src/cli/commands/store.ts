import path from "node:path";

import { Command } from "commander";

import { GLOBAL_STORE_DIR, LOCK_FILENAME, SKILLSET_DIRNAME } from "../../constants.js";
import { readLockFile } from "../../core/lock.js";
import { listStoredSkills, removeStoredSkill } from "../../core/store.js";

export interface StoreListCommandOptions {
  storeDir?: string;
}

export interface StorePruneCommandOptions {
  storeDir?: string;
  projectRoots?: string[];
}

export function createStoreCommand(): Command {
  return new Command("store")
    .description("Inspect and manage the global skill store")
    .addCommand(
      new Command("ls").action(async () => {
        for (const entry of await runStoreListCommand()) {
          console.log(`${entry.name}\t${entry.ref}\t${entry.path}`);
        }
      }),
    )
    .addCommand(
      new Command("prune").action(async () => {
        for (const entry of await runStorePruneCommand()) {
          console.log(`${entry.name}\t${entry.ref}\t${entry.path}`);
        }
      }),
    );
}

export async function runStoreListCommand(
  options: StoreListCommandOptions = {},
): Promise<Array<{ name: string; ref: string; path: string }>> {
  return listStoredSkills(options.storeDir ?? GLOBAL_STORE_DIR);
}

export async function runStorePruneCommand(
  options: StorePruneCommandOptions = {},
): Promise<Array<{ name: string; ref: string; path: string }>> {
  const storeDir = options.storeDir ?? GLOBAL_STORE_DIR;
  const storedEntries = await listStoredSkills(storeDir);
  const referencedKeys = new Set<string>();

  for (const projectRoot of options.projectRoots ?? []) {
    for (const lock of await readLockFile(
      path.join(projectRoot, SKILLSET_DIRNAME, LOCK_FILENAME),
    )) {
      referencedKeys.add(`${lock.name}:${lock.ref}`);
    }
  }

  const removedEntries: Array<{ name: string; ref: string; path: string }> = [];

  for (const entry of storedEntries) {
    if (!referencedKeys.has(`${entry.name}:${entry.ref}`)) {
      await removeStoredSkill(entry.name, entry.ref, storeDir);
      removedEntries.push(entry);
    }
  }

  return removedEntries;
}
