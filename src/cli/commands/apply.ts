import path from "node:path";

import { Command } from "commander";

import { GLOBAL_SETS_DIR, PROJECT_CONFIG_FILENAME } from "../../constants.js";
import { readProjectConfig, readSetConfig, writeProjectConfig } from "../../core/config.js";
import type { SkillEntry } from "../../types/index.js";

export interface ApplyCommandOptions {
  cwd?: string;
  setName?: string;
  globalSetsDir?: string;
}

export function createApplyCommand(): Command {
  return new Command("apply")
    .description("Apply a named set to the current project")
    .argument("<setName>")
    .action(async (setName: string) => {
      console.log(
        await runApplyCommand({
          setName,
        }),
      );
    });
}

export async function runApplyCommand(
  options: ApplyCommandOptions,
): Promise<string> {
  if (!options.setName) {
    throw new Error("A set name is required.");
  }

  const cwd = options.cwd ?? process.cwd();
  const projectConfigPath = path.join(cwd, PROJECT_CONFIG_FILENAME);
  const setFilePath = path.join(
    options.globalSetsDir ?? GLOBAL_SETS_DIR,
    `${options.setName}.toml`,
  );
  const projectConfig = await readProjectConfig(projectConfigPath);
  const setConfig = await readSetConfig(setFilePath);

  await writeProjectConfig(projectConfigPath, {
    project: projectConfig.project,
    skills: mergeSkills(projectConfig.skills, setConfig.skills),
  });

  return `Applied set "${options.setName}". Run "skillset install" to install linked skills.`;
}

function mergeSkills(existing: SkillEntry[], incoming: SkillEntry[]): SkillEntry[] {
  const seenNames = new Set(existing.map((skill) => skill.name));
  const merged = [...existing];

  for (const skill of incoming) {
    if (!seenNames.has(skill.name)) {
      merged.push(skill);
      seenNames.add(skill.name);
    }
  }

  return merged;
}
