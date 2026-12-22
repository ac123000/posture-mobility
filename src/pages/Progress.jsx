import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowRight, Check, Stethoscope } from "lucide-react";
import Shell, { Eyebrow } from "@/components/brand/Shell";
import ActionButton from "@/components/common/ActionButton";
import LineChart from "@/components/progress/LineChart";
import { useFlow } from "@/lib/flow";

const DAY = 24 * 60 * 60 * 1000;
const short = (iso) => new Date(iso).toLocaleDateString(undefined, { month: "short", day: "numeric" });

export default function Progress() {
  const navigate = useNavigate();
  const { ready, history, newRun } = useFlow();

  useEffect(() => {
    if (ready && !history.length) navigate("/", { replace: true });
  }, [ready, history, navigate]);

  const rated = history.filter((h) => h.stiffness !== null && h.stiffness !== undefined);
  const stiffPoints = rated.slice(-10).map((h) => ({ value: h.stiffness, label: short(h.at) }));
  const checkPoints = history.slice(-10).map((h) => ({ value: h.testsPassed ?? 0, label: short(h.at) }));

  // The 2–3 week rule (PRD): no improvement after two weeks -> suggest a physical therapist.
  const first = rated[0];
  const last = rated.at(-1);
  const twoWeeks = first && last && new Date(last.at) - new Date(first.at) >= 14 * DAY;
  const notImproving = twoWeeks && last.stiffness >= first.stiffness;

  return (
    <Shell step={6} hideProgress>
      <Eyebrow icon={Check}>Session saved</Eyebrow>
      <h1 className="mt-4 font-serif text-[36px] leading-[1.02] tracking-tight">Nice work. Here's how it's going.</h1>
      <p className="mt-2 text-[13px] leading-relaxed text-brand-slate">How you feel and how you move, side by side.</p>

      {notImproving && (
        <div className="mt-5 flex items-start gap-2.5 rounded-2xl border border-brand-coral/60 bg-brand-coral/10 p-3.5">
          <Stethoscope className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={2.4} />
          <p className="text-[12.5px] leading-relaxed">
            It's been a couple of weeks and things haven't eased yet. It's worth seeing a physical therapist to take a
            closer look.
          </p>
        </div>
      )}

      <div className="mt-5 grid gap-3">
        {stiffPoints.length ? (
          <LineChart points={stiffPoints} min={0} max={10} color="#F08A5D" label="How stiff you feel" lowerIsBetter />
        ) : (
          <p className="rounded-3xl border border-brand-ink/10 bg-brand-paper p-4 text-[13px] text-brand-slate">
            Rate your stiffness after a session and your line starts here.
          </p>
        )}
        <LineChart points={checkPoints} min={0} max={3} color="#0E5A55" label="Movement checks passed" unit="out of 3" />
      </div>
      {history.length < 2 && (
        <p className="mt-3 text-[12px] leading-relaxed text-brand-slate">Your lines fill in after a few sessions.</p>
      )}

      <ActionButton
        className="mt-6"
        onClick={() => {
          newRun();
          navigate("/");
        }}
      >
        Back to home
        <ArrowRight className="h-4 w-4" strokeWidth={2.6} />
      </ActionButton>
    </Shell>
  );
}
