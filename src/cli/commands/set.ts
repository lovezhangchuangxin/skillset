import path from "node:path";

import { Command } from "commander";

import { GLOBAL_SETS_DIR } from "../../constants.js";
import { readSetConfig, writeSetConfig } from "../../core/config.js";
import { deriveSkillName, parseSource } from "../../utils/parse-source.js";

export interface SetCreateCommandOptions {
  name: string;
  globalSetsDir?: string;
}

export interface SetListCommandOptions {
  globalSetsDir?: string;
}

export interface SetAddCommandOptions {
  setName: string;
  source: string;
  skillName?: string;
  globalSetsDir?: string;
}

export interface SetRemoveCommandOptions {
  setName: string;
  skillName: string;
  globalSetsDir?: string;
}

export function createSetCommand(): Command {
  return new Command("set")
    .description("Manage named skill sets")
    .addCommand(
      new Command("create").argument("<name>").action(async (name: string) => {
        await runSetCreateCommand({ name });
      }),
    )
    .addCommand(
      new Command("list").action(async () => {
        for (const name of await runSetListCommand()) {
          console.log(name);
        }
      }),
    )
    .addCommand(
      new Command("add")
        .argument("<setName>")
        .argument("<source>")
        .option("-n, --name <skillName>")
        .action(
          async (
            setName: string,
            source: string,
            options: { name?: string },
          ) => {
            await runSetAddCommand({
              setName,
              source,
              skillName: options.name,
            });
          },
        ),
    )
    .addCommand(
      new Command("remove")
        .argument("<setName>")
        .argument("<skillName>")
        .action(async (setName: string, skillName: string) => {
          await runSetRemoveCommand({ setName, skillName });
        }),
    );
}

export async function runSetCreateCommand(
  options: SetCreateCommandOptions,
): Promise<void> {
  await writeSetConfig(getSetFilePath(options.name, options.globalSetsDir), {
    set: {
      name: options.name,
      description: "",
    },
    skills: [],
  });
}

export async function runSetListCommand(
  options: SetListCommandOptions = {},
): Promise<string[]> {
  try {
    const entries = await import("node:fs/promises").then((fs) =>
      fs.readdir(options.globalSetsDir ?? GLOBAL_SETS_DIR),
    );

    return entries
      .filter((entry) => entry.endsWith(".toml"))
      .map((entry) => entry.slice(0, -".toml".length))
      .sort();
  } catch {
    return [];
  }
}

export async function runSetAddCommand(
  options: SetAddCommandOptions,
): Promise<void> {
  const filePath = getSetFilePath(options.setName, options.globalSetsDir);
  const setConfig = await readSetConfig(filePath);
  const parsedSource = parseSource(options.source);
  const nextSkill = {
    name: options.skillName ?? deriveSkillName(options.source),
    source: options.source,
    ref: parsedSource.ref,
  };

  await writeSetConfig(filePath, {
    set: setConfig.set,
    skills: upsertSetSkill(setConfig.skills, nextSkill),
  });
}

export async function runSetRemoveCommand(
  options: SetRemoveCommandOptions,
): Promise<void> {
  const filePath = getSetFilePath(options.setName, options.globalSetsDir);
  const setConfig = await readSetConfig(filePath);

  await writeSetConfig(filePath, {
    set: setConfig.set,
    skills: setConfig.skills.filter((skill) => skill.name !== options.skillName),
  });
}

function getSetFilePath(setName: string, globalSetsDir = GLOBAL_SETS_DIR): string {
  return path.join(globalSetsDir, `${setName}.toml`);
}

function upsertSetSkill<
  T extends {
    name: string;
  },
>(skills: T[], nextSkill: T): T[] {
  const index = skills.findIndex((skill) => skill.name === nextSkill.name);

  if (index === -1) {
    return [...skills, nextSkill];
  }

  const nextSkills = [...skills];
  nextSkills[index] = nextSkill;
  return nextSkills;
}
