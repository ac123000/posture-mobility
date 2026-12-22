import { createContext, useContext, useEffect, useMemo, useState } from "react";

// Everything lives in this browser (no account). See PRD: "Where user data lives".
const STORAGE_KEY = "pmt.flow.v2";

// One run = one session, from chat to check-in.
const EMPTY_RUN = {
  chat: null, // { messages, tags, done }
  safety: null, // { flags, at }
  plan: null, // { title, note, items, totalSeconds }
  session: null, // { outcome, items, discomfortEvents, completedAt }
  checkin: null, // { stiffness, note, skipped }
};

const EMPTY = {
  clientId: null,
  consent: null, // { at }
  lastCheck: null, // { tests: {head, arms, hips}, patterns, at }
  profile: null, // latest focus / duration / avoid, carried over for returning users
  history: [], // [{ at, stiffness, testsPassed, areas, outcome, discomfortCount }]
  ...EMPTY_RUN,
};

const FlowContext = createContext(null);

export function FlowProvider({ children }) {
  const [state, setState] = useState(EMPTY);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) setState({ ...EMPTY, ...JSON.parse(raw) });
    } catch {
      /* unreadable local state: start fresh */
    }
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      /* storage may be unavailable (private mode) */
    }
  }, [state, ready]);

  const value = useMemo(
    () => ({
      ...state,
      ready,
      isReturning: state.history.length > 0,
      update: (patch) => setState((prev) => ({ ...prev, ...patch })),
      newRun: () => setState((prev) => ({ ...prev, ...EMPTY_RUN })),
      forgetEverything: () => {
        setState(EMPTY);
        try {
          window.localStorage.removeItem(STORAGE_KEY);
        } catch {
          /* noop */
        }
      },
    }),
    [state, ready]
  );

  return <FlowContext.Provider value={value}>{children}</FlowContext.Provider>;
}

export function useFlow() {
  const ctx = useContext(FlowContext);
  if (!ctx) throw new Error("useFlow must be used inside FlowProvider");
  return ctx;
}

export function newClientId() {
  return typeof crypto !== "undefined" && crypto.randomUUID ? crypto.randomUUID() : `c-${Date.now()}`;
}

const WEEK = 7 * 24 * 60 * 60 * 1000;
export function movementCheckDue(lastCheck) {
  if (!lastCheck?.at) return true;
  return Date.now() - new Date(lastCheck.at).getTime() > WEEK;
}
