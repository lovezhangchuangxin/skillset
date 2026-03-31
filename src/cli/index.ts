import { Command } from "commander";
import { pathToFileURL } from "node:url";

import { createAddCommand } from "./commands/add.js";
import { createAgentCommand } from "./commands/agent.js";
import { createApplyCommand } from "./commands/apply.js";
import { createInitCommand } from "./commands/init.js";
import { createInstallCommand } from "./commands/install.js";
import { createListCommand } from "./commands/list.js";
import { createRemoveCommand } from "./commands/remove.js";
import { createSetCommand } from "./commands/set.js";
import { createStoreCommand } from "./commands/store.js";

export function buildProgram(): Command {
  return new Command()
    .name("skillset")
    .description("Multi-agent skill package manager CLI")
    .addCommand(createInitCommand())
    .addCommand(createAddCommand())
    .addCommand(createRemoveCommand())
    .addCommand(createInstallCommand())
    .addCommand(createListCommand())
    .addCommand(createApplyCommand())
    .addCommand(createSetCommand())
    .addCommand(createStoreCommand())
    .addCommand(createAgentCommand());
}

export async function main(argv = process.argv): Promise<void> {
  await buildProgram().parseAsync(argv);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  void main().catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  });
}
