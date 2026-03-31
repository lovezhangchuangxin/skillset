import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";

import { afterEach, beforeEach, describe, expect, it } from "vitest";

import {
  runStoreListCommand,
  runStorePruneCommand,
} from "../../../src/cli/commands/store.js";
import { writeLockFile } from "../../../src/core/lock.js";

let tempDir: string;

beforeEach(async () => {
  tempDir = await fs.mkdtemp(path.join(os.tmpdir(), "skillset-store-cli-"));
});

afterEach(async () => {
  await fs.rm(tempDir, { recursive: true, force: true });
});

describe("store command group", () => {
  it("lists current store entries", async () => {
    const storeDir = path.join(tempDir, "store");

    await fs.mkdir(path.join(storeDir, "frontend-react", "main"), {
      recursive: true,
    });
    await fs.writeFile(
      path.join(storeDir, "frontend-react", "main", "SKILL.md"),
      "# demo",
    );

    await expect(runStoreListCommand({ storeDir })).resolves.toEqual([
      {
        name: "frontend-react",
        ref: "main",
        path: path.join(storeDir, "frontend-react", "main"),
      },
    ]);
  });

  it("prunes only unreferenced store entries", async () => {
    const storeDir = path.join(tempDir, "store");
    const projectRoot = path.join(tempDir, "project");

    await fs.mkdir(path.join(storeDir, "frontend-react", "main"), {
      recursive: true,
    });
    await fs.mkdir(path.join(storeDir, "css-patterns", "v1.0.0"), {
      recursive: true,
    });
    await fs.writeFile(
      path.join(storeDir, "frontend-react", "main", "SKILL.md"),
      "# frontend",
    );
    await fs.writeFile(
      path.join(storeDir, "css-patterns", "v1.0.0", "SKILL.md"),
      "# css",
    );
    await writeLockFile(path.join(projectRoot, ".skillset", "lock.toml"), [
      {
        name: "frontend-react",
        source: "github:user/skill-react",
        ref: "main",
        resolved: "abc123",
      },
    ]);

    await expect(
      runStorePruneCommand({
        storeDir,
        projectRoots: [projectRoot],
      }),
    ).resolves.toEqual([
      {
        name: "css-patterns",
        ref: "v1.0.0",
        path: path.join(storeDir, "css-patterns", "v1.0.0"),
      },
    ]);
    await expect(fs.lstat(path.join(storeDir, "frontend-react", "main"))).resolves.toBeTruthy();
    await expect(fs.lstat(path.join(storeDir, "css-patterns", "v1.0.0"))).rejects.toThrow();
  });
});
