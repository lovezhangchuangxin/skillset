import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";

import { afterEach, beforeEach, describe, expect, it } from "vitest";

import {
  runSetAddCommand,
  runSetCreateCommand,
  runSetListCommand,
  runSetRemoveCommand,
} from "../../../src/cli/commands/set.js";
import { readSetConfig } from "../../../src/core/config.js";

let tempDir: string;

beforeEach(async () => {
  tempDir = await fs.mkdtemp(path.join(os.tmpdir(), "skillset-set-cli-"));
});

afterEach(async () => {
  await fs.rm(tempDir, { recursive: true, force: true });
});

describe("set command group", () => {
  it("creates and lists sets", async () => {
    const setsDir = path.join(tempDir, "sets");

    await runSetCreateCommand({
      name: "frontend",
      globalSetsDir: setsDir,
    });

    await expect(readSetConfig(path.join(setsDir, "frontend.toml"))).resolves.toEqual({
      set: {
        name: "frontend",
        description: "",
      },
      skills: [],
    });
    await expect(runSetListCommand({ globalSetsDir: setsDir })).resolves.toEqual([
      "frontend",
    ]);
  });

  it("adds skills with a derived default name and removes only the matching entry", async () => {
    const setsDir = path.join(tempDir, "sets");

    await runSetCreateCommand({
      name: "frontend",
      globalSetsDir: setsDir,
    });
    await runSetAddCommand({
      setName: "frontend",
      source: "github:user/skill-react",
      globalSetsDir: setsDir,
    });
    await runSetAddCommand({
      setName: "frontend",
      source: "github:user/skill-css",
      skillName: "css-patterns",
      globalSetsDir: setsDir,
    });

    await expect(readSetConfig(path.join(setsDir, "frontend.toml"))).resolves.toEqual({
      set: {
        name: "frontend",
        description: "",
      },
      skills: [
        {
          name: "skill-react",
          source: "github:user/skill-react",
          ref: "main",
        },
        {
          name: "css-patterns",
          source: "github:user/skill-css",
          ref: "main",
        },
      ],
    });

    await runSetRemoveCommand({
      setName: "frontend",
      skillName: "skill-react",
      globalSetsDir: setsDir,
    });

    await expect(readSetConfig(path.join(setsDir, "frontend.toml"))).resolves.toEqual({
      set: {
        name: "frontend",
        description: "",
      },
      skills: [
        {
          name: "css-patterns",
          source: "github:user/skill-css",
          ref: "main",
        },
      ],
    });
  });
});
