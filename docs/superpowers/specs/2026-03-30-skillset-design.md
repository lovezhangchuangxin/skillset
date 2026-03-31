# Skillset - 多 Agent Skill 管理工具设计文档

## 1. 概述

### 1.1 问题

当前多 agent（Claude Code、Codex、Gemini 等）的 skill 使用存在以下痛点：

- 全局安装会污染所有项目
- 本地安装增加体积、重复下载
- Skill 无法组合复用（如前端 / 后端 skill 集合）
- 启用/禁用需要 install/uninstall，操作成本高
- 多 agent 目录不统一，需手动适配

### 1.2 解决方案

Skillset 是一个类 pnpm 的 skill 包管理 CLI 工具。核心思路：

- 所有 skill 下载到全局 store（`~/.skillset/store/`），项目通过 symlink 链接使用
- 引入 "set" 概念，支持定义并复用一组 skill
- 内置常见 agent 目录映射，一套配置适配多 agent

### 1.3 V1 范围

**包含**：init、add、remove、install、apply、set 管理、store 管理、agent 管理、git/http/local 三种来源

**不包含**：社区 registry search/install（仅预留 Provider 接口，V2 实现）

## 2. 核心概念

| 概念 | 说明 |
|------|------|
| **Skill** | 最小管理单元。一个目录，工具不关心内部结构，由 skill 作者和消费方定义。有名称、来源、版本（git ref）。 |
| **Set** | 一组 skill 的命名集合。定义在全局 `~/.skillset/sets/` 下，每个文件一个 set。仅包含 skill 引用列表，不支持嵌套。 |
| **Store** | 全局存储，位于 `~/.skillset/store/`。所有 skill 下载后按原样存储于此。 |
| **Project** | 一个使用 skillset 的项目。通过 `skillset.toml` 声明使用的 skill。 |
| **Agent** | 一个 AI 编码助手（如 Claude Code、Codex、Gemini）。每个 agent 有对应的 skill 目录。 |

## 3. 文件体系

### 3.1 文件总览

| 文件 | 位置 | 提交 git | 职责 |
|------|------|----------|------|
| `skillset.toml` | 项目根目录 | 是 | 声明项目使用的 skill |
| `.skillset/lock.toml` | 项目根目录 | 是 | 锁定 skill 的精确 ref |
| `.skillset/agents.local.toml` | 项目根目录 | 否（gitignored） | 本项目覆盖 agent 选择 |
| `~/.skillset/config.toml` | 用户全局 | 否 | 默认 agent 映射 |
| `~/.skillset/sets/*.toml` | 用户全局 | 否 | 定义可复用的 set |

### 3.2 全局目录结构

```
~/.skillset/
  store/
    frontend-react/
      main/                    # ref = main（branch/tag 名称）
        <仓库原始内容>
      v2.0/                    # ref = v2.0
        <仓库原始内容>
    backend-api/
      a1b2c3d/                 # 也支持 commit hash
        <仓库原始内容>
  config.toml                  # 用户全局 agent 配置
  sets/
    frontend.toml              # 前端 skill 集合
    backend.toml               # 后端 skill 集合
    fullstack.toml             # 全栈 skill 集合
```

### 3.3 项目目录结构

```
project/
  skillset.toml                # 提交 git
  .skillset/
    lock.toml                  # 提交 git
    agents.local.toml          # gitignored
  .claude/
    skills/
      frontend-react → ~/.skillset/store/frontend-react/main
      css-patterns → ~/.skillset/store/css-patterns/v2.0
  .codex/
    skills/
      frontend-react → ~/.skillset/store/frontend-react/main
```

## 4. 配置文件格式

### 4.1 `skillset.toml`（项目级，提交 git）

```toml
[project]
name = "my-project"

[[skills]]
name = "frontend-react"
source = "git+https://github.com/user/skill-react.git"
ref = "main"

[[skills]]
name = "css-patterns"
source = "git+https://github.com/user/skill-css.git"
ref = "v2.0"
```

### 4.2 `.skillset/lock.toml`（项目级，提交 git）

```toml
[[locks]]
name = "frontend-react"
source = "git+https://github.com/user/skill-react.git"
ref = "main"
resolved = "a1b2c3d"
integrity = "sha256-xxxxx"

[[locks]]
name = "css-patterns"
source = "git+https://github.com/user/skill-css.git"
ref = "v2.0"
resolved = "e4f5g6h"
```

- `resolved`：精确的 commit hash
- `integrity`：可选，用于完整性校验

### 4.3 `~/.skillset/config.toml`（全局，不提交）

