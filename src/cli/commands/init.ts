import { Command } from "commander";

export function createInitCommand(): Command {
  return new Command("init")
    .description("Initialize skillset in the current project")
    .action(async () => {
      throw new Error("The init command is not implemented yet.");
    });
}
