import { motion } from "framer-motion";
import { cn } from "@/lib/utils";

export default function ChatBubble({ role, children }) {
  const isUser = role === "user";

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
      className={cn("flex w-full", isUser ? "justify-end" : "justify-start")}
    >
      <div
        className={cn(
          "max-w-[86%] rounded-2xl px-3.5 py-2.5 text-[13.5px] leading-relaxed",
          isUser
            ? "rounded-br-md bg-brand-ink font-semibold text-brand-cream"
            : "rounded-bl-md border border-brand-ink/10 bg-white text-brand-ink"
        )}
      >
        {children}
      </div>
    </motion.div>
  );
}