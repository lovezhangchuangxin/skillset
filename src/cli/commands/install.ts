import { Command } from "commander";

export function createInstallCommand(): Command {
  return new Command("install")
    .description("Install all configured skills into the current project")
    .action(async () => {
      throw new Error("The install command is not implemented yet.");
    });
}
