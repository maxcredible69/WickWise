"use client";

// Frontend-only data layer. Everything lives in localStorage so the UI can be
// built and tested without a backend. Each action maps to a future server call
// (Supabase query, Stripe checkout, analysis route); keep the signatures when swapping.

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import type { AdminUserRow, Analysis, JournalEntry, Plan, Settings, Subscription, Usage, User } from "./types";
import { DAILY_CAP, PLAN_LIMITS } from "./types";
import { notInFuture, seedAdminUsers, seedAnalyses, seedJournal, seedSettings, seedSubscription, seedUsage, seedUser } from "./seed";
import { generateMockAnalysis } from "./mock-analysis";
import { setFormatPrefs } from "./format";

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
  adminUsers: AdminUserRow[];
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
    adminUsers: seedAdminUsers(),
  };
}

const uid = (p: string) => `${p}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export type AnalyzeError = "no_subscription" | "monthly_limit" | "daily_limit" | "not_a_chart";

export interface Store extends State {
  ready: boolean;
  limit: number;
  canAnalyze: { ok: true } | { ok: false; reason: AnalyzeError };
  login(email: string, password: string): Promise<void>;
  signup(name: string, email: string, password: string): Promise<void>;
  verifyEmail(): void;
  logout(): void;
  requestPasswordReset(email: string): Promise<void>;
  choosePlan(plan: Plan): Promise<void>;
  /** Active subscription: upgrade now (prorated, period unchanged) or schedule a downgrade for the period end. */
  changePlan(plan: Plan): Promise<"upgraded" | "scheduled">;
  cancelSubscription(): void;
  analyze(input: { imageUrl: string; context: string; looksLikeChart: boolean }): Promise<Analysis>;
  addJournalEntry(e: Omit<JournalEntry, "id">): JournalEntry;
  updateJournalEntry(id: string, patch: Partial<JournalEntry>): void;
  deleteJournalEntry(id: string): void;
  journalFromAnalysis(analysisId: string): JournalEntry | null;
  updateSettings(patch: Partial<Settings>): void;
  updateProfile(patch: { name?: string; email?: string }): void;
  /** Demo: a current password of "wrongpass" is rejected, so the inline error path can be seen. The real app re-authenticates with Supabase. */
  changePassword(current: string, next: string): Promise<{ ok: true } | { ok: false; error: "wrong_password" }>;
  deleteAccount(): void;
  toggleSuspend(userId: string): void;
  resetDemo(withPlan: boolean): void;
}

const StoreContext = createContext<Store | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<State | null>(null);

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

  const s = state ?? demoState();
  // Display preferences reach the formatters before any child renders.
  setFormatPrefs(s.settings);
  const limit = s.subscription ? PLAN_LIMITS[s.subscription.plan].monthly : 0;

  const canAnalyze: Store["canAnalyze"] =
    !s.subscription || s.subscription.status !== "active"
      ? { ok: false, reason: "no_subscription" }
      : s.usage.month >= limit
        ? { ok: false, reason: "monthly_limit" }
        : s.usage.today >= DAILY_CAP
          ? { ok: false, reason: "daily_limit" }
          : { ok: true };

  const store = useMemo<Store>(
    () => ({
      ...s,
      ready: state !== null,
      limit,
      canAnalyze,

      async login(email) {
        await sleep(500);
        update((st) => ({ ...st, session: true, user: st.user ? { ...st.user, email: st.user.email || email } : { ...seedUser(), email } }));
      },

      async signup(name, email) {
        await sleep(600);
        update((st) => ({
          ...demoState(),
          adminUsers: st.adminUsers,
          user: { id: uid("u"), name, email, isAdmin: false, createdAt: new Date().toISOString() },
          session: true,
          emailVerified: false,
          subscription: null,
          usage: { month: 0, today: 0 },
          // Demo: a new account starts with sample history so the dashboard is not empty.
          analyses: seedAnalyses(),
          journal: seedJournal(),
        }));
      },

      verifyEmail() {
        update((st) => ({ ...st, emailVerified: true }));
      },

      logout() {
        update((st) => ({ ...st, session: false }));
      },

      async requestPasswordReset() {
        await sleep(500);
      },

      async choosePlan(plan) {
        await sleep(700); // Stripe Checkout redirect in the real app
        const now = new Date();
        update((st) => ({
          ...st,
          subscription: {
            plan,
            status: "active",
            periodStart: now.toISOString(),
            periodEnd: new Date(now.getFullYear(), now.getMonth() + 1, now.getDate()).toISOString(),
          },
        }));
      },

      async changePlan(plan) {
        await sleep(700); // Stripe subscription update in the real app
        const current = s.subscription;
        if (!current) return "upgraded";
        const up = PLAN_LIMITS[plan].monthly > PLAN_LIMITS[current.plan].monthly;
        update((st) =>
          st.subscription
            ? { ...st, subscription: up ? { ...st.subscription, plan, pendingPlan: undefined } : { ...st.subscription, pendingPlan: plan === st.subscription.plan ? undefined : plan } }
            : st,
        );
        return up ? "upgraded" : "scheduled";
      },

      cancelSubscription() {
        update((st) => (st.subscription ? { ...st, subscription: { ...st.subscription, status: "canceled" } } : st));
      },

      async analyze({ imageUrl, context, looksLikeChart }) {
        // Without a plan the request still "runs", then the paywall takes over (server returns 402 later).
        if (!canAnalyze.ok && canAnalyze.reason !== "no_subscription") throw new Error(canAnalyze.reason);
        await sleep(ANALYSIS_MS);
        // A non-chart image is rejected first and never counts against the monthly or daily limit.
        if (!looksLikeChart) throw new Error("not_a_chart");
        if (!canAnalyze.ok) throw new Error(canAnalyze.reason);
        const mode = s.subscription?.plan === "ultra" ? "deep" : "standard";
        const analysis = generateMockAnalysis({ id: uid("a"), imageUrl, context, mode });
        update((st) => ({
          ...st,
          analyses: [analysis, ...st.analyses],
          usage: { month: st.usage.month + 1, today: st.usage.today + 1 },
        }));
        return analysis;
      },

      addJournalEntry(e) {
        const entry = { ...e, id: uid("j") };
        update((st) => ({ ...st, journal: [entry, ...st.journal] }));
        return entry;
      },

      updateJournalEntry(id, patch) {
        update((st) => ({ ...st, journal: st.journal.map((j) => (j.id === id ? { ...j, ...patch } : j)) }));
      },

      deleteJournalEntry(id) {
        update((st) => ({
          ...st,
          journal: st.journal.filter((j) => j.id !== id),
          analyses: st.analyses.map((a) => (a.journalEntryId === id ? { ...a, journalEntryId: null } : a)),
        }));
      },

      journalFromAnalysis(analysisId) {
        const a = s.analyses.find((x) => x.id === analysisId);
        if (!a || a.verdict === "none" || a.entry === null || a.stopLoss === null || a.tp1 === null) return null;
        const entry: JournalEntry = {
          id: uid("j"),
          date: new Date().toISOString(),
          pair: a.pair,
          direction: a.verdict,
          entry: a.entry,
          stopLoss: a.stopLoss,
          takeProfit: a.tp1,
          result: "open",
          pnl: null,
          notes: `From analysis on ${a.timeframe}.`,
          analysisId: a.id,
        };
        update((st) => ({
          ...st,
          journal: [entry, ...st.journal],
          analyses: st.analyses.map((x) => (x.id === analysisId ? { ...x, journalEntryId: entry.id } : x)),
        }));
        return entry;
      },

      updateSettings(patch) {
        update((st) => ({ ...st, settings: { ...st.settings, ...patch } }));
      },

      updateProfile(patch) {
        update((st) => {
          if (!st.user) return st;
          const user = { ...st.user };
          if (patch.name !== undefined) user.name = patch.name;
          // The login email only changes after the confirmation mail: until then the new address is pending.
          if (patch.email !== undefined) user.pendingEmail = patch.email !== st.user.email ? patch.email : undefined;
          return { ...st, user };
        });
      },

      async changePassword(current) {
        await sleep(600);
        return current === "wrongpass" ? { ok: false, error: "wrong_password" } : { ok: true };
      },

      deleteAccount() {
        try {
          localStorage.removeItem(STORAGE_KEY);
        } catch {
          /* ignore */
        }
        setState({ ...demoState(), user: null, session: false, subscription: null, analyses: [], journal: [] });
      },

      toggleSuspend(userId) {
        update((st) => ({
          ...st,
          adminUsers: st.adminUsers.map((u) => (u.id === userId ? { ...u, suspended: !u.suspended } : u)),
        }));
      },

      resetDemo(withPlan) {
        setState({ ...demoState(withPlan), session: true });
      },
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [state],
  );

  return <StoreContext.Provider value={store}>{children}</StoreContext.Provider>;
}

export function useStore(): Store {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error("useStore must be used inside StoreProvider");
  return ctx;
}
