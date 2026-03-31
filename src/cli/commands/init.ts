import fs from "node:fs/promises";
import path from "node:path";

import { checkbox, input, select } from "@inquirer/prompts";
import { Command } from "commander";

import {
  GLOBAL_CONFIG_PATH,
  GLOBAL_SETS_DIR,
  LOCAL_AGENTS_FILENAME,
  PROJECT_CONFIG_FILENAME,
  SKILLSET_DIRNAME,
} from "../../constants.js";
import {
  readGlobalConfig,
  readSetConfig,
  writeLocalAgents,
  writeProjectConfig,
} from "../../core/config.js";
import type { AgentConfig, LocalAgentSelection, SkillEntry } from "../../types/index.js";

const LOCAL_AGENTS_GITIGNORE_ENTRY = ".skillset/agents.local.toml";

export interface InitCommandOptions {
  cwd?: string;
  globalConfigPath?: string;
  globalSetsDir?: string;
  promptProjectName?: () => Promise<string>;
  promptSetName?: (availableSets: string[]) => Promise<string | undefined>;
  promptAgents?: (agents: AgentConfig[]) => Promise<string[]>;
}

export function createInitCommand(): Command {
  return new Command("init")
    .description("Initialize skillset in the current project")
    .action(async () => {
      await runInitCommand();
    });
}

export async function runInitCommand(options: InitCommandOptions = {}): Promise<void> {
  const cwd = options.cwd ?? process.cwd();
  const globalConfigPath = options.globalConfigPath ?? GLOBAL_CONFIG_PATH;
  const globalSetsDir = options.globalSetsDir ?? GLOBAL_SETS_DIR;
  const availableAgents = (await readGlobalConfig(globalConfigPath)).agents;
  const availableSets = await listSetNames(globalSetsDir);
  const projectName = await (options.promptProjectName ?? defaultPromptProjectName)();
  const setName = await (options.promptSetName ?? defaultPromptSetName)(availableSets);
  const selectedAgents = await (options.promptAgents ?? defaultPromptAgents)(availableAgents);
  const selectedSkills = setName
    ? await readSetSkills(path.join(globalSetsDir, `${setName}.toml`))
    : [];

  await writeProjectConfig(path.join(cwd, PROJECT_CONFIG_FILENAME), {
    project: { name: projectName },
    skills: selectedSkills,
  });
  await writeLocalAgents(
    path.join(cwd, SKILLSET_DIRNAME, LOCAL_AGENTS_FILENAME),
    selectedAgents.map<LocalAgentSelection>((name) => ({ name })),
  );
  await ensureGitignoreEntry(path.join(cwd, ".gitignore"), LOCAL_AGENTS_GITIGNORE_ENTRY);
}

async function defaultPromptProjectName(): Promise<string> {
  return input({
    message: "Project name",
  });
}

async function defaultPromptSetName(availableSets: string[]): Promise<string | undefined> {
  if (availableSets.length === 0) {
    return undefined;
  }

  return select({
    message: "Initialize with an existing set?",
    choices: [
      { name: "Skip", value: undefined },
      ...availableSets.map((setName) => ({ name: setName, value: setName })),
    ],
  });
}

async function defaultPromptAgents(agents: AgentConfig[]): Promise<string[]> {
  return checkbox({
    message: "Which agents do you use?",
    choices: agents.map((agent) => ({
      name: `${agent.name} (${agent.skills_dir})`,
      value: agent.name,
      checked: agent.name === "claude",
    })),
    required: true,
  });
}

async function listSetNames(globalSetsDir: string): Promise<string[]> {
  try {
    const entries = await fs.readdir(globalSetsDir);

    return entries
      .filter((entry) => entry.endsWith(".toml"))
      .map((entry) => entry.slice(0, -".toml".length))
      .sort();
  } catch {
    return [];
  }
}

async function readSetSkills(filePath: string): Promise<SkillEntry[]> {
  return (await readSetConfig(filePath)).skills;
}

async function ensureGitignoreEntry(filePath: string, entry: string): Promise<void> {
  let content = "";

  try {
    content = await fs.readFile(filePath, "utf8");
  } catch {
    content = "";
  }

  const lines = content === "" ? [] : content.split("\n").filter((line) => line !== "");

  if (lines.includes(entry)) {
    await fs.writeFile(filePath, `${lines.join("\n")}\n`, "utf8");
    return;
  }

  lines.push(entry);
  await fs.writeFile(filePath, `${lines.join("\n")}\n`, "utf8");
}
