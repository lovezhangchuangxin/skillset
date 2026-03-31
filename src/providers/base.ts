import type { Provider, ProviderType, SkillSource } from "../types/index.js";

const providerRegistry = new Map<ProviderType, Provider>();
const supportedProviderTypes: ProviderType[] = [
  "git",
  "http",
  "local",
  "registry",
];

export function assertSupportedProviderType(type: ProviderType): void {
  if (!supportedProviderTypes.includes(type)) {
    throw new Error(`Unsupported provider type: ${type}`);
  }
}

export function registerProvider(provider: Provider): void {
  assertSupportedProviderType(provider.type);
  providerRegistry.set(provider.type, provider);
}

export function getProvider(source: SkillSource): Provider {
  assertSupportedProviderType(source.type);

  const provider = providerRegistry.get(source.type);

  if (!provider) {
    throw new Error(`Provider not registered: ${source.type}`);
  }

  return provider;
}

export function clearProviderRegistry(): void {
  providerRegistry.clear();
}
