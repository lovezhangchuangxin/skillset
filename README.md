# @keqing7/skillset

`@keqing7/skillset` is a CLI for managing reusable skill directories across multiple coding agents while keeping the actual assets in a shared global store.

The published package name is `@keqing7/skillset`. The installed executable is still `skillset`.

## Install

```bash
pnpm add -g @keqing7/skillset
```

You can also use npm:

```bash
npm install -g @keqing7/skillset
```

## What It Manages

- `skillset.toml`: project skill declarations
- `.skillset/lock.toml`: resolved lock entries
- `.skillset/agents.local.toml`: per-project enabled agents
- `~/.skillset/store/`: shared global skill store
- `~/.skillset/sets/`: reusable named skill sets

## Core Commands

```bash
skillset init
skillset add <source>
skillset add <source> -g
skillset install
skillset list
skillset remove <name>
skillset remove <name> -g
skillset apply <set-name>
skillset set create <name>
skillset set add <set-name> <source>
skillset set list
skillset set remove <set-name> <name>
skillset store ls
skillset store prune
skillset agent list
skillset agent add <name> [dir]
```

## Supported Sources

- `git+https://...`
- `github:user/repo`
- `https://...tar.gz` or `.tgz`
- `file:///...`
- relative or absolute local directories

## Example

```bash
skillset init
skillset set create frontend
skillset set add frontend github:user/skill-react
skillset apply frontend
skillset install
skillset list
```

## Status

The current implementation includes the V1 command surface for project commands, set management, store inspection/pruning, and agent mapping.
