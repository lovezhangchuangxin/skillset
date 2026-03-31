import path from "node:path";

import { Command } from "commander";

import {
  GLOBAL_CONFIG_PATH,
  PROJECT_CONFIG_FILENAME,
  SKILLSET_DIRNAME,
} from "../../constants.js";
import {
  readGlobalConfig,
  readLocalAgents,
  readProjectConfig,
  resolveAgents,
} from "../../core/config.js";
import { pathExists } from "../../utils/fs.js";

export interface ListCommandOptions {
  cwd?: string;
  globalConfigPath?: string;
}

export function createListCommand(): Command {
  return new Command("list")
    .description("List configured skills for the current project")
    .action(async () => {
      console.log(await runListCommand());
    });
}

export async function runListCommand(
  options: ListCommandOptions = {},
): Promise<string> {
  const cwd = options.cwd ?? process.cwd();
  const projectConfig = await readProjectConfig(path.join(cwd, PROJECT_CONFIG_FILENAME));

  if (projectConfig.skills.length === 0) {
    return "No skills configured.";
  }

  const globalAgents = (await readGlobalConfig(
    options.globalConfigPath ?? GLOBAL_CONFIG_PATH,
  )).agents;
  const localAgents = await readLocalAgents(
    path.join(cwd, SKILLSET_DIRNAME, "agents.local.toml"),
  );
  const resolvedAgents = resolveAgents(globalAgents, localAgents);
  const rows = await Promise.all(
    projectConfig.skills.map(async (skill) => {
      const status = await areSkillLinksPresent(cwd, resolvedAgents, skill.name)
        ? "linked"
        : "missing";

      return `${skill.name}\t${skill.ref}\t${status}\t${skill.source}`;
    }),
  );

  return ["name\tref\tstatus\tsource", ...rows].join("\n");
}

async function areSkillLinksPresent(
  projectRoot: string,
  agents: Array<{ skills_dir: string }>,
  skillName: string,
): Promise<boolean> {
  if (agents.length === 0) {
    return false;
  }

  for (const agent of agents) {
    if (!(await pathExists(path.join(projectRoot, agent.skills_dir, skillName)))) {
      return false;
    }
  }

  return true;
}
