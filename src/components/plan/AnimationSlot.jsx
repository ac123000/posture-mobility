import { PlayCircle } from "lucide-react";
import { cn } from "@/lib/utils";

// Placeholder until each move has its animation (PRD: "Move animations and voice guidance").
export default function AnimationSlot({ name, src, className, large = false }) {
  if (src) {
    return <video src={src} className={cn("w-full rounded-2xl bg-brand-sand object-cover", className)} autoPlay loop muted playsInline />;
  }
  return (
    <div
      className={cn(
        "grid place-items-center rounded-2xl bg-gradient-to-br from-brand-aqua/30 via-brand-sand to-brand-coral/20 text-brand-slate",
        large ? "aspect-video" : "aspect-[4/3]",
        className
      )}
    >
      <div className="flex flex-col items-center gap-1.5 px-3 text-center">
        <PlayCircle className={large ? "h-9 w-9" : "h-6 w-6"} strokeWidth={1.8} />
        <span className={cn("font-bold", large ? "text-[12px]" : "text-[10px]")}>{large ? `Animation · ${name}` : "Animation"}</span>
      </div>
    </div>
  );
}