```toml
[[agents]]
name = "claude"
skills_dir = ".claude/skills"

[[agents]]
name = "codex"
skills_dir = ".codex/skills"
```

### 4.4 `~/.skillset/sets/frontend.toml`（全局 set 定义）

```toml
[set]
name = "frontend"
description = "Frontend development skills"

[[skills]]
name = "frontend-react"
source = "git+https://github.com/user/skill-react.git"
ref = "main"

[[skills]]
name = "css-patterns"
source = "git+https://github.com/user/skill-css.git"
ref = "v2.0"
```

### 4.5 `.skillset/agents.local.toml`（项目级，gitignored）

```toml
[[agents]]
name = "claude"
```

用于覆盖全局配置，限制本项目只启用部分 agent。

## 5. CLI 命令

### 5.1 命令总览

```
# 项目操作
skillset init                       # 交互式初始化 skillset.toml
skillset add <source>               # 添加 skill 到项目（下载到 store + symlink）
skillset add <source> -g            # 仅下载到全局 store
skillset remove <name>              # 移除项目中的 symlink
skillset remove <name> -g           # 从全局 store 删除
skillset install                    # 根据 skillset.toml + lock.toml 安装+链接
skillset apply <set-name>           # 从全局 set 生成 skillset.toml

# Set 管理
skillset set create <name>
skillset set list
skillset set add <set-name> <source>
skillset set remove <set-name> <name>

# 查看
skillset list                       # 项目 skill 及状态
skillset store ls                   # 全局 store 内容
skillset store prune                # 清理无引用

# Agent
skillset agent list
skillset agent add <name> [dir]

# 未来扩展（V2）
skillset search <keyword>           # 从社区 registry 搜索
skillset add registry:<name>        # 社区 registry 安装
```

### 5.2 Source 格式与命名

`skillset add` 默认从 source URL 推导 skill name（如 `github:user/skill-react` → `skill-react`）。可通过 `--name` / `-n` 指定自定义名称。

```bash
# 自动命名（从 URL 推导）
skillset add github:user/skill-react          # name = "skill-react"

# 自定义命名
skillset add github:user/skill-react -n react  # name = "react"
```

支持的 source 格式：

```bash
# Git
skillset add git+https://github.com/user/skill-react.git
skillset add github:user/skill-react          # git 简写

# HTTP
skillset add https://example.com/skills/react.tar.gz

# Local
skillset add file:///path/to/skill-react
skillset add ./local-skill-react              # 相对路径简写

# 社区 Registry（V2）
skillset add agentskill:react-patterns        # agentskill.sh
skillset add skills:react-patterns            # skills.sh
skillset add skillhub:react-patterns          # skillhub.club
```

## 6. 核心流程

### 6.1 `skillset add <source>` 流程

1. 解析 source，确定 Provider 类型（git/http/local）
2. 计算 skill 在 store 中的目标路径（name + ref）
3. 检查 store 中是否已存在
   - 存在 → 跳过下载
   - 不存在 → 下载到 store
4. 读取 agent 配置（项目本地 > 全局 > 内置默认）
5. 对每个启用的 agent，创建 symlink（symlink 失败时 fallback 到 copy）
6. 更新 skillset.toml（追加 skill 条目）
7. 更新 lock.toml（写入精确 commit hash）

### 6.2 `skillset install` 流程

1. 读取 skillset.toml
2. 如果有 lock.toml，按 locked ref 下载；否则按声明的 ref
3. 对每个 skill：检查 store 是否已有该 ref，没有则下载，有则跳过
4. 读取 agent 配置，批量创建 symlink

### 6.3 `skillset remove <name>` 流程

1. 删除所有 agent 目录下的 symlink
2. 从 skillset.toml 移除条目
3. 从 lock.toml 移除条目
4. 不删除全局 store 中的 skill（需要 `-g` 才会删除）

### 6.4 `skillset apply <set-name>` 流程

1. 读取 `~/.skillset/sets/<set-name>.toml`
2. 将 `[[skills]]` 合并写入项目 skillset.toml
   - 已存在的 skill → 跳过（不覆盖）
   - 新 skill → 追加
3. 不自动 install，用户需要手动执行 `skillset install`

### 6.5 `skillset init` 交互流程

```bash
$ skillset init

? Project name: my-project
? Initialize with an existing set? (skip / select from list)
? Which agents do you use? (multi-select)
  ◉ claude (.claude/skills)
  ○ codex (.codex/skills)
  ○ gemini (.gemini/skills)

✔ Created skillset.toml
✔ Created .skillset/agents.local.toml
✔ Updated .gitignore
```

`.gitignore` 自动追加：

