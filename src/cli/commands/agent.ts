import { Command } from "commander";

import { GLOBAL_CONFIG_PATH } from "../../constants.js";
import { readGlobalConfig, writeGlobalConfig } from "../../core/config.js";
import type { AgentConfig } from "../../types/index.js";

export interface AgentListCommandOptions {
  globalConfigPath?: string;
}

export interface AgentAddCommandOptions {
  name: string;
  dir?: string;
  globalConfigPath?: string;
}

export function createAgentCommand(): Command {
  return new Command("agent")
    .description("Inspect and manage global agent mappings")
    .addCommand(
      new Command("list").action(async () => {
        for (const agent of await runAgentListCommand()) {
          console.log(`${agent.name}\t${agent.skills_dir}`);
        }
      }),
    )
    .addCommand(
      new Command("add")
        .argument("<name>")
        .argument("[dir]")
        .action(async (name: string, dir?: string) => {
          await runAgentAddCommand({ name, dir });
        }),
    );
}

export async function runAgentListCommand(
  options: AgentListCommandOptions = {},
): Promise<AgentConfig[]> {
  return (await readGlobalConfig(options.globalConfigPath ?? GLOBAL_CONFIG_PATH)).agents;
}

export async function runAgentAddCommand(
  options: AgentAddCommandOptions,
): Promise<void> {
  const globalConfigPath = options.globalConfigPath ?? GLOBAL_CONFIG_PATH;
  const globalConfig = await readGlobalConfig(globalConfigPath);
  const nextAgent: AgentConfig = {
    name: options.name,
    skills_dir: options.dir ?? `.${options.name}/skills`,
  };

  await writeGlobalConfig(globalConfigPath, {
    agents: upsertAgent(globalConfig.agents, nextAgent),
  });
}

function upsertAgent(agents: AgentConfig[], nextAgent: AgentConfig): AgentConfig[] {
  const index = agents.findIndex((agent) => agent.name === nextAgent.name);

  if (index === -1) {
    return [...agents, nextAgent];
  }

  const nextAgents = [...agents];
  nextAgents[index] = nextAgent;
  return nextAgents;
}
