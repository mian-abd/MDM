import { env } from "cloudflare:workers";

export function bindings() {
  return env as unknown as Cloudflare.Env;
}

export function readSecret(name: keyof Cloudflare.Env): string | undefined {
  const value = bindings()[name];
  return typeof value === "string" ? value : undefined;
}
