# Skillset CLI Management Commands Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Complete the V1 management surface with `apply`, `set`, `store`, and `agent` commands, then close with a regression pass over the full CLI.

**Architecture:** Reuse the foundation config helpers and keep each command family isolated in its own module. Set and agent commands modify global files under `~/.skillset`, while `apply` modifies the current project's `skillset.toml` only. Store commands should be read-mostly wrappers over `src/core/store.ts`.

**Tech Stack:** TypeScript (strict), Node.js, pnpm, Commander.js, @inquirer/prompts, Vitest

---

## File Structure

| File | Responsibility |
|------|----------------|
| `src/cli/commands/apply.ts` | Apply a named set into project config |
| `src/cli/commands/set.ts` | `set create/list/add/remove` command group |
| `src/cli/commands/store.ts` | `store ls/prune` command group |
| `src/cli/commands/agent.ts` | `agent list/add` command group |
| `tests/integration/cli/apply.test.ts` | Apply command coverage |
| `tests/integration/cli/set.test.ts` | Set command coverage |
| `tests/integration/cli/store.test.ts` | Store command coverage |
| `tests/integration/cli/agent.test.ts` | Agent command coverage |
| `tests/integration/cli/v1-regression.test.ts` | Full V1 workflow smoke coverage |

---

### Task 1: Implement `skillset apply`

**Files:**
- Create: `src/cli/commands/apply.ts`
- Create: `tests/integration/cli/apply.test.ts`

- [ ] **Step 1: Write the failing apply tests**

Create `tests/integration/cli/apply.test.ts` covering:

- missing set name produces a helpful error
- applying an existing set appends only missing skills
- existing project skills are preserved
- apply does not automatically install or link skills

- [ ] **Step 2: Run the failing suite**

Run: `pnpm test -- tests/integration/cli/apply.test.ts`

Expected: FAIL because the command does not exist yet.

- [ ] **Step 3: Implement the command**

Write `src/cli/commands/apply.ts` so that it:

- reads `~/.skillset/sets/<name>.toml`
- merges `[[skills]]` into the current project config by skill name
- writes the updated `skillset.toml`
- prints a follow-up hint telling the user to run `skillset install`

- [ ] **Step 4: Re-run verification**

Run: `pnpm test -- tests/integration/cli/apply.test.ts`

Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/cli/commands/apply.ts tests/integration/cli/apply.test.ts
git commit -m "feat: add apply command"
```

---

### Task 2: Implement the `set` Command Group

**Files:**
- Create: `src/cli/commands/set.ts`
- Create: `tests/integration/cli/set.test.ts`

- [ ] **Step 1: Write the failing set tests**

Create `tests/integration/cli/set.test.ts` covering:

- `set create <name>`
- `set list`
- `set add <set-name> <source>`
- `set remove <set-name> <name>`

Make the tests assert:

- new set files are created under `GLOBAL_SETS_DIR`
- `set add` derives a default name unless `--name` is given
- `set remove` removes only the matching skill entry

- [ ] **Step 2: Run the failing suite**

Run: `pnpm test -- tests/integration/cli/set.test.ts`

Expected: FAIL because the command group does not exist yet.

- [ ] **Step 3: Implement the command group**

Write `src/cli/commands/set.ts` with subcommands:

- `create`
- `list`
- `add`
- `remove`

Reuse `parseSource`, `deriveSkillName`, `readSetConfig`, and `writeSetConfig`.

- [ ] **Step 4: Re-run verification**

Run: `pnpm test -- tests/integration/cli/set.test.ts`

Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/cli/commands/set.ts tests/integration/cli/set.test.ts
git commit -m "feat: add set command group"
```

---

### Task 3: Implement the `store` Command Group

**Files:**
- Create: `src/cli/commands/store.ts`
- Create: `tests/integration/cli/store.test.ts`

- [ ] **Step 1: Write the failing store tests**

Create `tests/integration/cli/store.test.ts` covering:

- `store ls` shows current store entries
- `store prune` removes entries not referenced by any project fixture
- `store prune` preserves referenced entries

- [ ] **Step 2: Run the failing suite**

Run: `pnpm test -- tests/integration/cli/store.test.ts`

Expected: FAIL because the command group does not exist yet.

- [ ] **Step 3: Implement the command group**

Write `src/cli/commands/store.ts` with:

- `ls`
- `prune`

Implementation note:

- make pruning logic explicit in `src/core/store.ts` if the foundation helper is still read-only

- [ ] **Step 4: Re-run verification**

Run: `pnpm test -- tests/integration/cli/store.test.ts`

Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/cli/commands/store.ts tests/integration/cli/store.test.ts
git commit -m "feat: add store command group"
```

---

### Task 4: Implement the `agent` Command Group

**Files:**
- Create: `src/cli/commands/agent.ts`
- Create: `tests/integration/cli/agent.test.ts`

- [ ] **Step 1: Write the failing agent tests**

Create `tests/integration/cli/agent.test.ts` covering:

- `agent list`
- `agent add <name> [dir]`
- persisting new agents to `~/.skillset/config.toml`
- keeping existing built-in agents when adding custom agents

- [ ] **Step 2: Run the failing suite**

Run: `pnpm test -- tests/integration/cli/agent.test.ts`

Expected: FAIL because the command group does not exist yet.

- [ ] **Step 3: Implement the command group**

Write `src/cli/commands/agent.ts` with:

- `list`
- `add`

Behavior:

- `list` prints effective agents from global config or built-ins
- `add` appends a new custom mapping, defaulting `dir` to `.<name>/skills` when omitted

- [ ] **Step 4: Re-run verification**

Run: `pnpm test -- tests/integration/cli/agent.test.ts`

Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/cli/commands/agent.ts tests/integration/cli/agent.test.ts
git commit -m "feat: add agent command group"
```

---

### Task 5: Run the Full V1 Regression Pass

**Files:**
- Create: `tests/integration/cli/v1-regression.test.ts`

- [ ] **Step 1: Write the failing regression test**

Create `tests/integration/cli/v1-regression.test.ts` that exercises this happy path:

1. `skillset init`
2. `skillset set create frontend`
3. `skillset set add frontend ./fixtures/react-skill`
4. `skillset apply frontend`
5. `skillset install`
6. `skillset list`
7. `skillset remove react-skill`

- [ ] **Step 2: Run the failing regression test**

Run: `pnpm test -- tests/integration/cli/v1-regression.test.ts`

Expected: FAIL until all command families are wired together.

- [ ] **Step 3: Fix remaining integration issues**

Make only the minimal changes needed across CLI and core modules to satisfy the end-to-end flow. Keep fixes surgical and covered by the regression test.

- [ ] **Step 4: Re-run full verification**

Run: `pnpm test`

Expected: PASS

Run: `pnpm typecheck`

Expected: PASS

Run: `pnpm build`

Expected: PASS

- [ ] **Step 5: Commit the V1-complete state**

```bash
git add .
git commit -m "chore: finish V1 management commands and regression coverage"
```
