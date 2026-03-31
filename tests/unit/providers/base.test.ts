import { afterEach, describe, expect, it } from "vitest";

import {
  assertSupportedProviderType,
  clearProviderRegistry,
  getProvider,
  registerProvider,
} from "../../../src/providers/base.js";
import type { Provider } from "../../../src/types/index.js";

afterEach(() => {
  clearProviderRegistry();
});

describe("provider registry", () => {
  it("accepts supported provider types", () => {
    expect(() => assertSupportedProviderType("git")).not.toThrow();
    expect(() => assertSupportedProviderType("http")).not.toThrow();
    expect(() => assertSupportedProviderType("local")).not.toThrow();
    expect(() => assertSupportedProviderType("registry")).not.toThrow();
  });

  it("rejects unsupported provider types", () => {
    expect(() => assertSupportedProviderType("ftp" as never)).toThrow(
      /unsupported provider type/i,
    );
  });

  it("returns a registered provider for a source", () => {
    const provider: Provider = {
      type: "local",
      async fetch() {},
      async resolve() {
        return {
          ref: "latest",
          resolved: "abc123",
        };
      },
    };

    registerProvider(provider);

    expect(
      getProvider({
        type: "local",
        raw: "./skill",
        url: "./skill",
        ref: "latest",
      }),
    ).toBe(provider);
  });
});