```
# skillset
.skillset/agents.local.toml
```

## 7. 技术栈

| 领域 | 选择 | 理由 |
|------|------|------|
| 语言 | TypeScript (strict) | 用户指定 |
| 运行时 | Node.js | 生态成熟，CLI 工具标准选择 |
| 包管理 | pnpm | 用户指定 |
| CLI 框架 | Commander.js | 轻量、成熟 |
| TOML 解析 | smol-toml | 轻量、符合 TOML v1.0 |
| 交互提示 | @inquirer/prompts | init / agent add 等交互场景 |
| Git 操作 | 简单场景用 `git clone`（子进程） | 渐进式 |
| HTTP 下载 | Node fetch（内置） | 无需额外依赖 |
| 文件哈希 | Node crypto（内置） | lock 文件完整性校验 |
| 测试 | Vitest | 快速、TS 原生支持 |
| 打包 | tsdown（基于 rolldown） | 新一代高性能打包工具 |
| 发布 | npm | `npm install -g @keqing7/skillset`（可执行命令仍为 `skillset`） |

所有依赖通过 `pnpm add` 安装最新版本。

## 8. 项目结构

```
skillset/
  src/
    cli/                      # CLI 入口与命令定义
      index.ts                # 主入口
      commands/
        init.ts
        add.ts
        remove.ts
        install.ts
        apply.ts
        list.ts
        set.ts                # set 子命令组
        store.ts              # store 子命令组
        agent.ts              # agent 子命令组
    core/                     # 核心业务逻辑（与 CLI 解耦）
      skill.ts                # skill 解析、下载、存储
      store.ts                # store 管理
      linker.ts               # symlink 创建与管理
      config.ts               # 配置文件读写
      lock.ts                 # lock 文件管理
    providers/                # 来源 Provider
      base.ts                 # Provider 接口定义
      git.ts                  # Git Provider
      http.ts                 # HTTP Provider
      local.ts                # Local Provider
      registry.ts             # 社区 Registry（V2，预留）
    utils/
      fs.ts                   # 文件操作封装
      hash.ts                 # 哈希计算
      parse-source.ts         # source 字符串解析
    types/
      index.ts                # 类型定义
    constants.ts              # 内置 agent 映射等常量
  tests/
    unit/
    integration/
  package.json
  tsconfig.json
  tsdown.config.ts
```

## 9. 关键类型定义

```typescript
// source 类型
type ProviderType = "git" | "http" | "local" | "registry"

interface SkillSource {
  type: ProviderType
  raw: string                     // 原始 source 字符串
  url: string                     // 解析后的实际地址
  ref: string                     // git ref / 版本标识
}

// skill 条目（skillset.toml 中）
interface SkillEntry {
  name: string
  source: string
  ref: string
}

// lock 条目
interface LockEntry extends SkillEntry {
  resolved: string                // 精确 commit hash 或文件 hash
  integrity?: string              // sha256 校验
}

// agent 映射
interface AgentConfig {
  name: string
  skills_dir: string              // 相对于项目根目录
}

// Provider 接口
interface Provider {
  type: ProviderType
  fetch(source: SkillSource, dest: string): Promise<void>
  resolve(source: SkillSource): Promise<{ ref: string; resolved: string }>
}

// Registry Provider 接口（V2 扩展）
interface RegistryProvider extends Provider {
  search(keyword: string): Promise<SkillSearchResult[]>
}
```

## 10. 内置 Agent 映射（V1）

```typescript
const BUILTIN_AGENTS: AgentConfig[] = [
  { name: "claude",  skills_dir: ".claude/skills" },
  { name: "codex",   skills_dir: ".codex/skills" },
  { name: "gemini",  skills_dir: ".gemini/skills" },
]
```

## 11. 错误处理

| 场景 | 处理方式 |
|------|---------|
| store 中同名 skill 不同 source | 按 name + ref 隔离，互不影响 |
| symlink 目标已存在（同名文件/目录） | 提示冲突，要求用户确认覆盖或跳过 |
| symlink 不可用（如 Windows 权限） | 自动 fallback 到 copy，提示用户 |
| git clone 失败 | 报错退出，不创建 lock 条目 |
| skillset.toml 不存在 | 提示先执行 `skillset init` |
| lock.toml 与 skillset.toml 不一致 | install 时自动更新 lock |
| 全局 store 路径不存在 | 首次使用时自动创建 `~/.skillset/` |
| apply 的 set 不存在 | 列出可用 set 提示选择 |
| remove 时 skill 已被其他项目引用 | 项目级正常移除 symlink，不影响 store |
