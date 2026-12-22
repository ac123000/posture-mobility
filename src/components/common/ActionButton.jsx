import { cn } from "@/lib/utils";

const VARIANTS = {
  primary:
    "bg-brand-ink text-brand-cream hover:bg-brand-slate disabled:bg-brand-ink/25 disabled:text-brand-ink/50",
  aqua: "bg-brand-aqua text-brand-ink hover:bg-brand-aqua/85 disabled:bg-brand-aqua/40 disabled:text-brand-ink/40",
  coral: "bg-brand-coral text-brand-ink hover:bg-brand-coral/85 disabled:bg-brand-coral/40",
  ghost: "border border-brand-ink/20 bg-white/70 text-brand-ink hover:border-brand-ink/45",
};

export default function ActionButton({
  children,
  onClick,
  variant = "primary",
  disabled = false,
  type = "button",
  className,
}) {
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={cn(
        "flex w-full items-center justify-center gap-2 rounded-2xl px-5 py-4 text-[14px] font-extrabold tracking-tight transition-all duration-200 active:scale-[0.99] disabled:cursor-not-allowed",
        VARIANTS[variant],
        className
      )}
    >
      {children}
    </button>
  );
}