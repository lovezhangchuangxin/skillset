export type ProviderType = "git" | "http" | "local" | "registry";

export interface SkillSource {
  type: ProviderType;
  raw: string;
  url: string;
  ref: string;
}

export interface SkillEntry {
  name: string;
  source: string;
  ref: string;
}

export interface LockEntry extends SkillEntry {
  resolved: string;
  integrity?: string;
}

export interface AgentConfig {
  name: string;
  skills_dir: string;
}

export interface ProjectConfig {
  project: {
    name: string;
  };
  skills: SkillEntry[];
}

export interface GlobalConfig {
  agents: AgentConfig[];
}

export interface LocalAgentSelection {
  name: string;
}

export interface SetConfig {
  set: {
    name: string;
    description: string;
  };
  skills: SkillEntry[];
}

export interface Provider {
  type: ProviderType;
  fetch(source: SkillSource, dest: string): Promise<void>;
  resolve(source: SkillSource): Promise<{ ref: string; resolved: string }>;
}
