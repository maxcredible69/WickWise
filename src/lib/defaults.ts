import type { Settings } from "./types";

/** Settings of a new account, and the fallback until the profile has loaded. */
export const defaultSettings = (): Settings => ({
  accountSize: 25000,
  defaultRiskPct: 1,
  timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC",
  currency: "USD",
  language: "en",
  theme: "system",
  timeFormat: "24h",
  numberFormat: "en",
  defaultInstrument: "EURUSD",
});
