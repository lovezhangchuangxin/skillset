import { Command } from "commander";
import { pathToFileURL } from "node:url";

import { createAddCommand } from "./commands/add.js";
import { createInitCommand } from "./commands/init.js";
import { createInstallCommand } from "./commands/install.js";
import { createListCommand } from "./commands/list.js";
import { createRemoveCommand } from "./commands/remove.js";

export function buildProgram(): Command {
  return new Command()
    .name("skillset")
    .description("Multi-agent skill package manager CLI")
    .addCommand(createInitCommand())
    .addCommand(createAddCommand())
    .addCommand(createRemoveCommand())
    .addCommand(createInstallCommand())
    .addCommand(createListCommand());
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
