import { describe, expect, it } from "vitest";
import {
  BUILTIN_AGENTS,
  PROJECT_CONFIG_FILENAME,
  SKILLSET_DIRNAME,
  LOCK_FILENAME,
  LOCAL_AGENTS_FILENAME,
} from "../../src/constants.js";

describe("constants", () => {
  it("defines the built-in agents in spec order", () => {
    expect(BUILTIN_AGENTS.map((agent) => agent.name)).toEqual([
      "claude",
      "codex",
      "gemini",
    ]);
  });

  it("defines canonical project file names", () => {
    expect(PROJECT_CONFIG_FILENAME).toBe("skillset.toml");
    expect(SKILLSET_DIRNAME).toBe(".skillset");
    expect(LOCK_FILENAME).toBe("lock.toml");
    expect(LOCAL_AGENTS_FILENAME).toBe("agents.local.toml");
  });
});
