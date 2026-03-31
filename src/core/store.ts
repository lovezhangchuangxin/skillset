import fs from "node:fs/promises";
import path from "node:path";

import { GLOBAL_STORE_DIR } from "../constants.js";
import { isDirectory, removePath } from "../utils/fs.js";

export function sanitizeStoreRef(ref: string): string {
  return ref.replaceAll(/[\\/:\s]+/g, "_");
}

export function getStorePath(
  name: string,
  ref: string,
  storeDir = GLOBAL_STORE_DIR,
): string {
  return path.join(storeDir, name, sanitizeStoreRef(ref));
}

export async function isSkillInStore(storePath: string): Promise<boolean> {
  if (!(await isDirectory(storePath))) {
    return false;
  }

  const entries = await fs.readdir(storePath);
  return entries.length > 0;
}

export async function listStoredSkills(
  storeDir = GLOBAL_STORE_DIR,
): Promise<Array<{ name: string; ref: string; path: string }>> {
  if (!(await isDirectory(storeDir))) {
    return [];
  }

  const names = (await fs.readdir(storeDir)).sort();
  const storedSkills: Array<{ name: string; ref: string; path: string }> = [];

  for (const name of names) {
    const skillDir = path.join(storeDir, name);

    if (!(await isDirectory(skillDir))) {
      continue;
    }

    const refs = (await fs.readdir(skillDir)).sort();

    for (const ref of refs) {
      const storedPath = path.join(skillDir, ref);

      if (await isSkillInStore(storedPath)) {
        storedSkills.push({
          name,
          ref,
          path: storedPath,
        });
      }
    }
  }

  return storedSkills;
}

export async function removeStoredSkill(
  name: string,
  ref: string,
  storeDir = GLOBAL_STORE_DIR,
): Promise<void> {
  await removePath(getStorePath(name, ref, storeDir));
}
