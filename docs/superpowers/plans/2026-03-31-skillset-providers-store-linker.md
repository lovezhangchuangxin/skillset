# Skillset Providers, Store, and Linker Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Implement provider fetching, global store management, and project agent linking so a resolved skill can move from source string to on-disk store entry and then into each enabled agent directory.

**Architecture:** Keep provider-specific behavior isolated inside `src/providers`, and make `src/core/skill.ts` the orchestration layer that resolves a source, delegates fetch/resolve work to the provider, writes store data, and returns metadata for CLI commands. `src/core/linker.ts` should be independent from providers so linking can be tested with temp directories only.

**Tech Stack:** TypeScript (strict), Node.js, pnpm, Vitest, git CLI, built-in `fetch`, `tar`

---

## File Structure

| File | Responsibility |
|------|----------------|
| `src/providers/base.ts` | Provider registry and shared provider helpers |
| `src/providers/git.ts` | Resolve git refs and clone to a target directory |
| `src/providers/http.ts` | Download and extract HTTP tarball sources |
| `src/providers/local.ts` | Copy local directory sources into the store |
| `src/core/store.ts` | Compute store paths, list contents, and prune unused entries |
| `src/core/linker.ts` | Create/remove symlinks with copy fallback and conflict detection |
| `src/core/skill.ts` | End-to-end orchestration for resolve, fetch, store, and link operations |
| `tests/unit/providers/*.test.ts` | Provider behavior tests |
| `tests/unit/core/store.test.ts` | Store path and pruning tests |
| `tests/unit/core/linker.test.ts` | Linker behavior tests |
| `tests/integration/provider-store-linker.test.ts` | End-to-end local integration tests |

---

### Task 1: Add Provider Registry and Store Path Helpers

**Files:**
- Create: `src/providers/base.ts`
- Create: `src/core/store.ts`
- Create: `tests/unit/core/store.test.ts`

- [ ] **Step 1: Write the failing store tests**

Create `tests/unit/core/store.test.ts` covering:

- `getStorePath(name, ref)` joins under `GLOBAL_STORE_DIR`
- `sanitizeStoreRef("feature/x")` becomes a filesystem-safe segment
- `isSkillInStore(path)` detects populated directories
- `listStoredSkills()` returns `{ name, ref, path }[]`

- [ ] **Step 2: Run the failing suite**

Run: `pnpm test -- tests/unit/core/store.test.ts`

Expected: FAIL because store helpers do not exist yet.

- [ ] **Step 3: Implement provider registry and store helpers**

Write `src/providers/base.ts` with:

- `getProvider(source: SkillSource): Provider`
- `assertSupportedProviderType(type: ProviderType): void`

Write `src/core/store.ts` with:

- `sanitizeStoreRef(ref: string): string`
- `getStorePath(name: string, ref: string): string`
- `isSkillInStore(path: string): Promise<boolean>`
- `listStoredSkills(storeDir = GLOBAL_STORE_DIR): Promise<Array<{ name: string; ref: string; path: string }>>`
- `removeStoredSkill(name: string, ref: string): Promise<void>`

Implementation rules:

- keep store layout exactly `~/.skillset/store/<name>/<ref>/`
- use `sanitizeStoreRef` only for filesystem paths, not for logical refs stored in TOML

- [ ] **Step 4: Re-run verification**

Run: `pnpm test -- tests/unit/core/store.test.ts`

Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/providers/base.ts src/core/store.ts tests/unit/core/store.test.ts
git commit -m "feat: add provider registry and store helpers"
```

---

### Task 2: Implement the Local Provider

**Files:**
- Create: `src/providers/local.ts`
- Create: `tests/unit/providers/local.test.ts`

- [ ] **Step 1: Write the failing local provider tests**

Create `tests/unit/providers/local.test.ts` covering:

- `resolve()` returns `{ ref: "latest", resolved: <sha256> }`
- `fetch()` copies a local source directory into an empty destination
- nested files are preserved

- [ ] **Step 2: Run the failing suite**

Run: `pnpm test -- tests/unit/providers/local.test.ts`

Expected: FAIL because the local provider module does not exist yet.

- [ ] **Step 3: Implement the provider**

Write `src/providers/local.ts` with:

- `localProvider: Provider`

Behavior:

- accept `file://`, relative, and absolute local paths
- resolve `resolved` from a deterministic content hash of the source directory
- copy source contents into `dest`
- error if the source path does not exist or is not a directory

- [ ] **Step 4: Re-run verification**

Run: `pnpm test -- tests/unit/providers/local.test.ts`

Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/providers/local.ts tests/unit/providers/local.test.ts
git commit -m "feat: add local provider"
```

---

### Task 3: Implement the Git Provider

**Files:**
- Create: `src/providers/git.ts`
- Create: `tests/unit/providers/git.test.ts`

- [ ] **Step 1: Write the failing git provider tests**

Create `tests/unit/providers/git.test.ts` using a temporary local git repository fixture. Cover:

- resolving default ref `main`
- resolving explicit ref from the source string
- fetching repository contents into `dest`
- returning the exact commit hash as `resolved`

- [ ] **Step 2: Run the failing suite**

Run: `pnpm test -- tests/unit/providers/git.test.ts`

Expected: FAIL because the git provider module does not exist yet.

- [ ] **Step 3: Implement the provider**

Write `src/providers/git.ts` with:

- `gitProvider: Provider`

Implementation notes:

- use non-interactive `git` subprocesses only
- `resolve()` should call `git ls-remote` against the requested ref
- `fetch()` should clone into a temp directory and move the checked-out files into `dest`
- strip the nested `.git` directory from store contents

- [ ] **Step 4: Re-run verification**

Run: `pnpm test -- tests/unit/providers/git.test.ts`

Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/providers/git.ts tests/unit/providers/git.test.ts
git commit -m "feat: add git provider"
```

