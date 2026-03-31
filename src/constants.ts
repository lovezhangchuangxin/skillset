import os from "node:os";
import path from "node:path";

import type { AgentConfig } from "./types/index.js";

export const PROJECT_CONFIG_FILENAME = "skillset.toml";
export const SKILLSET_DIRNAME = ".skillset";
export const LOCK_FILENAME = "lock.toml";
export const LOCAL_AGENTS_FILENAME = "agents.local.toml";

export const GLOBAL_CONFIG_DIR = path.join(os.homedir(), ".skillset");
export const GLOBAL_CONFIG_PATH = path.join(GLOBAL_CONFIG_DIR, "config.toml");
export const GLOBAL_SETS_DIR = path.join(GLOBAL_CONFIG_DIR, "sets");
export const GLOBAL_STORE_DIR = path.join(GLOBAL_CONFIG_DIR, "store");

export const BUILTIN_AGENTS: AgentConfig[] = [
  { name: "claude", skills_dir: ".claude/skills" },
  { name: "codex", skills_dir: ".codex/skills" },
  { name: "gemini", skills_dir: ".gemini/skills" },
];
