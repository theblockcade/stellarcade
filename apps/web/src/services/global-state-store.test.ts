import { describe, it, expect, beforeEach, vi } from "vitest";
import GlobalStateStore from "./global-state-store";
import {
  isBannerDismissed,
  persistBannerDismissal,
  getSavedFilterPresets,
  saveFilterPreset,
  deleteSavedFilterPreset,
  getTableDensityPreference,
  persistTableDensityPreference,
  clearDashboardSessionContext,
} from "./global-state-store";

/**
 * Ported from frontend/tests/global-state.test.ts, minus the two cases that
 * exercise NetworkGuardBanner / ErrorNotice component integration — those
 * components aren't ported yet (see MIGRATION.md). The store-level banner
 * dismissal logic those tests exercised indirectly is still covered here
 * directly via isBannerDismissed/persistBannerDismissal.
 */

beforeEach(() => {
  vi.clearAllMocks();
  localStorage.clear();
});

describe("GlobalStateStore", () => {
  it("initializes with defaults and persists auth/flags", () => {
    const store = new GlobalStateStore({ storageKey: "test_state" });
    expect(store.getState().auth.isAuthenticated).toBe(false);

    store.dispatch({
      type: "AUTH_SET",
      payload: { userId: "u1", token: "t1" },
    });
    store.dispatch({
      type: "FLAGS_SET",
      payload: { key: "feature_x", value: true },
    });

    const raw = JSON.parse(localStorage.getItem("test_state") as string);
    expect(raw.auth.userId).toBe("u1");
    expect(raw.flags.feature_x).toBe(true);
  });

  it("clears wallet as ephemeral and does not persist", () => {
    const store = new GlobalStateStore({ storageKey: "test_state2" });
    store.dispatch({
      type: "WALLET_SET",
      payload: {
        meta: {
          address: "GABC",
          provider: { id: "m", name: "m" },
          network: "TESTNET",
          connectedAt: Date.now(),
        },
      } as any,
    });
    const raw = JSON.parse(localStorage.getItem("test_state2") as string);
    expect(raw.wallet).toBeUndefined();
  });

  it("persists and restores banner dismissals by key and identity", () => {
    expect(isBannerDismissed("network-guard-banner", "testnet:v1")).toBe(false);

    persistBannerDismissal("network-guard-banner", "testnet:v1", true);
    expect(isBannerDismissed("network-guard-banner", "testnet:v1")).toBe(true);
  });

  it("resets dismissal when banner identity changes", () => {
    persistBannerDismissal("network-guard-banner", "testnet:v1", true);
    expect(isBannerDismissed("network-guard-banner", "testnet:v1")).toBe(true);
    expect(isBannerDismissed("network-guard-banner", "testnet:v2")).toBe(false);
  });

  it("persists and restores pending transactions", () => {
    const store = new GlobalStateStore({ storageKey: "pending_tx_test" });
    const snapshot = {
      operation: "swap.play",
      phase: "CONFIRMING",
      startedAt: Date.now(),
      updatedAt: Date.now(),
    };

    store.dispatch({
      type: "PENDING_TX_SET",
      payload: { snapshot },
    });

    const store2 = new GlobalStateStore({ storageKey: "pending_tx_test" });
    expect(store2.getState().pendingTransaction).toEqual(snapshot);
  });

  it("invalidates stale pending transactions after 30 minutes", async () => {
    const started = Date.now() - 31 * 60 * 1000;

    const payload = {
      auth: { isAuthenticated: false },
      flags: {},
      pendingTransaction: {
        operation: "swap.play",
        phase: "SUBMITTING",
        startedAt: started,
        updatedAt: started,
      },
      storedAt: started,
    };
    localStorage.setItem("stale_tx_test", JSON.stringify(payload));

    const store2 = new GlobalStateStore({ storageKey: "stale_tx_test" });
    expect(store2.getState().pendingTransaction).toBeNull();
  });

  it("saves and restores filter presets by scope", () => {
    const saved = saveFilterPreset("events", "High signal", ["coin_flip", "transfer"]);
    expect(saved?.name).toBe("High signal");

    const presets = getSavedFilterPresets("events");
    expect(presets).toHaveLength(1);
    expect(presets[0].values).toEqual(["coin_flip", "transfer"]);
  });

  it("deletes saved presets without affecting other scopes", () => {
    const first = saveFilterPreset("events", "Errors", ["error"]);
    saveFilterPreset("activity", "Wins", ["win"]);

    deleteSavedFilterPreset("events", first?.id ?? "");

    expect(getSavedFilterPresets("events")).toEqual([]);
    expect(getSavedFilterPresets("activity")).toHaveLength(1);
  });

  it("overwrites deterministic preset ids within the same scope", () => {
    saveFilterPreset("events", "Focus", ["coin_flip"]);
    saveFilterPreset("events", "Focus", ["transfer"]);

    const presets = getSavedFilterPresets("events");
    expect(presets).toHaveLength(1);
    expect(presets[0].values).toEqual(["transfer"]);
  });

  it("persists and restores table density preferences by scope", () => {
    expect(getTableDensityPreference("leaderboard")).toBe("standard");

    persistTableDensityPreference("leaderboard", "compact");

    expect(getTableDensityPreference("leaderboard")).toBe("compact");
    expect(getTableDensityPreference("events")).toBe("standard");
  });
});

