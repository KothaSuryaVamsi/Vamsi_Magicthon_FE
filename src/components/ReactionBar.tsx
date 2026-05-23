import { useState, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import toast from "react-hot-toast";
import { REACTION_TYPES, REACTION_EMOJIS, type ReactionType } from "../constants";
import { addReaction } from "../utils/api";

interface Props {
  shareId: string;
  reactions: Record<string, number>;
  onUpdate?: (reactions: Record<string, number>) => void;
}

export function ReactionBar({ shareId, reactions, onUpdate }: Props) {
  const [flyingEmoji, setFlyingEmoji] = useState<{ id: number; type: ReactionType } | null>(null);

  const handleReact = useCallback(
    async (type: ReactionType) => {
      try {
        const data = await addReaction(shareId, type);
        onUpdate?.(data.reactions);
        setFlyingEmoji({ id: Date.now(), type });
        setTimeout(() => setFlyingEmoji(null), 600);
      } catch (err: any) {
        const msg = err?.response?.data?.error ?? "Failed to react.";
        toast.error(msg);
      }
    },
    [shareId, onUpdate]
  );

  return (
    <div className="relative flex items-center justify-center gap-4">
      {REACTION_TYPES.map((type) => (
        <button
          key={type}
          onClick={() => handleReact(type)}
          className="flex flex-col items-center gap-1 px-4 py-2 rounded-lg bg-surface-elevated hover:bg-surface-card transition min-w-[60px]"
          aria-label={`React with ${type}`}
        >
          <span className="text-2xl">{REACTION_EMOJIS[type]}</span>
          <span className="text-xs text-gray-400">{reactions[type] ?? 0}</span>
        </button>
      ))}

      {/* Flying emoji animation */}
      <AnimatePresence>
        {flyingEmoji && (
          <motion.span
            key={flyingEmoji.id}
            initial={{ opacity: 1, y: 0, scale: 1 }}
            animate={{ opacity: 0, y: -60, scale: 1.5 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.6 }}
            className="absolute text-3xl pointer-events-none"
          >
            {REACTION_EMOJIS[flyingEmoji.type]}
          </motion.span>
        )}
      </AnimatePresence>
    </div>
  );
}
