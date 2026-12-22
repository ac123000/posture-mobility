export default function ScaleSlider({ value, onChange, min = 0, max = 10 }) {
  const pct = ((value - min) / (max - min)) * 100;

  return (
    <div>
      <div className="flex items-end justify-between">
        <span className="font-serif text-[40px] leading-none text-brand-ink">{value}</span>
        <span className="pb-1 text-[11px] font-bold uppercase tracking-[0.16em] text-brand-slate">
          / {max}
        </span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={1}
        value={value}
        aria-label="Stiffness out of ten"
        onChange={(event) => onChange(Number(event.target.value))}
        className="mt-4 h-2 w-full cursor-pointer rounded-full"
        style={{
          background: `linear-gradient(to right, #0B2A2E ${pct}%, rgba(11,42,46,0.14) ${pct}%)`,
        }}
      />
      <div className="mt-2 flex justify-between text-[10.5px] font-bold uppercase tracking-[0.1em] text-brand-slate/70">
        <span>Loose</span>
        <span>Very stiff</span>
      </div>
    </div>
  );
}