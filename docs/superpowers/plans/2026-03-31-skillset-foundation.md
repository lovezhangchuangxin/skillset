# Skillset Foundation Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the TypeScript project scaffold and the shared foundations for parsing sources, reading and writing config files, and managing lock data so later plans can focus on provider, store, and CLI behavior.

**Architecture:** Keep CLI wiring thin and push reusable behavior into `src/core` and `src/utils`. The foundation layer should be fully testable without network access: config, parsing, hashing, and filesystem behavior are all covered by unit tests running against temporary directories.

**Tech Stack:** TypeScript (strict), Node.js, pnpm, Commander.js, smol-toml, Vitest, tsdown

---

## File Structure

| File | Responsibility |
|------|----------------|
| `package.json` | Project metadata, scripts, runtime and dev dependencies |
| `tsconfig.json` | Strict TypeScript compiler settings |
| `vitest.config.ts` | Test runner config for unit and integration suites |
| `tsdown.config.ts` | CLI build output config |
| `src/cli/index.ts` | CLI entry stub that later command plans will extend |
| `src/types/index.ts` | Shared type definitions for config, lock, provider, and set data |
| `src/constants.ts` | Built-in agent mappings and canonical filenames/paths |
| `src/utils/parse-source.ts` | Parse raw source strings and derive default skill names |
| `src/utils/fs.ts` | Small filesystem helpers used by config, store, and linker modules |
| `src/utils/hash.ts` | SHA-256 helpers for strings and files |
| `src/core/config.ts` | Read/write project config, global config, local agent selection, and set files |
| `src/core/lock.ts` | Read/write and mutate `.skillset/lock.toml` |
| `tests/unit/constants.test.ts` | Guard built-in constants and path defaults |
| `tests/unit/utils/parse-source.test.ts` | Source parsing and default naming coverage |
| `tests/unit/utils/fs.test.ts` | Filesystem helper coverage against temp directories |
| `tests/unit/utils/hash.test.ts` | Hash helper coverage |
| `tests/unit/core/config.test.ts` | Config and set file read/write coverage |
| `tests/unit/core/lock.test.ts` | Lock file read/write coverage |

---

### Task 1: Scaffold the TypeScript CLI Workspace

**Files:**
- Create: `package.json`
- Create: `tsconfig.json`
- Create: `vitest.config.ts`
- Create: `tsdown.config.ts`
- Create: `src/cli/index.ts`

- [ ] **Step 1: Create the package manifest**

Write `package.json` with:

```json
{
  "name": "@keqing7/skillset",
  "version": "0.1.0",
  "description": "Multi-agent skill package manager CLI",
  "type": "module",
  "bin": {
    "skillset": "./dist/index.mjs"
  },
  "scripts": {
    "build": "tsdown",
    "test": "vitest run",
    "test:watch": "vitest",
    "typecheck": "tsc --noEmit"
  },
  "publishConfig": {
    "access": "public"
  },
  "engines": {
    "node": ">=20.0.0"
  }
}
```

- [ ] **Step 2: Install the baseline dependencies**

Run: `pnpm add commander smol-toml @inquirer/prompts`

Run: `pnpm add -D typescript vitest tsdown @types/node`

Expected: `pnpm-lock.yaml` exists and both commands finish without error.

- [ ] **Step 3: Add compiler and test configuration**

Write `tsconfig.json`, `vitest.config.ts`, and `tsdown.config.ts` so that:

- source root is `src`
- tests live under `tests`
- build output is `dist`
- CLI build entry is `src/cli/index.ts`

Use this `tsdown` entry shape:

```ts
import { defineConfig } from "tsdown";

export default defineConfig({
  entry: ["src/cli/index.ts"],
  format: "esm",
  dts: true,
  clean: true,
  banner: {
    js: "#!/usr/bin/env node",
  },
});
```

- [ ] **Step 4: Create the CLI placeholder**

Write `src/cli/index.ts` with a safe placeholder:

```ts
export async function main(): Promise<void> {
  throw new Error("CLI commands are not implemented yet.");
}
```

Do not wire Commander in this plan yet. Later CLI plans will replace the placeholder.

- [ ] **Step 5: Verify the scaffold**

Run: `pnpm typecheck`

Expected: PASS

Run: `pnpm test`

Expected: PASS with zero tests collected or a message equivalent to no tests found.

- [ ] **Step 6: Commit**

```bash
git add package.json pnpm-lock.yaml tsconfig.json vitest.config.ts tsdown.config.ts src/cli/index.ts
git commit -m "chore: scaffold TypeScript CLI workspace"
```

---

### Task 2: Add Shared Types and Constants

**Files:**
- Create: `src/types/index.ts`
- Create: `src/constants.ts`
- Create: `tests/unit/constants.test.ts`

- [ ] **Step 1: Write the failing constants test**

Create `tests/unit/constants.test.ts`:

```ts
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
```

- [ ] **Step 2: Run the test to confirm it fails**

Run: `pnpm test -- tests/unit/constants.test.ts`

