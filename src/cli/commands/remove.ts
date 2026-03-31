import { Command } from "commander";

export function createRemoveCommand(): Command {
  return new Command("remove")
    .description("Remove a skill from the current project")
    .argument("<name>")
    .action(async () => {
      throw new Error("The remove command is not implemented yet.");
    });
}
