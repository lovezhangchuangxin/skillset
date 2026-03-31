import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";

import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { GLOBAL_STORE_DIR } from "../../../src/constants.js";
import {
  getStorePath,
  isSkillInStore,
  listStoredSkills,
  removeStoredSkill,
  sanitizeStoreRef,
} from "../../../src/core/store.js";

let tempDir: string;

beforeEach(async () => {
  tempDir = await fs.mkdtemp(path.join(os.tmpdir(), "skillset-store-"));
});

afterEach(async () => {
  await fs.rm(tempDir, { recursive: true, force: true });
});

describe("store helpers", () => {
  it("sanitizes refs for filesystem storage", () => {
    expect(sanitizeStoreRef("feature/x")).toBe("feature_x");
  });

  it("computes the default store path", () => {
    expect(getStorePath("frontend-react", "feature/x")).toBe(
      path.join(GLOBAL_STORE_DIR, "frontend-react", "feature_x"),
    );
  });

  it("detects populated skill directories", async () => {
    const storePath = path.join(tempDir, "frontend-react", "main");
    await fs.mkdir(storePath, { recursive: true });
    await fs.writeFile(path.join(storePath, "SKILL.md"), "# demo");

    await expect(isSkillInStore(storePath)).resolves.toBe(true);
    await expect(isSkillInStore(path.join(tempDir, "missing"))).resolves.toBe(
      false,
    );
  });

  it("lists stored skills from a custom store directory", async () => {
    const first = path.join(tempDir, "frontend-react", "main");
    const second = path.join(tempDir, "css-patterns", "v1.0.0");

    await fs.mkdir(first, { recursive: true });
    await fs.mkdir(second, { recursive: true });
    await fs.writeFile(path.join(first, "SKILL.md"), "# first");
    await fs.writeFile(path.join(second, "SKILL.md"), "# second");

    await expect(listStoredSkills(tempDir)).resolves.toEqual([
      {
        name: "css-patterns",
        ref: "v1.0.0",
        path: second,
      },
      {
        name: "frontend-react",
        ref: "main",
        path: first,
      },
    ]);
  });

  it("removes a stored skill directory", async () => {
    const storePath = path.join(tempDir, "frontend-react", "main");
    await fs.mkdir(storePath, { recursive: true });
    await fs.writeFile(path.join(storePath, "SKILL.md"), "# demo");

    await removeStoredSkill("frontend-react", "main", tempDir);

    await expect(isSkillInStore(storePath)).resolves.toBe(false);
  });
});
