import { useState } from "react";
import { Check, Lock } from "lucide-react";
import ActionButton from "@/components/common/ActionButton";
import ConsentCheck from "@/components/common/ConsentCheck";
import { HARDWARE_CODE, sendAccessRequest } from "@/lib/access";

const field =
  "mt-1.5 w-full rounded-2xl normal-case tracking-normal font-medium border border-brand-ink/15 bg-white px-3.5 py-3 text-[14px] text-brand-ink outline-none placeholder:text-brand-slate/50 focus:border-brand-aqua";

export default function HardwareSection() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [note, setNote] = useState("");
  const [status, setStatus] = useState("idle"); // idle | sending | sent | error
  const [code, setCode] = useState("");
  const [nda, setNda] = useState(false);
  const [codeError, setCodeError] = useState(false);
  const [unlocked, setUnlocked] = useState(false);

  const emailOk = /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email.trim());
  const canSend = name.trim() && emailOk && status !== "sending";

  const send = async (event) => {
    event.preventDefault();
    if (!canSend) return;
    setStatus("sending");
    try {
      await sendAccessRequest({ name: name.trim(), email: email.trim(), note: note.trim() });
      setStatus("sent");
    } catch {
      setStatus("error");
    }
  };

  const unlock = () => {
    if (code.trim().toUpperCase() === HARDWARE_CODE.toUpperCase()) {
      setUnlocked(true);
      setCodeError(false);
    } else {
      setCodeError(true);
    }
  };

  return (
    <section id="hardware" className="mt-10">
      <span className="rounded-full bg-brand-ink px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-brand-cream">
        Confidential · by invitation
      </span>
      <h2 className="mt-3 font-serif text-[30px] leading-tight">The equipment</h2>
      <p className="mt-1.5 text-[13px] leading-relaxed text-brand-slate">
        The software above runs on a mat today. The equipment it's built for is in development.
      </p>

      {/* one system: software feeds the equipment, the equipment feeds back */}
      <div className="mt-4 flex flex-wrap gap-2 text-[11.5px] font-bold text-brand-slate">
        <span className="rounded-full border border-brand-ink/15 bg-white/70 px-3 py-1.5">↓ Your routine goes to the equipment</span>
        <span className="rounded-full border border-brand-ink/15 bg-white/70 px-3 py-1.5">↑ How you moved shapes the next routine</span>
      </div>

      {unlocked ? (
        <div className="mt-4 overflow-hidden rounded-3xl bg-brand-ink p-4 text-brand-cream">
          <div className="grid aspect-video place-items-center rounded-2xl bg-white/10 text-[13px] font-semibold text-brand-cream/80">
            Hardware render
          </div>
          <ul className="mt-4 space-y-2 text-[13px] leading-relaxed">
            <li>Adjusts resistance to the plan the software builds.</li>
            <li>Sensors and camera check your form as you move.</li>
            <li>Every session feeds back into the next routine.</li>
          </ul>
        </div>
      ) : (
        <div className="relative mt-4 overflow-hidden rounded-3xl bg-brand-ink">
          <div aria-hidden="true" className="absolute inset-0 opacity-70 blur-2xl">
            <div className="absolute left-[8%] top-[18%] h-[22%] w-[55%] rounded-[40px] bg-brand-aqua" />
            <div className="absolute left-[20%] top-[55%] h-[10%] w-[45%] rounded-[20px] bg-brand-coral" />
            <div className="absolute right-[10%] top-[12%] h-[50%] w-[18%] rounded-[30px] bg-brand-teal" />
          </div>

          <div className="relative p-4 sm:p-6">
            <div className="rounded-3xl bg-brand-paper p-5 text-brand-ink">
              <div className="flex items-center gap-2.5">
                <span className="grid h-9 w-9 place-items-center rounded-xl bg-brand-ink text-brand-aqua">
                  <Lock className="h-4 w-4" strokeWidth={2.6} />
                </span>
                <h3 className="font-serif text-[24px] leading-tight">Patent pending</h3>
              </div>
              <p className="mt-2 text-[13px] leading-relaxed text-brand-slate">
                Leave your contact details and someone from our team will reach out.
              </p>

              {status === "sent" ? (
                <p className="mt-4 flex items-start gap-2 rounded-2xl bg-brand-aqua/20 p-3.5 text-[13px] font-semibold leading-relaxed">
                  <Check className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={3} />
                  Thanks. Someone from our team will reach out to you soon.
                </p>
              ) : (
                <form onSubmit={send} className="mt-4 space-y-3">
                  <label className="block text-[11px] font-bold uppercase tracking-[0.14em] text-brand-slate">
                    Name
                    <input className={field} value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name" autoComplete="name" />
                  </label>
                  <label className="block text-[11px] font-bold uppercase tracking-[0.14em] text-brand-slate">
                    Email
                    <input className={field} type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" autoComplete="email" />
                  </label>
                  <label className="block text-[11px] font-bold uppercase tracking-[0.14em] text-brand-slate">
                    What brings you here? <span className="normal-case tracking-normal text-brand-slate/70">(optional)</span>
                    <input className={field} value={note} onChange={(e) => setNote(e.target.value.slice(0, 300))} placeholder="Investor, partner, press…" />
                  </label>
                  {status === "error" && (
                    <p className="text-[12px] font-semibold text-[#A3471F]">That didn't send. Please try again in a moment.</p>
                  )}
                  <ActionButton type="submit" variant="aqua" disabled={!canSend}>
                    {status === "sending" ? "Sending…" : "Request access"}
                  </ActionButton>
                </form>
              )}

              <div className="my-5 h-px bg-brand-ink/10" />

              <p className="text-[12px] font-bold text-brand-slate">Already have an access code?</p>
              <input
                className={field}
                value={code}
                onChange={(e) => {
                  setCode(e.target.value);
                  setCodeError(false);
                }}
                placeholder="Enter your code"
                aria-label="Access code"
              />
              <div className="mt-2">
                <ConsentCheck checked={nda} onChange={setNda}>
                  I have read and agree to the Non-Disclosure Agreement.
                </ConsentCheck>
              </div>
              {codeError && <p className="mt-2 text-[12px] font-semibold text-[#A3471F]">That code isn't valid.</p>}
              <ActionButton className="mt-3" disabled={!nda || !code.trim()} onClick={unlock}>
                Unlock
              </ActionButton>
              <p className="mt-3 text-[11px] leading-relaxed text-brand-slate/80">
                Confidential and proprietary. The equipment shown here is our intellectual property and is patent
                pending. Access is limited to approved recipients under NDA. Unauthorized copying, use or disclosure
                may result in legal action.
              </p>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