describe("dashboard browser storage outcomes", () => {
  const seen = "stc_dashboard_session_seen_v1";
  const context = "stc_dashboard_last_context_v1";

  beforeEach(() => {
    sessionStorage.clear();
  });

  it("returns the stored standard value even when the requested fallback is compact", () => {
    expect(persistTableDensityPreference("dashboard-surfaces", "standard")).toBe(true);
    expect(getTableDensityPreference("dashboard-surfaces", "compact")).toBe("standard");
  });

  it("returns false for a failed storage write without replacing the prior value", () => {
    expect(persistTableDensityPreference("dashboard-surfaces", "standard")).toBe(true);
    const spy = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new DOMException("Synthetic write blocked", "QuotaExceededError");
    });
    try {
      expect(persistTableDensityPreference("dashboard-surfaces", "compact")).toBe(false);
      expect(getTableDensityPreference("dashboard-surfaces")).toBe("standard");
    } finally {
      spy.mockRestore();
    }
  });

  it("reports an unconfirmed write as false", () => {
    const spy = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {});
    try {
      expect(persistTableDensityPreference("dashboard-surfaces", "compact")).toBe(false);
    } finally {
      spy.mockRestore();
    }
  });

  it("handles unavailable browser storage getters", () => {
    const spy = vi.spyOn(window, "localStorage", "get").mockImplementation(() => {
      throw new DOMException("Synthetic access blocked", "SecurityError");
    });
    try {
      expect(getTableDensityPreference("dashboard-surfaces", "compact")).toBe("compact");
      expect(persistTableDensityPreference("dashboard-surfaces", "standard")).toBe(false);
    } finally {
      spy.mockRestore();
    }
  });

  it("only clears the two dashboard session keys and keeps local and unrelated storage", () => {
    sessionStorage.setItem(seen, "true");
    sessionStorage.setItem(context, "synthetic");
    sessionStorage.setItem("unrelated", "keep");
    localStorage.setItem(seen, "local");
    localStorage.setItem(context, "local-context");
    expect(clearDashboardSessionContext()).toBe("cleared");
    expect(sessionStorage.getItem(seen)).toBeNull();
    expect(sessionStorage.getItem(context)).toBeNull();
    expect(sessionStorage.getItem("unrelated")).toBe("keep");
    expect(localStorage.getItem(seen)).toBe("local");
    expect(localStorage.getItem(context)).toBe("local-context");
    expect(clearDashboardSessionContext()).toBe("empty");
  });

  it("returns partial if one context key cannot be removed", () => {
    sessionStorage.setItem(seen, "true");
    sessionStorage.setItem(context, "synthetic");
    const remove = Storage.prototype.removeItem;
    const spy = vi.spyOn(Storage.prototype, "removeItem").mockImplementation(function (this: Storage, key) {
      if (key === context) throw new DOMException("Synthetic denial", "SecurityError");
      remove.call(this, key);
    });
    try {
      expect(clearDashboardSessionContext()).toBe("partial");
      expect(sessionStorage.getItem(seen)).toBeNull();
      expect(sessionStorage.getItem(context)).toBe("synthetic");
    } finally {
      spy.mockRestore();
    }
  });

  it("returns unavailable if session storage itself is blocked", () => {
    const spy = vi.spyOn(window, "sessionStorage", "get").mockImplementation(() => {
      throw new DOMException("Synthetic blocked", "SecurityError");
    });
    try {
      expect(clearDashboardSessionContext()).toBe("unavailable");
    } finally {
      spy.mockRestore();
    }
  });
});