Expected: FAIL because `src/constants.ts` does not exist yet.

- [ ] **Step 3: Implement shared types and constants**

Write `src/types/index.ts` with these exported types:

- `ProviderType`
- `SkillSource`
- `SkillEntry`
- `LockEntry`
- `AgentConfig`
- `ProjectConfig`
- `GlobalConfig`
- `LocalAgentSelection`
- `SetConfig`
- `Provider`

Write `src/constants.ts` with:

- `BUILTIN_AGENTS`
- `PROJECT_CONFIG_FILENAME`
- `SKILLSET_DIRNAME`
- `LOCK_FILENAME`
- `LOCAL_AGENTS_FILENAME`
- `GLOBAL_CONFIG_DIR`
- `GLOBAL_CONFIG_PATH`
- `GLOBAL_SETS_DIR`
- `GLOBAL_STORE_DIR`

Use `os.homedir()` and `node:path` to construct global paths.

- [ ] **Step 4: Re-run verification**

Run: `pnpm test -- tests/unit/constants.test.ts`

Expected: PASS

Run: `pnpm typecheck`

Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/types/index.ts src/constants.ts tests/unit/constants.test.ts
git commit -m "feat: add shared types and constants"
```

---

### Task 3: Implement Source Parsing and Default Name Derivation

**Files:**
- Create: `src/utils/parse-source.ts`
- Create: `tests/unit/utils/parse-source.test.ts`

- [ ] **Step 1: Write the failing parser tests**

Create `tests/unit/utils/parse-source.test.ts` that covers:

- `git+https://github.com/user/skill-react.git`
- `git+https://github.com/user/skill-react.git#v1.2.0`
- `github:user/skill-react`
- `github:user/skill-react#release`
- `https://example.com/skills/react.tar.gz`
- `file:///tmp/skill-react`
- `./local-skill`
- `../shared/skill`
- `/absolute/path/to/skill`
- invalid empty string

Also add `deriveSkillName` assertions:

```ts
expect(deriveSkillName("github:user/skill-react")).toBe("skill-react");
expect(deriveSkillName("https://example.com/react.tar.gz")).toBe("react");
expect(deriveSkillName("./skills/ui-patterns")).toBe("ui-patterns");
```

- [ ] **Step 2: Run the parser suite**

Run: `pnpm test -- tests/unit/utils/parse-source.test.ts`

Expected: FAIL because the parser module does not exist yet.

- [ ] **Step 3: Implement the parser**

Write `src/utils/parse-source.ts` with:

- `parseSource(raw: string): SkillSource`
- `deriveSkillName(raw: string): string`

Rules:

- `git+https://...[#ref]` -> `type: "git"`, default `ref: "main"`
- `github:user/repo[#ref]` -> convert to `https://github.com/user/repo.git`
- `https://...` and `http://...` -> `type: "http"`, `ref: "latest"`
- `file://...`, `./...`, `../...`, and absolute paths -> `type: "local"`, `ref: "latest"`
- trim whitespace before parsing
- throw a clear error for unsupported or empty sources
- strip `.git`, `.tar.gz`, and `.tgz` when deriving the default name

- [ ] **Step 4: Re-run verification**

Run: `pnpm test -- tests/unit/utils/parse-source.test.ts`

Expected: PASS

Run: `pnpm typecheck`

Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/utils/parse-source.ts tests/unit/utils/parse-source.test.ts
git commit -m "feat: add source parsing helpers"
```

---

### Task 4: Add Filesystem and Hash Utilities

**Files:**
- Create: `src/utils/fs.ts`
- Create: `src/utils/hash.ts`
- Create: `tests/unit/utils/fs.test.ts`
- Create: `tests/unit/utils/hash.test.ts`

- [ ] **Step 1: Write the failing utility tests**

Create `tests/unit/utils/fs.test.ts` covering:

- `ensureDir`
- `ensureParentDir`
- `pathExists`
- `isDirectory`
- `isSymlink`
- `removePath`
- `copyDirectory`

Use temporary directories from `node:os`.

Create `tests/unit/utils/hash.test.ts` covering:

- `sha256Text("hello world")`
- `sha256File()` against a temp file
- matching hex length and lowercase output

- [ ] **Step 2: Run the failing suites**

Run: `pnpm test -- tests/unit/utils/fs.test.ts tests/unit/utils/hash.test.ts`

Expected: FAIL because the utility modules do not exist yet.

- [ ] **Step 3: Implement the utilities**

Write `src/utils/fs.ts` with these exports:

- `ensureDir(path: string): Promise<void>`
- `ensureParentDir(path: string): Promise<void>`
- `pathExists(path: string): Promise<boolean>`
- `isDirectory(path: string): Promise<boolean>`
- `isSymlink(path: string): Promise<boolean>`
- `removePath(path: string): Promise<void>`
- `copyDirectory(source: string, target: string): Promise<void>`

Write `src/utils/hash.ts` with:

- `sha256Text(value: string): string`
- `sha256File(path: string): Promise<string>`

Implementation rules:

- use `node:fs/promises`
- keep helpers small and side-effect free
- `removePath` must be idempotent
- `copyDirectory` should preserve nested files recursively

- [ ] **Step 4: Re-run verification**

Run: `pnpm test -- tests/unit/utils/fs.test.ts tests/unit/utils/hash.test.ts`

Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/utils/fs.ts src/utils/hash.ts tests/unit/utils/fs.test.ts tests/unit/utils/hash.test.ts
git commit -m "feat: add filesystem and hash utilities"
```

