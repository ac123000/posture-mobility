import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowRight, ShieldCheck } from "lucide-react";
import Shell, { Eyebrow, StopCard } from "@/components/brand/Shell";
import ConsentCheck from "@/components/common/ConsentCheck";
import ActionButton from "@/components/common/ActionButton";
import { movementCheckDue, useFlow } from "@/lib/flow";

// Fixed rules, no AI. Draft list: to be signed off by a licensed physical therapist.
const FLAGS = [
  { id: "injury", label: "A recent injury, fall, accident or sprain" },
  { id: "surgery", label: "Surgery or a procedure in the last few months" },
  { id: "nerve", label: "Numbness, tingling or weakness in an arm, hand, leg or foot" },
  { id: "condition", label: "A diagnosed spine or joint condition (for example marked scoliosis), or pregnancy" },
  { id: "pain", label: "Sharp pain, pain at rest or at night, or pain that came on suddenly and is severe" },
  { id: "systemic", label: "Fever, unexplained weight loss, or a doctor said not to exercise for now" },
];

export default function Safety() {
  const navigate = useNavigate();
  const { ready, chat, lastCheck, update } = useFlow();
  const [flags, setFlags] = useState([]);

  useEffect(() => {
    if (ready && !chat?.done) navigate("/chat", { replace: true });
  }, [ready, chat, navigate]);

  // A red flag from the chat pre-ticks the matching box so the user sees why.
  useEffect(() => {
    if (chat?.tags?.redFlag) setFlags((f) => (f.length ? f : [chat.tags.redFlagKind || "injury"]));
  }, [chat]);

  const toggle = (id) => setFlags((prev) => (prev.includes(id) ? prev.filter((f) => f !== id) : [...prev, id]));
  const blocked = flags.length > 0;

  const proceed = () => {
    update({ safety: { flags: [], at: new Date().toISOString() }, plan: null });
    navigate(movementCheckDue(lastCheck) ? "/check" : "/plan");
  };

  return (
    <Shell step={2}>
      <Eyebrow icon={ShieldCheck}>Quick safety check</Eyebrow>
      <h1 className="mt-4 font-serif text-[34px] leading-[1.02] tracking-tight">Does any of this apply to you today?</h1>
      <p className="mt-2 text-[13px] leading-relaxed text-brand-slate">
        Most people tick nothing here. It's just to make sure this is the right thing for you right now.
      </p>

      <div className="mt-5 space-y-2">
        {FLAGS.map((f) => (
          <ConsentCheck key={f.id} checked={flags.includes(f.id)} onChange={() => toggle(f.id)}>
            {f.label}
          </ConsentCheck>
        ))}
      </div>

      {blocked ? (
        <StopCard
          title="Let's pause here."
          actions={[
            <ActionButton key="clear" variant="ghost" onClick={() => setFlags([])}>
              I ticked one by mistake
            </ActionButton>,
            <ActionButton key="home" onClick={() => navigate("/")}>
              Back to home
            </ActionButton>,
          ]}
        >
          A home routine isn't the right fit for this. Please check with a doctor or physical therapist before
          starting. If you have new numbness around the groin, new bladder or bowel changes, or sudden leg weakness,
          get urgent care now.
        </StopCard>
      ) : (
        <div className="mt-5 rounded-3xl border border-brand-ink/12 bg-brand-paper p-5">
          <p className="flex items-center gap-2 text-[12.5px] font-extrabold">
            <ShieldCheck className="h-4 w-4" strokeWidth={2.4} />
            Nothing ticked. You're good to go.
          </p>
          <p className="mt-1.5 text-[12px] leading-relaxed text-brand-slate">
            This isn't a medical clearance. Stop any time something feels sharp, numb or wrong.
          </p>
          <ActionButton className="mt-4" onClick={proceed}>
            Continue
            <ArrowRight className="h-4 w-4" strokeWidth={2.6} />
          </ActionButton>
        </div>
      )}
    </Shell>
  );
}