---

### Task 4: Implement the HTTP Provider

**Files:**
- Modify: `package.json`
- Create: `src/providers/http.ts`
- Create: `tests/unit/providers/http.test.ts`

- [ ] **Step 1: Add the extraction dependency**

Run: `pnpm add tar`

Expected: PASS and `package.json` plus `pnpm-lock.yaml` change.

- [ ] **Step 2: Write the failing HTTP provider tests**

Create `tests/unit/providers/http.test.ts` with a local HTTP server fixture that serves a `.tar.gz` file. Cover:

- download and extract archive contents into `dest`
- return `resolved` as a SHA-256 hash of the downloaded archive bytes
- reject non-200 responses

- [ ] **Step 3: Run the failing suite**

Run: `pnpm test -- tests/unit/providers/http.test.ts`

Expected: FAIL because the HTTP provider module does not exist yet.

- [ ] **Step 4: Implement the provider**

Write `src/providers/http.ts` with:

- `httpProvider: Provider`

Implementation rules:

- use built-in `fetch`
- download to a temp file first
- extract with `tar.x`
- support `.tar.gz` and `.tgz`
- error clearly on unsupported archive formats

- [ ] **Step 5: Re-run verification**

Run: `pnpm test -- tests/unit/providers/http.test.ts`

Expected: PASS

- [ ] **Step 6: Commit**

```bash
git add package.json pnpm-lock.yaml src/providers/http.ts tests/unit/providers/http.test.ts
git commit -m "feat: add http provider"
```

---

### Task 5: Implement Link Creation and Removal

**Files:**
- Create: `src/core/linker.ts`
- Create: `tests/unit/core/linker.test.ts`

- [ ] **Step 1: Write the failing linker tests**

Create `tests/unit/core/linker.test.ts` covering:

- creating a symlink under one agent skill directory
- removing an existing link
- falling back to recursive copy when symlink creation throws
- detecting a conflicting existing regular file or directory

- [ ] **Step 2: Run the failing suite**

Run: `pnpm test -- tests/unit/core/linker.test.ts`

Expected: FAIL because `src/core/linker.ts` does not exist yet.

- [ ] **Step 3: Implement the linker**

Write `src/core/linker.ts` with:

- `linkSkill(agentDir: string, skillName: string, storePath: string): Promise<"symlink" | "copy">`
- `unlinkSkill(agentDir: string, skillName: string): Promise<void>`
- `linkSkillAcrossAgents(agents: AgentConfig[], projectRoot: string, skillName: string, storePath: string): Promise<void>`

Implementation rules:

- target path is `<projectRoot>/<skills_dir>/<skillName>`
- if a conflicting non-link path already exists, throw a conflict error
- if symlink creation fails, copy the store directory instead and surface that fallback in the return value

- [ ] **Step 4: Re-run verification**

Run: `pnpm test -- tests/unit/core/linker.test.ts`

Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/core/linker.ts tests/unit/core/linker.test.ts
git commit -m "feat: add skill linker with copy fallback"
```

---

### Task 6: Implement End-to-End Skill Orchestration

**Files:**
- Create: `src/core/skill.ts`
- Create: `tests/integration/provider-store-linker.test.ts`

- [ ] **Step 1: Write the failing integration test**

Create `tests/integration/provider-store-linker.test.ts` that:

- creates a temp project root
- writes a temp local skill source
- resolves agents with `claude` and `codex`
- calls a single orchestration function
- asserts store contents exist
- asserts agent links exist in the project

- [ ] **Step 2: Run the failing integration test**

Run: `pnpm test -- tests/integration/provider-store-linker.test.ts`

Expected: FAIL because the orchestration module does not exist yet.

- [ ] **Step 3: Implement `src/core/skill.ts`**

Write these exports:

- `ensureSkillStored(entry: SkillEntry): Promise<{ storePath: string; lock: LockEntry }>`
- `installSkillLinks(projectRoot: string, agents: AgentConfig[], skillName: string, storePath: string): Promise<void>`
- `removeSkillLinks(projectRoot: string, agents: AgentConfig[], skillName: string): Promise<void>`

Behavior:

- parse source with `parseSource`
- choose provider with `getProvider`
- skip fetch when the exact store path already exists
- return a `LockEntry` with `resolved` and optional `integrity`

- [ ] **Step 4: Re-run verification**

Run: `pnpm test -- tests/integration/provider-store-linker.test.ts`

Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/core/skill.ts tests/integration/provider-store-linker.test.ts
git commit -m "feat: orchestrate provider, store, and linker flow"
```

---

### Task 7: Final Verification

- [ ] **Step 1: Run the full test suite**

Run: `pnpm test`

Expected: PASS

- [ ] **Step 2: Run typecheck**

Run: `pnpm typecheck`

Expected: PASS

- [ ] **Step 3: Run the build**

Run: `pnpm build`

Expected: PASS

- [ ] **Step 4: Commit the provider/store milestone**

```bash
git add .
git commit -m "chore: finish providers, store, and linker milestone"
```
