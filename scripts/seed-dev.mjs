// Fills a DEV account with sample journal entries, so the dashboard, equity curve and journal have something to show.
// Usage:   node --env-file=.env.local scripts/seed-dev.mjs <email> [--clear]
// Adds 16 fictional trades (names, prices and results are made up). With --clear the account's journal is emptied first.
// Analyses are not seeded: they come from the analysis route only, so nothing in the app is ever an invented analysis.
// Dev project only. The e-mail must belong to an existing account.
import { createClient } from "@supabase/supabase-js";

const email = process.argv[2]?.toLowerCase();
const clear = process.argv.includes("--clear");
if (!email || email.startsWith("--")) {
  console.error("Usage: node --env-file=.env.local scripts/seed-dev.mjs <email> [--clear]");
  process.exit(1);
}
const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });

let user = null;
for (let page = 1; !user && page < 50; page++) {
  const { data, error } = await db.auth.admin.listUsers({ page, perPage: 200 });
  if (error) throw error;
  user = data.users.find((u) => u.email?.toLowerCase() === email) ?? null;
  if (data.users.length < 200) break;
}
if (!user) {
  console.error("No user with that e-mail.");
  process.exit(1);
}

const daysAgo = (n, hour = 14) => {
  const d = new Date();
  d.setDate(d.getDate() - n);
  d.setHours(hour, 12, 0, 0);
  return d.toISOString();
};
const rows = [
  [0, "EURUSD", "sell", 1.0874, 1.0896, 1.083, "open", null, "Waiting for London close."],
  [1, "EURUSD", "buy", 1.0851, 1.0822, 1.092, "win", 412, "Clean sweep of the Asian low."],
  [2, "NQ", "sell", 21480.25, 21512, 21402.5, "loss", -318, "Entered before confirmation."],
  [3, "GBPJPY", "buy", 191.42, 190.98, 192.3, "breakeven", 0, ""],
  [6, "ES", "buy", 6031.5, 6024, 6050, "win", 925, "Held through the news candle."],
  [8, "GBPUSD", "sell", 1.2741, 1.2768, 1.2689, "win", 520, ""],
  [9, "USDJPY", "sell", 151.84, 152.21, 151.02, "loss", -250, "Stopped by a spike."],
  [12, "MNQ", "buy", 21210, 21180, 21290, "win", 160, ""],
  [18, "ES", "sell", 6012.25, 6020, 5990, "loss", -388, ""],
  [24, "EURUSD", "buy", 1.0792, 1.077, 1.0845, "win", 530, ""],
  [31, "GBPUSD", "buy", 1.2655, 1.2631, 1.2712, "win", 410, ""],
  [39, "NQ", "buy", 20890, 20850, 20990, "loss", -400, ""],
  [46, "USDJPY", "buy", 150.12, 149.8, 150.9, "breakeven", 0, ""],
  [55, "MES", "sell", 5930, 5942, 5900, "win", 150, ""],
  [63, "EURGBP", "sell", 0.8561, 0.8579, 0.8512, "loss", -230, ""],
  [77, "GBPJPY", "sell", 193.4, 193.9, 192.1, "win", 610, ""],
].map(([ago, pair, direction, entry, stop_loss, take_profit, result, pnl, notes]) => ({
  user_id: user.id,
  date: daysAgo(ago),
  pair,
  direction,
  entry,
  stop_loss,
  take_profit,
  result,
  pnl,
  notes,
}));

if (clear) {
  const { error } = await db.from("journal_entries").delete().eq("user_id", user.id);
  if (error) throw error;
}
const { error } = await db.from("journal_entries").insert(rows);
if (error) throw error;
console.log(`Added ${rows.length} sample trades to ${user.email}${clear ? " (journal cleared first)" : ""}.`);
