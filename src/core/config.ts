import fs from "node:fs/promises";

import { parse, stringify } from "smol-toml";

import {
  BUILTIN_AGENTS,
  GLOBAL_CONFIG_PATH,
} from "../constants.js";
import { ensureParentDir, pathExists } from "../utils/fs.js";
import type {
  AgentConfig,
  GlobalConfig,
  LocalAgentSelection,
  ProjectConfig,
  SetConfig,
  SkillEntry,
} from "../types/index.js";

export async function readProjectConfig(filePath: string): Promise<ProjectConfig> {
  if (!(await pathExists(filePath))) {
    throw new Error(`Project config not found: ${filePath}`);
  }

  const document = parse(await fs.readFile(filePath, "utf8")) as Record<
    string,
    unknown
  >;

  return {
    project: {
      name: readProjectName(document.project),
    },
    skills: readSkillEntries(document.skills),
  };
}

export async function writeProjectConfig(
  filePath: string,
  config: ProjectConfig,
): Promise<void> {
  await writeToml(filePath, {
    project: { name: config.project.name },
    skills: config.skills.map(copySkillEntry),
  });
}

export async function readGlobalConfig(
  filePath = GLOBAL_CONFIG_PATH,
): Promise<GlobalConfig> {
  if (!(await pathExists(filePath))) {
    return { agents: BUILTIN_AGENTS };
  }

  const document = parse(await fs.readFile(filePath, "utf8")) as Record<
    string,
    unknown
  >;

  return {
    agents: readAgentConfigs(document.agents) ?? BUILTIN_AGENTS,
  };
}

export async function writeGlobalConfig(
  filePath: string,
  config: GlobalConfig,
): Promise<void> {
  await writeToml(filePath, {
    agents: config.agents.map(copyAgentConfig),
  });
}

export async function readLocalAgents(
  filePath: string,
): Promise<LocalAgentSelection[]> {
  if (!(await pathExists(filePath))) {
    return [];
  }

  const document = parse(await fs.readFile(filePath, "utf8")) as Record<
    string,
    unknown
  >;

  return readLocalAgentSelections(document.agents);
}

export async function writeLocalAgents(
  filePath: string,
  agents: LocalAgentSelection[],
): Promise<void> {
  await writeToml(filePath, {
    agents: agents.map((agent) => ({ name: agent.name })),
  });
}

export async function readSetConfig(filePath: string): Promise<SetConfig> {
  if (!(await pathExists(filePath))) {
    throw new Error(`Set config not found: ${filePath}`);
  }

  const document = parse(await fs.readFile(filePath, "utf8")) as Record<
    string,
    unknown
  >;
  const set = asRecord(document.set);

  return {
    set: {
      name: String(set?.name ?? ""),
      description: String(set?.description ?? ""),
    },
    skills: readSkillEntries(document.skills),
  };
}

export async function writeSetConfig(
  filePath: string,
  config: SetConfig,
): Promise<void> {
  await writeToml(filePath, {
    set: {
      name: config.set.name,
      description: config.set.description,
    },
    skills: config.skills.map(copySkillEntry),
  });
}

export function resolveAgents(
  globalAgents: AgentConfig[],
  localSelection: LocalAgentSelection[],
): AgentConfig[] {
  if (localSelection.length === 0) {
    return globalAgents;
  }

  const selectedNames = new Set(localSelection.map((agent) => agent.name));
  return globalAgents.filter((agent) => selectedNames.has(agent.name));
}

async function writeToml(
  filePath: string,
  document: Record<string, unknown>,
): Promise<void> {
  await ensureParentDir(filePath);
  await fs.writeFile(filePath, stringify(document), "utf8");
}

function readProjectName(value: unknown): string {
  const project = asRecord(value);
  return String(project?.name ?? "");
}

function readSkillEntries(value: unknown): SkillEntry[] {
  if (!Array.isArray(value)) {
    return [];
  }

  return value.map((entry) => {
    const skill = asRecord(entry);

    return {
      name: String(skill?.name ?? ""),
      source: String(skill?.source ?? ""),
      ref: String(skill?.ref ?? ""),
    };
  });
}

function readAgentConfigs(value: unknown): AgentConfig[] | undefined {
  if (!Array.isArray(value)) {
    return undefined;
  }

  return value.map((entry) => {
    const agent = asRecord(entry);

    return {
      name: String(agent?.name ?? ""),
      skills_dir: String(agent?.skills_dir ?? ""),
    };
  });
}

function readLocalAgentSelections(value: unknown): LocalAgentSelection[] {
  if (!Array.isArray(value)) {
    return [];
  }

  return value.map((entry) => {
    const agent = asRecord(entry);
    return { name: String(agent?.name ?? "") };
  });
}

function copySkillEntry(entry: SkillEntry): SkillEntry {
  return {
    name: entry.name,
    source: entry.source,
    ref: entry.ref,
  };
}

function copyAgentConfig(entry: AgentConfig): AgentConfig {
  return {
    name: entry.name,
    skills_dir: entry.skills_dir,
  };
}

function asRecord(value: unknown): Record<string, unknown> | undefined {
  if (value === null || typeof value !== "object" || Array.isArray(value)) {
    return undefined;
  }

  return value as Record<string, unknown>;
}
