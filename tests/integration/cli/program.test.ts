import { describe, expect, it } from "vitest";

import { buildProgram } from "../../../src/cli/index.js";

describe("CLI bootstrap", () => {
  it("builds a program named skillset", () => {
    const program = buildProgram();

    expect(program.name()).toBe("skillset");
  });

  it("registers the project-facing commands in help output", () => {
    const help = buildProgram().helpInformation();

    expect(help).toContain("init");
    expect(help).toContain("add");
    expect(help).toContain("remove");
    expect(help).toContain("install");
    expect(help).toContain("list");
  });
});
