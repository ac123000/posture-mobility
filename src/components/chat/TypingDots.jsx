export default function TypingDots() {
  return (
    <div className="flex items-center gap-1 rounded-2xl rounded-bl-md border border-brand-ink/10 bg-white px-3.5 py-3">
      {[0, 1, 2].map((i) => (
        <span
          key={i}
          className="h-1.5 w-1.5 animate-bounce rounded-full bg-brand-slate/50"
          style={{ animationDelay: `${i * 120}ms`, animationDuration: "900ms" }}
        />
      ))}
    </div>
  );
}