import { describe, expect, it } from "vitest";

import {
  deriveSkillName,
  parseSource,
} from "../../../src/utils/parse-source.js";

describe("parseSource", () => {
  it("parses a git+https source with the default ref", () => {
    expect(
      parseSource("git+https://github.com/user/skill-react.git"),
    ).toEqual({
      type: "git",
      raw: "git+https://github.com/user/skill-react.git",
      url: "https://github.com/user/skill-react.git",
      ref: "main",
    });
  });

  it("parses a git+https source with an explicit ref", () => {
    expect(
      parseSource("git+https://github.com/user/skill-react.git#v1.2.0"),
    ).toEqual({
      type: "git",
      raw: "git+https://github.com/user/skill-react.git#v1.2.0",
      url: "https://github.com/user/skill-react.git",
      ref: "v1.2.0",
    });
  });

  it("parses a github shorthand with the default ref", () => {
    expect(parseSource("github:user/skill-react")).toEqual({
      type: "git",
      raw: "github:user/skill-react",
      url: "https://github.com/user/skill-react.git",
      ref: "main",
    });
  });

  it("parses a github shorthand with an explicit ref", () => {
    expect(parseSource("github:user/skill-react#release")).toEqual({
      type: "git",
      raw: "github:user/skill-react#release",
      url: "https://github.com/user/skill-react.git",
      ref: "release",
    });
  });

  it("parses an https tarball source", () => {
    expect(parseSource("https://example.com/skills/react.tar.gz")).toEqual({
      type: "http",
      raw: "https://example.com/skills/react.tar.gz",
      url: "https://example.com/skills/react.tar.gz",
      ref: "latest",
    });
  });

  it("parses a file URL source", () => {
    expect(parseSource("file:///tmp/skill-react")).toEqual({
      type: "local",
      raw: "file:///tmp/skill-react",
      url: "file:///tmp/skill-react",
      ref: "latest",
    });
  });

  it("parses a relative local source", () => {
    expect(parseSource("./local-skill")).toEqual({
      type: "local",
      raw: "./local-skill",
      url: "./local-skill",
      ref: "latest",
    });
  });

  it("parses a parent-relative local source", () => {
    expect(parseSource("../shared/skill")).toEqual({
      type: "local",
      raw: "../shared/skill",
      url: "../shared/skill",
      ref: "latest",
    });
  });

  it("parses an absolute local source", () => {
    expect(parseSource("/absolute/path/to/skill")).toEqual({
      type: "local",
      raw: "/absolute/path/to/skill",
      url: "/absolute/path/to/skill",
      ref: "latest",
    });
  });

  it("rejects an empty source", () => {
    expect(() => parseSource("")).toThrow(/invalid source/i);
  });
});

describe("deriveSkillName", () => {
  it("derives the repo name from a github shorthand", () => {
    expect(deriveSkillName("github:user/skill-react")).toBe("skill-react");
  });

  it("strips tarball suffixes from http sources", () => {
    expect(deriveSkillName("https://example.com/react.tar.gz")).toBe("react");
  });

  it("derives the last segment from local paths", () => {
    expect(deriveSkillName("./skills/ui-patterns")).toBe("ui-patterns");
  });
});
