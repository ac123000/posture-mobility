import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowRight, SendHorizontal } from "lucide-react";
import Shell, { StopCard } from "@/components/brand/Shell";
import ChatBubble from "@/components/chat/ChatBubble";
import TypingDots from "@/components/chat/TypingDots";
import OptionPicker from "@/components/chat/OptionPicker";
import ActionButton from "@/components/common/ActionButton";
import { useFlow } from "@/lib/flow";
import { SLOTS, applyPicks, chatLanguage, runIntakeTurn, runOpening, slotsToTags } from "@/lib/coach";

const EMPTY_STATE = { slots: {}, status: "active" };

export default function Chat() {
  const navigate = useNavigate();
  const { ready, consent, chat, history, profile, update } = useFlow();
  const [messages, setMessages] = useState(() => chat?.messages ?? []);
  const [agent, setAgent] = useState(() => chat?.agent ?? EMPTY_STATE);
  const [draft, setDraft] = useState("");
  const [typing, setTyping] = useState(false);
  const [error, setError] = useState(false);
  const retry = useRef(null); // re-sends the last message or tap after "coach unavailable"
  const scroller = useRef(null);
  const input = useRef(null);

  const returningProfile = history.length && profile?.focus ? profile : null;

  useEffect(() => {
    if (ready && !consent) navigate("/", { replace: true });
  }, [ready, consent, navigate]);

  const opened = useRef(false);
  useEffect(() => {
    if (!ready || messages.length || opened.current) return;
    opened.current = true;
    setTyping(true);
    runOpening({ ctx: { history, profile: returningProfile } })
      .then(({ text, ui }) => {
        setMessages((m) => (m.length ? m : [{ role: "assistant", text }]));
        if (ui) setAgent((a) => ({ ...a, ui }));
      })
      .finally(() => setTyping(false));
  }, [ready, messages.length, returningProfile, history]);

  useEffect(() => {
    const node = scroller.current;
    if (node) node.scrollTop = node.scrollHeight;
  }, [messages, typing]);

  const lang = chatLanguage(messages, returningProfile);
  const ctx = { history, profile: returningProfile };

  const runTurn = async (nextMessages, stateBefore, undo) => {
    setMessages(nextMessages);
    setAgent({ ...stateBefore, ui: null });
    setTyping(true);
    setError(false);
    try {
      const out = await runIntakeTurn({ messages: nextMessages, state: stateBefore, ctx });
      const finalMessages = [...nextMessages, { role: "assistant", text: out.reply }];
      setMessages(finalMessages);
      setAgent(out.state);
      const patch = { chat: { messages: finalMessages, agent: out.state, done: out.state.status === "done" } };
      if (out.state.status === "done") {
        const s = out.state.slots;
        patch.chat.tags = slotsToTags(s);
        patch.profile = { focus: s.focus, feeling: s.feeling, duration: s.duration, avoid: s.avoid };
      }
      update(patch);
      if (out.state.status === "active" && !out.state.ui) setTimeout(() => input.current?.focus(), 0);
    } catch {
      undo();
      setError(true);
    } finally {
      setTyping(false);
    }
  };

  const send = (again) => {
    const text = (typeof again === "string" ? again : draft).trim();
    if (!text || typing || agent.status !== "active") return;
    const before = agent;
    const prev = messages;
    setDraft("");
    retry.current = () => send(text);
    runTurn([...messages, { role: "user", text }], { ...agent, ui: null }, () => {
      setMessages(prev);
      setAgent(before);
      setDraft("");
    });
  };

  const tap = (picks) => {
    if (typing || !agent.ui) return;
    const before = agent;
    const prev = messages;
    const { state, text } = applyPicks(agent, agent.ui, picks, ctx, lang);
    if (!text) return;
    retry.current = () => tap(picks);
    runTurn([...messages, { role: "user", text, tapped: true }], state, () => {
      setMessages(prev);
      setAgent(before);
    });
  };

  const proceed = () => {
    update({ safety: null, plan: null });
    navigate("/safety");
  };

  const answered = SLOTS.filter((s) => agent.slots[s]).length;

  return (
    <Shell step={1}>
      <h1 className="font-serif text-[32px] leading-[1.05] tracking-tight">How are you feeling today?</h1>
      <p className="mt-1.5 text-[13px] leading-relaxed text-brand-slate">Type like you'd text a friend. Short answers are fine.</p>

      <div className="mt-4 flex items-center gap-2" aria-label={`${answered} of ${SLOTS.length} answered`}>
        <div className="flex flex-1 gap-1">
          {SLOTS.map((s) => (
            <span key={s} className={`h-1.5 flex-1 rounded-full ${agent.slots[s] ? "bg-brand-aqua" : "bg-brand-ink/10"}`} />
          ))}
        </div>
        <span className="text-[11px] font-bold text-brand-slate">{answered} of {SLOTS.length}</span>
      </div>

      <div
        ref={scroller}
        className="no-scrollbar mt-3 max-h-[58vh] min-h-[320px] space-y-2.5 overflow-y-auto rounded-3xl border border-brand-ink/10 bg-white/45 p-3.5"
        aria-live="polite"
      >
        {messages.map((m, i) => (
          <ChatBubble key={i} role={m.role}>
            {m.text}
          </ChatBubble>
        ))}
        {agent.ui && !typing && agent.status === "active" && <OptionPicker ui={agent.ui} lang={lang} disabled={typing} onSubmit={tap} />}
        {typing && (
          <div className="flex">
            <TypingDots />
          </div>
        )}
      </div>

      {agent.status === "safety" ? (
        <StopCard
          title="Let's pause here."
          actions={[
            <ActionButton key="home" onClick={() => navigate("/")}>
              Back to home
            </ActionButton>,
          ]}
        >
          A home routine isn't the right fit today. If you have new numbness around the groin, new bladder or bowel
          changes, or sudden leg weakness, get urgent care now.
        </StopCard>
      ) : (
        <div className="mt-3 rounded-3xl border border-brand-ink/12 bg-brand-paper p-3 shadow-[0_18px_40px_-30px_rgba(11,42,46,0.5)]">
          {agent.status === "done" ? (
            <ActionButton onClick={proceed}>
              Quick safety check
              <ArrowRight className="h-4 w-4" strokeWidth={2.6} />
            </ActionButton>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                send();
              }}
              className="flex items-end gap-2"
            >
              <label htmlFor="msg" className="sr-only">
                Your message
              </label>
              <textarea
                id="msg"
                ref={input}
                rows={2}
                value={draft}
                onChange={(e) => setDraft(e.target.value.slice(0, 500))}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    send();
                  }
                }}
                className="min-h-[52px] flex-1 resize-none rounded-2xl border border-brand-ink/15 bg-white px-3.5 py-3 text-[16px] leading-relaxed text-brand-ink outline-none placeholder:text-brand-slate/50 focus:border-brand-aqua"
              />
              <button
                type="submit"
                disabled={!draft.trim() || typing}
                aria-label="Send"
                className="grid h-[52px] w-[52px] shrink-0 place-items-center rounded-2xl bg-brand-ink text-brand-cream transition disabled:bg-brand-ink/25"
              >
                <SendHorizontal className="h-5 w-5" strokeWidth={2.4} />
              </button>
            </form>
          )}
          {error && (
            <div className="mt-2 flex items-center justify-between gap-2 rounded-2xl bg-brand-coral/15 px-3 py-2">
              <p className="text-[12px] font-semibold text-[#7A3416]">
                Sorry, the coach isn't available right now. Please try again in a few minutes.
              </p>
              {retry.current && (
                <button
                  type="button"
                  onClick={() => retry.current?.()}
                  className="shrink-0 rounded-full bg-brand-ink px-3 py-1 text-[12px] font-bold text-brand-cream"
                >
                  Try again
                </button>
              )}
            </div>
          )}
        </div>
      )}
      <p className="mt-2.5 text-center text-[11px] text-brand-slate/70">Saved in this browser only.</p>
    </Shell>
  );
}
