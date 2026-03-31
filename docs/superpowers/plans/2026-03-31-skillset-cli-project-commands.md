# Skillset CLI Project Commands Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Deliver the project-facing V1 CLI commands: `init`, `add`, `remove`, `install`, and `list`.

**Architecture:** Commander owns argument parsing and help output, while each command module translates CLI input into calls to `src/core`. Command modules should not contain filesystem logic beyond wiring options and rendering output. Integration tests should invoke the CLI program against temporary projects, not mock Commander internals.

**Tech Stack:** TypeScript (strict), Node.js, pnpm, Commander.js, @inquirer/prompts, Vitest

---

## File Structure

| File | Responsibility |
|------|----------------|
| `src/cli/index.ts` | Program bootstrap and command registration |
| `src/cli/commands/init.ts` | Interactive project initialization |
| `src/cli/commands/add.ts` | Add one skill to project config, lock, store, and links |
| `src/cli/commands/remove.ts` | Remove one skill from project config, lock, and links |
| `src/cli/commands/install.ts` | Install all skills from project config and lock |
| `src/cli/commands/list.ts` | Print project skills and current status |
| `tests/integration/cli/*.test.ts` | CLI integration coverage against temp projects |

---

### Task 1: Replace the CLI Placeholder with Commander Bootstrap

**Files:**
- Modify: `src/cli/index.ts`
- Create: `tests/integration/cli/program.test.ts`

- [ ] **Step 1: Write the failing CLI bootstrap test**

Create `tests/integration/cli/program.test.ts` that asserts:

- `skillset --help` exits successfully
- command list includes `init`, `add`, `remove`, `install`, `list`

- [ ] **Step 2: Run the failing suite**

Run: `pnpm test -- tests/integration/cli/program.test.ts`

Expected: FAIL because the CLI is still a placeholder.

- [ ] **Step 3: Implement the bootstrap**

Update `src/cli/index.ts` to:

- create a Commander `program`
- set program name to `skillset`
- register command modules
- export `buildProgram()` for testability
- export `main(argv = process.argv)` for the executable entrypoint

- [ ] **Step 4: Re-run verification**

Run: `pnpm test -- tests/integration/cli/program.test.ts`

Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/cli/index.ts tests/integration/cli/program.test.ts
git commit -m "feat: bootstrap skillset CLI with Commander"
```

---

### Task 2: Implement `skillset init`

**Files:**
- Create: `src/cli/commands/init.ts`
- Create: `tests/integration/cli/init.test.ts`

- [ ] **Step 1: Write the failing `init` integration tests**

Create `tests/integration/cli/init.test.ts` covering:

- interactive project name prompt
- optional set selection skip path
- multi-select agent selection
- creating `skillset.toml`
- creating `.skillset/agents.local.toml`
- appending `.skillset/agents.local.toml` to `.gitignore` without duplicating the entry

- [ ] **Step 2: Run the failing suite**

Run: `pnpm test -- tests/integration/cli/init.test.ts`

Expected: FAIL because the command does not exist yet.

- [ ] **Step 3: Implement the command**

Write `src/cli/commands/init.ts` so that it:

- prompts for project name
- lists sets from `GLOBAL_SETS_DIR`
- prompts for enabled agents using built-ins plus custom global agents
- writes `skillset.toml` with an empty `skills` list
- writes `.skillset/agents.local.toml`
- updates `.gitignore`

- [ ] **Step 4: Re-run verification**

Run: `pnpm test -- tests/integration/cli/init.test.ts`

Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/cli/commands/init.ts tests/integration/cli/init.test.ts
git commit -m "feat: add init command"
```

---

### Task 3: Implement `skillset add`

**Files:**
- Create: `src/cli/commands/add.ts`
- Create: `tests/integration/cli/add.test.ts`

- [ ] **Step 1: Write the failing `add` integration tests**

Create `tests/integration/cli/add.test.ts` covering:

- adding a local skill into an initialized project
- default name derivation from source
- custom name via `--name`
- global-only mode via `-g`
- config and lock file updates
- links created only for enabled agents

