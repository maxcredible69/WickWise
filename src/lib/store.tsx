"use client";

// Data layer. Accounts and sessions are real (Supabase Auth, profiles table). Everything else still lives in
// localStorage until its slice moves to Supabase (see PLAN.md): settings, journal, analyses, subscription, usage, admin.
// Keep the signatures when swapping a slice.

import { takeCaptchaToken } from "@/lib/captcha";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import type { Analysis, JournalEntry, Plan, Settings, Subscription, Usage, User } from "./types";
import { PLAN_LIMITS } from "./types";
import { notInFuture, seedAnalyses, seedJournal, seedSettings, seedSubscription, seedUsage, seedUser } from "./seed";
import { rowToAnalysis, type AnalysisRow } from "./analysis/map";
import { setFormatPrefs } from "./format";
import { createClient } from "./supabase/client";
import type { User as AuthUser } from "@supabase/supabase-js";

const STORAGE_KEY = "wickwise:v3";
/** How long the (fake) analysis runs. The analyze page times its step animation against this. */
export const ANALYSIS_MS = 7500;

interface State {
  user: User | null;
  session: boolean;
  emailVerified: boolean;
  subscription: Subscription | null;
  settings: Settings;
  usage: Usage;
  analyses: Analysis[];
  journal: JournalEntry[];
}

/** Demo starts without a plan: the user can explore everything, the paywall shows on the first analysis. */
function demoState(withPlan = false): State {
  return {
    user: seedUser(),
    session: false,
    emailVerified: true,
    subscription: withPlan ? seedSubscription() : null,
    settings: seedSettings(),
    usage: withPlan ? seedUsage() : { month: 0, today: 0 },
    analyses: withPlan ? seedAnalyses() : [],
    journal: seedJournal(),
  };
}

const isUuid = (v: string | null | undefined): v is string => !!v && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v);

interface JournalRow {
  id: string;
  date: string;
  pair: string;
  direction: JournalEntry["direction"];
  entry: number;
  stop_loss: number;
  take_profit: number;
  result: JournalEntry["result"];
  pnl: number | null;
  notes: string;
  analysis_id: string | null;
}
const fromRow = (r: JournalRow): JournalEntry => ({
  id: r.id,
  date: r.date,
  pair: r.pair,
  direction: r.direction,
  entry: Number(r.entry),
  stopLoss: Number(r.stop_loss),
  takeProfit: Number(r.take_profit),
  result: r.result,
  pnl: r.pnl === null ? null : Number(r.pnl),
  notes: r.notes,
  analysisId: r.analysis_id,
});
/** Camel-case patch to database columns. `analysis_id` only when it is a real uuid (mock analyses have no database row yet). */
const toRow = (e: Partial<JournalEntry>) => {
  const row: Record<string, unknown> = {};
  if (e.date !== undefined) row.date = e.date;
  if (e.pair !== undefined) row.pair = e.pair;
  if (e.direction !== undefined) row.direction = e.direction;
  if (e.entry !== undefined) row.entry = e.entry;
  if (e.stopLoss !== undefined) row.stop_loss = e.stopLoss;
  if (e.takeProfit !== undefined) row.take_profit = e.takeProfit;
  if (e.result !== undefined) row.result = e.result;
  if (e.pnl !== undefined) row.pnl = e.pnl;
  if (e.notes !== undefined) row.notes = e.notes;
  if (e.analysisId !== undefined) row.analysis_id = isUuid(e.analysisId) ? e.analysisId : null;
  return row;
};

