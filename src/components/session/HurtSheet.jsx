import { AnimatePresence, motion } from "framer-motion";
import { AlertTriangle, ArrowDown, OctagonAlert } from "lucide-react";

export default function HurtSheet({ open, onClose, onMild, onSevere }) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          role="dialog"
          aria-modal="true"
          aria-label="Something hurts"
          className="fixed inset-0 z-50 flex items-end justify-center bg-brand-ink/45 p-3 backdrop-blur-sm sm:items-center"
        >
          <motion.div
            initial={{ y: 48, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 48, opacity: 0 }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            onClick={(event) => event.stopPropagation()}
            className="w-full max-w-md rounded-3xl border border-brand-ink/12 bg-brand-paper p-5"
          >
            <p className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.16em] text-brand-coral">
              <AlertTriangle className="h-3.5 w-3.5" strokeWidth={2.6} />
              This hurts
            </p>
            <h2 className="mt-2 font-serif text-[28px] leading-tight">How does it hurt?</h2>
            <p className="mt-1.5 text-[12.5px] leading-relaxed text-brand-slate">
              Be honest rather than brave. An easier move beats a strained
              one.
            </p>

            <button
              type="button"
              onClick={onMild}
              className="mt-4 flex w-full items-start gap-3 rounded-2xl border border-brand-ink/15 bg-white p-3.5 text-left transition-colors hover:border-brand-aqua"
            >
              <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-brand-aqua/25">
                <ArrowDown className="h-4 w-4" strokeWidth={2.4} />
              </span>
              <span>
                <span className="block text-[13px] font-extrabold tracking-tight">
                  Mild: uncomfortable but okay
                </span>
                <span className="mt-0.5 block text-[12px] leading-relaxed text-brand-slate">
                  Swap this move for a gentler version and keep going.
                </span>
              </span>
            </button>

            <button
              type="button"
              onClick={onSevere}
              className="mt-2 flex w-full items-start gap-3 rounded-2xl border border-brand-coral/60 bg-brand-coral/12 p-3.5 text-left transition-colors hover:border-brand-coral"
            >
              <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-brand-coral/30">
                <OctagonAlert className="h-4 w-4" strokeWidth={2.4} />
              </span>
              <span>
                <span className="block text-[13px] font-extrabold tracking-tight">
                  Sharp pain, numbness or tingling
                </span>
                <span className="mt-0.5 block text-[12px] leading-relaxed text-brand-slate">
                  Stop the session now. Please check with a doctor.
                </span>
              </span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="mt-3 w-full rounded-xl py-2 text-[12px] font-bold text-brand-slate"
            >
              Nothing hurts, keep going
            </button>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}