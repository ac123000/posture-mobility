import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

export default function ConsentCheck({ checked, onChange, children }) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={cn(
        "group flex w-full items-start gap-3 rounded-2xl border p-3.5 text-left transition-colors duration-200",
        checked
          ? "border-brand-aqua bg-brand-aqua/12"
          : "border-brand-ink/15 bg-white/70 hover:border-brand-ink/30"
      )}
    >
      <span
        className={cn(
          "mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-[7px] border transition-colors duration-200",
          checked
            ? "border-brand-aqua bg-brand-aqua text-brand-ink"
            : "border-brand-ink/30 text-transparent"
        )}
      >
        <Check className="h-3.5 w-3.5" strokeWidth={3.5} />
      </span>
      <span className="text-[13px] leading-relaxed text-brand-ink/80">{children}</span>
    </button>
  );
}