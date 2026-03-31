import { Command } from "commander";

export function createListCommand(): Command {
  return new Command("list")
    .description("List configured skills for the current project")
    .action(async () => {
      throw new Error("The list command is not implemented yet.");
    });
}