---

### Task 5: Implement Config and Set File IO

**Files:**
- Create: `src/core/config.ts`
- Create: `tests/unit/core/config.test.ts`

- [ ] **Step 1: Write the failing config tests**

Create `tests/unit/core/config.test.ts` covering:

- `readProjectConfig` / `writeProjectConfig`
- `readGlobalConfig` / `writeGlobalConfig`
- `readLocalAgents` / `writeLocalAgents`
- `readSetConfig` / `writeSetConfig`
- `resolveAgents`

Make the tests assert these behaviors:

- missing project config throws a helpful error
- missing global config falls back to `BUILTIN_AGENTS`
- missing local agents file returns `[]`
- set files round-trip `[set]` and `[[skills]]`
- local agent selection filters the global agent list by name only

- [ ] **Step 2: Run the failing suite**

Run: `pnpm test -- tests/unit/core/config.test.ts`

Expected: FAIL because `src/core/config.ts` does not exist yet.

- [ ] **Step 3: Implement the config helpers**

Write `src/core/config.ts` with these exports:

- `readProjectConfig(filePath: string): Promise<ProjectConfig>`
- `writeProjectConfig(filePath: string, config: ProjectConfig): Promise<void>`
- `readGlobalConfig(filePath = GLOBAL_CONFIG_PATH): Promise<GlobalConfig>`
- `writeGlobalConfig(filePath: string, config: GlobalConfig): Promise<void>`
- `readLocalAgents(filePath: string): Promise<LocalAgentSelection[]>`
- `writeLocalAgents(filePath: string, agents: LocalAgentSelection[]): Promise<void>`
- `readSetConfig(filePath: string): Promise<SetConfig>`
- `writeSetConfig(filePath: string, config: SetConfig): Promise<void>`
- `resolveAgents(globalAgents: AgentConfig[], localSelection: LocalAgentSelection[]): AgentConfig[]`

Implementation notes:

- use `smol-toml` for parse and stringify
- normalize missing `skills` arrays to `[]`
- ensure parent directories before writes
- keep file-path defaults in `src/constants.ts`, not hard-coded in the module

- [ ] **Step 4: Re-run verification**

Run: `pnpm test -- tests/unit/core/config.test.ts`

Expected: PASS

Run: `pnpm typecheck`

Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/core/config.ts tests/unit/core/config.test.ts
git commit -m "feat: add config and set file helpers"
```

---

### Task 6: Implement Lock File IO

**Files:**
- Create: `src/core/lock.ts`
- Create: `tests/unit/core/lock.test.ts`

- [ ] **Step 1: Write the failing lock tests**

Create `tests/unit/core/lock.test.ts` covering:

- empty write/read round-trip
- multiple lock entries round-trip
- missing lock file returns `[]`
- `upsertLockEntry` replaces by `name`
- `removeLockEntry` removes by `name`

- [ ] **Step 2: Run the failing suite**

Run: `pnpm test -- tests/unit/core/lock.test.ts`

Expected: FAIL because `src/core/lock.ts` does not exist yet.

- [ ] **Step 3: Implement the lock helpers**

Write `src/core/lock.ts` with:

- `readLockFile(filePath: string): Promise<LockEntry[]>`
- `writeLockFile(filePath: string, entries: LockEntry[]): Promise<void>`
- `upsertLockEntry(entries: LockEntry[], entry: LockEntry): LockEntry[]`
- `removeLockEntry(entries: LockEntry[], name: string): LockEntry[]`

Implementation notes:

- serialize under `[[locks]]`
- preserve entry order except when replacing an existing item
- normalize absent `integrity` fields instead of writing empty strings

- [ ] **Step 4: Re-run verification**

Run: `pnpm test -- tests/unit/core/lock.test.ts`

Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/core/lock.ts tests/unit/core/lock.test.ts
git commit -m "feat: add lock file helpers"
```

---

### Task 7: Final Foundation Verification

**Files:**
- Verify: `package.json`
- Verify: `src/**`
- Verify: `tests/unit/**`

- [ ] **Step 1: Run the full unit suite**

Run: `pnpm test`

Expected: PASS

- [ ] **Step 2: Run typecheck**

Run: `pnpm typecheck`

Expected: PASS

- [ ] **Step 3: Run the build**

Run: `pnpm build`

Expected: PASS and `dist/cli/index.js` exists.

- [ ] **Step 4: Commit the verification-safe foundation state**

```bash
git add .
git commit -m "chore: finish skillset foundation layer"
```
