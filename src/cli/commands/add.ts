import { Command } from "commander";

export function createAddCommand(): Command {
  return new Command("add")
    .description("Add a skill to the current project")
    .argument("<source>")
    .action(async () => {
      throw new Error("The add command is not implemented yet.");
    });
}