const uid = (p: string) => `${p}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export type AnalyzeError = "no_subscription" | "monthly_limit" | "rate_limited" | "not_a_chart" | "file_type" | "file_size" | "ai_unavailable" | "ai_declined" | "suspended" | "email_not_confirmed";

export interface Store extends State {
  ready: boolean;
  limit: number;
  canAnalyze: { ok: true } | { ok: false; reason: AnalyzeError };
  /** Throws an Error with a user-facing message when the credentials are wrong. */
  login(email: string, password: string): Promise<void>;
  /** Returns whether the user must confirm the email before signing in. Throws with a user-facing message on failure. */
  signup(name: string, email: string, password: string): Promise<{ needsConfirmation: boolean }>;
  resendConfirmation(email: string): Promise<void>;
  /** Starts Google sign-in. Throws when the provider is not set up. */
  signInWithGoogle(): Promise<void>;
  logout(): Promise<void>;
  requestPasswordReset(email: string): Promise<void>;
  choosePlan(plan: Plan, returnTo?: string): Promise<void>;
  /** Active subscription: upgrade now (prorated, period unchanged) or schedule a downgrade for the period end. */
  changePlan(plan: Plan): Promise<"upgraded" | "scheduled">;
  /** What an upgrade costs today (full price of the new plan minus the credit for the unused time), in dollars. */
  previewUpgrade(plan: Plan): Promise<number>;
  openBillingPortal(): Promise<void>;
  /** Sends the chart to the analysis route. Throws an Error whose message is an AnalyzeError key. */
  analyze(input: { file: File; context: string }): Promise<Analysis>;
  addJournalEntry(e: Omit<JournalEntry, "id">): JournalEntry;
  updateJournalEntry(id: string, patch: Partial<JournalEntry>): void;
  deleteJournalEntry(id: string): void;
  journalFromAnalysis(analysisId: string): JournalEntry | null;
  updateSettings(patch: Partial<Settings>): void;
  updateProfile(patch: { name?: string; email?: string }): Promise<void>;
  /** Re-authenticates with the current password, then sets the new one. */
  changePassword(current: string, next: string): Promise<{ ok: true } | { ok: false; error: "wrong_password" }>;
  deleteAccount(): Promise<void>;
}

const StoreContext = createContext<Store | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<State | null>(null);
  const supabase = useMemo(() => createClient(), []);
  // undefined = still checking, null = signed out
  const [authUser, setAuthUser] = useState<AuthUser | null | undefined>(undefined);
  const [profile, setProfile] = useState<{ name: string; isAdmin: boolean; settings: Settings } | null>(null);

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => setAuthUser(data.user ?? null));
    const { data } = supabase.auth.onAuthStateChange((_event, session) => setAuthUser(session?.user ?? null));
    return () => data.subscription.unsubscribe();
  }, [supabase]);

  const [journal, setJournal] = useState<JournalEntry[]>([]);
  const [journalReady, setJournalReady] = useState(false);
  const [liveSub, setLiveSub] = useState<Subscription | null>(null);
  const [liveUsage, setLiveUsage] = useState<Usage>({ month: 0, today: 0 });
  const [liveAnalyses, setLiveAnalyses] = useState<Analysis[]>([]);
  const [accountReady, setAccountReady] = useState(false);

  const authId = authUser?.id;
  /** Subscription, usage this period and the analyses with signed chart URLs. */
  const loadAccount = useCallback(async () => {
    const { data: sub } = await supabase.from("subscriptions").select("plan,status,period_start,period_end,pending_plan").maybeSingle();
    const subscription: Subscription | null =
      sub && sub.plan && sub.status !== "none"
        ? { plan: sub.plan, status: sub.status, periodStart: sub.period_start ?? new Date().toISOString(), periodEnd: sub.period_end ?? new Date().toISOString(), pendingPlan: sub.pending_plan ?? undefined }
        : null;
    setLiveSub(subscription);

    const periodStart = subscription?.periodStart ?? new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString();
    const [{ data: counts }, { data: rows }] = await Promise.all([
      supabase.rpc("usage_counts", { period_start: periodStart }),
      supabase.from("analyses").select("*").order("created_at", { ascending: false }),
    ]);
    const c = Array.isArray(counts) ? counts[0] : counts;
    setLiveUsage({ month: c?.month ?? 0, today: c?.today ?? 0 });

    const list = (rows ?? []) as AnalysisRow[];
    const paths = list.map((r) => r.image_path).filter((p): p is string => !!p);
    const urls = new Map<string, string>();
    if (paths.length) {
      const { data: signed } = await supabase.storage.from("charts").createSignedUrls(paths, 3600);
      signed?.forEach((x) => x.path && x.signedUrl && urls.set(x.path, x.signedUrl));
    }
    setLiveAnalyses(list.map((r) => rowToAnalysis(r, r.image_path ? (urls.get(r.image_path) ?? null) : null, null)));
    setAccountReady(true);
  }, [supabase]);
  useEffect(() => {
    if (!authId) {
      setLiveSub(null);
      setLiveUsage({ month: 0, today: 0 });
      setLiveAnalyses([]);
      setAccountReady(false);
      return;
    }
    loadAccount();
  }, [authId, loadAccount]);

  // Back from Stripe Checkout: the webhook may need a moment, so wait for the plan to turn active before showing the account.
  useEffect(() => {
    if (!authId || typeof window === "undefined") return;
    const url = new URL(window.location.href);
    if (url.searchParams.get("checkout") !== "success") return;
    url.searchParams.delete("checkout");
    window.history.replaceState(null, "", url.pathname + url.search);
    let stop = false;
    (async () => {
      for (let i = 0; i < 12 && !stop; i++) {
        await fetch("/api/stripe/sync", { method: "POST" }).catch(() => {}); // do not depend on the webhook alone
        const { data } = await supabase.from("subscriptions").select("status").maybeSingle();
        if (data?.status === "active") break;
        await new Promise((r) => setTimeout(r, 1500));
      }
      if (!stop) await loadAccount();
    })();
    return () => {
      stop = true;
    };
  }, [authId, supabase, loadAccount]);

  const loadJournal = useCallback(async () => {
    const { data } = await supabase.from("journal_entries").select("*").order("date", { ascending: false });
    setJournal(((data ?? []) as JournalRow[]).map(fromRow));
    setJournalReady(true);
  }, [supabase]);
  useEffect(() => {
    if (!authId) {
      setJournal([]);
      setJournalReady(false);
      return;
    }
    loadJournal();
  }, [authId, loadJournal]);

  useEffect(() => {
    if (!authId) {
      setProfile(null);
      return;
    }
    let cancelled = false;
    supabase
      .from("profiles")
      .select("name,is_admin,settings")
      .eq("id", authId)
      .single()
      .then(({ data }) => {
        if (cancelled) return;
        let settings: Settings = { ...seedSettings(), ...((data?.settings as Partial<Settings>) ?? {}) };
        // First sign-in: the database default time zone is UTC; take the browser's instead.
        if (!(data?.settings as { initialized?: boolean } | undefined)?.initialized) {
          settings = { ...settings, timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC" };
          supabase.from("profiles").update({ settings: { ...settings, initialized: true } }).eq("id", authId).then(() => {});
        }
        setProfile({ name: data?.name ?? "", isAdmin: !!data?.is_admin, settings });
      });
    return () => {
      cancelled = true;
    };
  }, [supabase, authId]);

  const user: User | null = authUser
    ? { id: authUser.id, name: profile?.name ?? "", email: authUser.email ?? "", isAdmin: profile?.isAdmin ?? false, createdAt: authUser.created_at, pendingEmail: authUser.new_email || undefined }
    : null;

  useEffect(() => {
    let loaded: State | null = null;
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) loaded = JSON.parse(raw) as State;
    } catch {
      loaded = null;
    }
    // One-time: accounts created before sample data existed get it added, so the dashboard has something to show.
    try {
      if (loaded && !localStorage.getItem("wickwise:sample-data-v1")) {
        localStorage.setItem("wickwise:sample-data-v1", "1");
        if (loaded.journal.length < 5) loaded = { ...loaded, journal: [...loaded.journal, ...seedJournal().filter((e) => !loaded!.journal.some((x) => x.id === e.id))] };
        if (loaded.analyses.length < 3) loaded = { ...loaded, analyses: [...loaded.analyses, ...seedAnalyses().filter((a) => !loaded!.analyses.some((x) => x.id === a.id))] };
      }
    } catch {
      /* ignore */
    }
    // Old demo data may contain times later than now: move them into the past.
    if (loaded) loaded = { ...loaded, analyses: loaded.analyses.map((a, i) => ({ ...a, createdAt: notInFuture(a.createdAt, i) })) };
    // Older saved states lack newer settings: fill in defaults.
    if (loaded) loaded = { ...loaded, settings: { ...seedSettings(), ...loaded.settings } };
    setState(loaded ?? demoState());
  }, []);

  useEffect(() => {
    if (!state) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Quota exceeded (large chart images). Drop images from older analyses and retry once.
      try {
        const slim = { ...state, analyses: state.analyses.map((a, i) => (i < 3 ? a : { ...a, imageUrl: null })) };
        localStorage.setItem(STORAGE_KEY, JSON.stringify(slim));
      } catch {
        /* give up silently; state stays in memory */
      }
    }
  }, [state]);

  const update = useCallback((fn: (s: State) => State) => setState((s) => (s ? fn(s) : s)), []);

  const base = state ?? demoState();
  // Settings come from the profile once signed in (database); the local copy is only the fallback before that.
  // Analyses carry the id of their journal entry (derived from the journal rows).
  const analysesView = liveAnalyses.map((a) => ({ ...a, journalEntryId: journal.find((j) => j.analysisId === a.id)?.id ?? null }));
  const s: State = { ...base, settings: profile?.settings ?? base.settings, subscription: liveSub, usage: liveUsage, analyses: analysesView };
  // Display preferences reach the formatters before any child renders.
  setFormatPrefs(s.settings);
  const limit = s.subscription ? PLAN_LIMITS[s.subscription.plan].monthly : 0;

  const canAnalyze: Store["canAnalyze"] =
    !s.subscription || s.subscription.status !== "active"
      ? { ok: false, reason: "no_subscription" }
      : s.usage.month >= limit
        ? { ok: false, reason: "monthly_limit" }
        : { ok: true };

  const store = useMemo<Store>(
    () => ({
      ...s,
      user,
      journal,
      session: !!authUser,
      emailVerified: !!authUser?.email_confirmed_at,
      ready: state !== null && authUser !== undefined && (authUser === null || (profile !== null && journalReady && accountReady)),
      limit,
      canAnalyze,

      async login(email, password) {
        const { error } = await supabase.auth.signInWithPassword({ email, password, options: { captchaToken: takeCaptchaToken() } });
        if (error) throw new Error(error.message.toLowerCase().includes("confirm") ? "Confirm your email first. Check your inbox for the link." : "Email or password is wrong.");
      },

      async signup(name, email, password) {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: { data: { name }, emailRedirectTo: `${window.location.origin}/auth/callback`, captchaToken: takeCaptchaToken() },
        });
        if (error) throw new Error(error.message.toLowerCase().includes("already") ? "An account with this email already exists. Log in instead." : error.message);
        // With email confirmation on, no session exists until the link is clicked.
        return { needsConfirmation: !data.session };
      },

      async resendConfirmation(email) {
        const { error } = await supabase.auth.resend({ type: "signup", email, options: { emailRedirectTo: `${window.location.origin}/auth/callback`, captchaToken: takeCaptchaToken() } });
        if (error) throw new Error("Could not send the email. Try again in a minute.");
      },

      async signInWithGoogle() {
        const { error } = await supabase.auth.signInWithOAuth({ provider: "google", options: { redirectTo: `${window.location.origin}/auth/callback` } });
        if (error) throw new Error("Google sign-in is not set up yet. Use your email instead.");
      },

      async logout() {
        await supabase.auth.signOut();
      },

      async requestPasswordReset(email) {
        // Always resolves, so the screen does not reveal whether an account exists.
        await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${window.location.origin}/auth/callback?next=/reset-password`, captchaToken: takeCaptchaToken() });
      },

      // Stripe Checkout: the browser leaves for the hosted page and comes back with ?checkout=success.
      async choosePlan(plan, returnTo = "/billing") {
        const res = await fetch("/api/stripe/checkout", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ plan, returnTo }) });
        const data = (await res.json().catch(() => ({}))) as { url?: string };
        if (!res.ok || !data.url) throw new Error("Could not start the checkout.");
        window.location.href = data.url;
        await new Promise<never>(() => {}); // the page is unloading; nothing should run after this
      },

      async changePlan(plan) {
        const current = s.subscription;
        if (!current) return "upgraded";
        const up = PLAN_LIMITS[plan].monthly > PLAN_LIMITS[current.plan].monthly;
        const res = await fetch("/api/stripe/change", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ plan }) });
        if (!res.ok) throw new Error("Could not change the plan.");
        await loadAccount();
        return up ? "upgraded" : "scheduled";
      },

      async previewUpgrade(plan) {
        const res = await fetch("/api/stripe/change", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ plan, preview: true }) });
        const data = (await res.json().catch(() => ({}))) as { amount?: number };
        if (!res.ok || typeof data.amount !== "number") throw new Error("Could not get the price.");
        return data.amount;
      },

      async openBillingPortal() {
        const res = await fetch("/api/stripe/portal", { method: "POST" });
        const data = (await res.json().catch(() => ({}))) as { url?: string };
        if (!res.ok || !data.url) throw new Error("Could not open the billing portal.");
        window.location.href = data.url;
      },

      async analyze({ file, context }) {
        const started = Date.now();
        const form = new FormData();
        form.append("image", file);
        form.append("context", context);
        let res: Response;
        try {
          res = await fetch("/api/analyze", { method: "POST", body: form });
        } catch {
          throw new Error("ai_unavailable");
        }
        // The thinking phase lasts at least ANALYSIS_MS, whatever the outcome, so the screen behaves the same every time.
        await sleep(Math.max(0, ANALYSIS_MS - (Date.now() - started)));
        if (!res.ok) {
          const body = (await res.json().catch(() => ({}))) as { error?: string };
          const known: AnalyzeError[] = ["no_subscription", "monthly_limit", "rate_limited", "not_a_chart", "file_type", "file_size", "ai_declined", "suspended", "email_not_confirmed"];
          // A rejected non-chart still counts as an analysis (the model call costs money), so the meter moves too.
          if (body.error === "not_a_chart") setLiveUsage((u) => ({ month: u.month + 1, today: u.today + 1 }));
          throw new Error(known.includes(body.error as AnalyzeError) ? (body.error as string) : "ai_unavailable");
        }
        const { analysis } = (await res.json()) as { analysis: Analysis };
        setLiveAnalyses((list) => [analysis, ...list]);
        setLiveUsage((u) => ({ month: u.month + 1, today: u.today + 1 }));
        return analysis;
      },

      addJournalEntry(e) {
        // The id is created here so callers can use it at once; the row is written in the background.
        const entry: JournalEntry = { ...e, id: crypto.randomUUID(), analysisId: isUuid(e.analysisId) ? e.analysisId : null };
        setJournal((j) => [entry, ...j]);
        supabase
          .from("journal_entries")
          .insert({ id: entry.id, ...toRow(entry) })
          .then(({ error }) => {
            if (error) {
              console.error("Saving the trade failed", error.message);
              loadJournal();
            }
          });
        return entry;
      },

      updateJournalEntry(id, patch) {
        setJournal((j) => j.map((x) => (x.id === id ? { ...x, ...patch } : x)));
        supabase
          .from("journal_entries")
          .update(toRow(patch))
          .eq("id", id)
          .then(({ error }) => {
            if (error) {
              console.error("Updating the trade failed", error.message);
              loadJournal();
            }
          });
      },

      deleteJournalEntry(id) {
        setJournal((j) => j.filter((x) => x.id !== id));
        supabase
          .from("journal_entries")
          .delete()
          .eq("id", id)
          .then(({ error }) => {
            if (error) {
              console.error("Deleting the trade failed", error.message);
              loadJournal();
            }
          });
      },

      journalFromAnalysis(analysisId) {
        const a = s.analyses.find((x) => x.id === analysisId);
        if (!a || a.verdict === "none" || a.entry === null || a.stopLoss === null || a.takeProfit === null) return null;
        const entry: JournalEntry = {
          id: crypto.randomUUID(),
          date: new Date().toISOString(),
          pair: a.pair,
          direction: a.verdict,
          entry: a.entry,
          stopLoss: a.stopLoss,
          takeProfit: a.takeProfit,
          result: "open",
          pnl: null,
          notes: `From analysis on ${a.timeframe}.`,
          analysisId: a.id,
        };
        setJournal((j) => [entry, ...j]);
        supabase
          .from("journal_entries")
          .insert({ id: entry.id, ...toRow(entry) })
          .then(({ error }) => {
            if (error) {
              console.error("Saving the trade failed", error.message);
              loadJournal();
            }
          });
        return entry;
      },

      updateSettings(patch) {
        if (!authUser || !profile) return;
        const next = { ...profile.settings, ...patch };
        setProfile({ ...profile, settings: next });
        supabase
          .from("profiles")
          .update({ settings: { ...next, initialized: true } })
          .eq("id", authUser.id)
          .then(({ error }) => {
            if (error) console.error("Saving settings failed", error.message);
          });
      },

      async updateProfile(patch) {
        if (!authUser) return;
        if (patch.name !== undefined && patch.name !== (profile?.name ?? "")) {
          const { error } = await supabase.from("profiles").update({ name: patch.name }).eq("id", authUser.id);
          if (!error) setProfile((p) => (p ? { ...p, name: patch.name! } : p));
        }
        // The login email only changes after the confirmation mail: until then the new address is pending (new_email).
        if (patch.email !== undefined && patch.email !== authUser.email) {
          await supabase.auth.updateUser({ email: patch.email }, { emailRedirectTo: `${window.location.origin}/auth/callback` });
          const { data } = await supabase.auth.getUser();
          if (data.user) setAuthUser(data.user);
        }
      },

      async changePassword(current, next) {
        const email = authUser?.email;
        if (!email) return { ok: false, error: "wrong_password" };
        const check = await supabase.auth.signInWithPassword({ email, password: current });
        if (check.error) return { ok: false, error: "wrong_password" };
        const { error } = await supabase.auth.updateUser({ password: next });
        return error ? { ok: false, error: "wrong_password" } : { ok: true };
      },

      async deleteAccount() {
        const res = await fetch("/api/account", { method: "DELETE" });
        if (!res.ok) throw new Error("Could not delete the account. Try again.");
        try {
          localStorage.removeItem(STORAGE_KEY);
        } catch {
          /* ignore */
        }
        await supabase.auth.signOut();
        setJournal([]);
        setState({ ...demoState(), user: null, session: false, subscription: null, analyses: [], journal: [] });
      },
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [state, authUser, profile, journal, journalReady, liveSub, liveUsage, liveAnalyses, accountReady],
  );

  return <StoreContext.Provider value={store}>{children}</StoreContext.Provider>;
}

export function useStore(): Store {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error("useStore must be used inside StoreProvider");
  return ctx;
}