- [ ] **Step 2: Run the failing suite**

Run: `pnpm test -- tests/integration/cli/add.test.ts`

Expected: FAIL because the command does not exist yet.

- [ ] **Step 3: Implement the command**

Write `src/cli/commands/add.ts` so that it:

- parses the input source
- derives or accepts the final skill name
- stores the skill unless it already exists
- links it into enabled agent directories unless `-g` is set
- appends the skill entry to `skillset.toml`
- upserts the matching lock entry

- [ ] **Step 4: Re-run verification**

Run: `pnpm test -- tests/integration/cli/add.test.ts`

Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/cli/commands/add.ts tests/integration/cli/add.test.ts
git commit -m "feat: add add command"
```

---

### Task 4: Implement `skillset install`

**Files:**
- Create: `src/cli/commands/install.ts`
- Create: `tests/integration/cli/install.test.ts`

- [ ] **Step 1: Write the failing `install` integration tests**

Create `tests/integration/cli/install.test.ts` covering:

- install uses locked ref when `.skillset/lock.toml` exists
- install falls back to declared ref when no lock file exists
- existing store entries are reused
- all configured skills are linked into enabled agents

- [ ] **Step 2: Run the failing suite**

Run: `pnpm test -- tests/integration/cli/install.test.ts`

Expected: FAIL because the command does not exist yet.

- [ ] **Step 3: Implement the command**

Write `src/cli/commands/install.ts` so that it:

- reads `skillset.toml`
- optionally reads `.skillset/lock.toml`
- installs every declared skill
- refreshes missing links
- updates the lock file when unlocked refs were resolved during install

- [ ] **Step 4: Re-run verification**

Run: `pnpm test -- tests/integration/cli/install.test.ts`

Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/cli/commands/install.ts tests/integration/cli/install.test.ts
git commit -m "feat: add install command"
```

---

### Task 5: Implement `skillset remove` and `skillset list`

**Files:**
- Create: `src/cli/commands/remove.ts`
- Create: `src/cli/commands/list.ts`
- Create: `tests/integration/cli/remove.test.ts`
- Create: `tests/integration/cli/list.test.ts`

- [ ] **Step 1: Write the failing integration tests**

Create `tests/integration/cli/remove.test.ts` covering:

- removing links from all enabled agents
- removing the matching `[[skills]]` entry
- removing the matching `[[locks]]` entry
- leaving global store contents untouched
- removing the global store entry when `-g` is provided

Create `tests/integration/cli/list.test.ts` covering:

- displaying declared skills
- indicating whether each skill is linked for current agents
- handling an empty project config cleanly

- [ ] **Step 2: Run the failing suites**

Run: `pnpm test -- tests/integration/cli/remove.test.ts tests/integration/cli/list.test.ts`

Expected: FAIL because the commands do not exist yet.

- [ ] **Step 3: Implement both commands**

Write `src/cli/commands/remove.ts` and `src/cli/commands/list.ts` so that:

- `remove` updates config and lock files after unlinking
- `remove -g` also deletes the matching store entry after unlinking and config cleanup
- `list` prints one row per project skill with name, source, ref, and status

- [ ] **Step 4: Re-run verification**

Run: `pnpm test -- tests/integration/cli/remove.test.ts tests/integration/cli/list.test.ts`

Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/cli/commands/remove.ts src/cli/commands/list.ts tests/integration/cli/remove.test.ts tests/integration/cli/list.test.ts
git commit -m "feat: add remove and list commands"
```

---

### Task 6: Final Verification for Project Commands

- [ ] **Step 1: Run the full test suite**

Run: `pnpm test`

Expected: PASS

- [ ] **Step 2: Run typecheck**

Run: `pnpm typecheck`

Expected: PASS

- [ ] **Step 3: Build the CLI**

Run: `pnpm build`

Expected: PASS

- [ ] **Step 4: Commit the project-command milestone**

```bash
git add .
git commit -m "chore: finish project-facing CLI commands"
```
