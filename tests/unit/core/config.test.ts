import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";

import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { BUILTIN_AGENTS } from "../../../src/constants.js";
import {
  readGlobalConfig,
  readLocalAgents,
  readProjectConfig,
  readSetConfig,
  resolveAgents,
  writeGlobalConfig,
  writeLocalAgents,
  writeProjectConfig,
  writeSetConfig,
} from "../../../src/core/config.js";
import type {
  GlobalConfig,
  LocalAgentSelection,
  ProjectConfig,
  SetConfig,
} from "../../../src/types/index.js";

let tempDir: string;

beforeEach(async () => {
  tempDir = await fs.mkdtemp(path.join(os.tmpdir(), "skillset-config-"));
});

afterEach(async () => {
  await fs.rm(tempDir, { recursive: true, force: true });
});

describe("project config", () => {
  it("writes and reads project config", async () => {
    const configPath = path.join(tempDir, "skillset.toml");
    const config: ProjectConfig = {
      project: { name: "demo" },
      skills: [
        {
          name: "frontend-react",
          source: "github:user/skill-react",
          ref: "main",
        },
      ],
    };

    await writeProjectConfig(configPath, config);

    await expect(readProjectConfig(configPath)).resolves.toEqual(config);
  });

  it("throws for a missing project config", async () => {
    await expect(readProjectConfig(path.join(tempDir, "missing.toml"))).rejects.toThrow(
      /project config/i,
    );
  });
});

describe("global config", () => {
  it("falls back to built-in agents when the config file is missing", async () => {
    await expect(readGlobalConfig(path.join(tempDir, "missing.toml"))).resolves.toEqual(
      {
        agents: BUILTIN_AGENTS,
      },
    );
  });

  it("writes and reads global config", async () => {
    const configPath = path.join(tempDir, "config.toml");
    const config: GlobalConfig = {
      agents: [
        ...BUILTIN_AGENTS,
        { name: "custom", skills_dir: ".custom/skills" },
      ],
    };

    await writeGlobalConfig(configPath, config);

    await expect(readGlobalConfig(configPath)).resolves.toEqual(config);
  });
});

describe("local agents", () => {
  it("returns an empty list when the file is missing", async () => {
    await expect(readLocalAgents(path.join(tempDir, "missing.toml"))).resolves.toEqual(
      [],
    );
  });

  it("writes and reads local agent selections", async () => {
    const filePath = path.join(tempDir, "agents.local.toml");
    const selections: LocalAgentSelection[] = [{ name: "claude" }];

    await writeLocalAgents(filePath, selections);

    await expect(readLocalAgents(filePath)).resolves.toEqual(selections);
  });
});

describe("set config", () => {
  it("writes and reads set config", async () => {
    const filePath = path.join(tempDir, "frontend.toml");
    const config: SetConfig = {
      set: {
        name: "frontend",
        description: "Frontend skills",
      },
      skills: [
        {
          name: "frontend-react",
          source: "github:user/skill-react",
          ref: "main",
        },
      ],
    };

    await writeSetConfig(filePath, config);

    await expect(readSetConfig(filePath)).resolves.toEqual(config);
  });
});

describe("resolveAgents", () => {
  it("returns all global agents when there is no local selection", () => {
    expect(resolveAgents(BUILTIN_AGENTS, [])).toEqual(BUILTIN_AGENTS);
  });

  it("filters global agents by the selected names", () => {
    expect(resolveAgents(BUILTIN_AGENTS, [{ name: "claude" }])).toEqual([
      BUILTIN_AGENTS[0],
    ]);
  });

  it("returns an empty list when nothing matches", () => {
    expect(resolveAgents(BUILTIN_AGENTS, [{ name: "missing" }])).toEqual([]);
  });
});
