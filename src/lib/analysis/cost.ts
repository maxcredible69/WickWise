/** Claude Sonnet 5.5 list prices in USD per million tokens (see the Anthropic pricing page). Used for the cost log, not for billing. */
const PRICE = { input: 2, output: 10, cacheWrite: 2.5, cacheRead: 0.1 };

export function costUsd(u: { input_tokens: number; output_tokens: number; cache_creation_input_tokens?: number | null; cache_read_input_tokens?: number | null }): number {
  const cost =
    (u.input_tokens * PRICE.input + u.output_tokens * PRICE.output + (u.cache_creation_input_tokens ?? 0) * PRICE.cacheWrite + (u.cache_read_input_tokens ?? 0) * PRICE.cacheRead) / 1_000_000;
  return Math.round(cost * 1_000_000) / 1_000_000;
}
