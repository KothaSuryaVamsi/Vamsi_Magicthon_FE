import { motion } from "framer-motion";
import type { Suggestion } from "../utils/api";

interface Props {
  suggestions: Suggestion[];
  imageUrl: string;
  selectedId: string | null;
  onSelect: (suggestion: Suggestion) => void;
}

export function SuggestionGrid({ suggestions, imageUrl, selectedId, onSelect }: Props) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
      {suggestions.map((s) => (
        <motion.button
          key={s.id}
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          onClick={() => onSelect(s)}
          className={`relative rounded-xl overflow-hidden border-2 transition-all ${
            selectedId === s.id
              ? "border-brand ring-2 ring-brand/50"
              : "border-gray-700 hover:border-gray-500"
          }`}
          aria-label={`Select meme: ${s.caption_top} ${s.caption_bottom}`}
          aria-pressed={selectedId === s.id}
        >
          <div className="relative aspect-[4/5] sm:aspect-[3/4] bg-black">
            <img src={imageUrl} alt="" className="w-full h-full object-contain" />
            {s.caption_top && (
              <p
                className="absolute top-3 left-0 right-0 text-center font-meme text-base sm:text-lg px-3 drop-shadow-[0_2px_4px_rgba(0,0,0,0.9)] break-words leading-tight"
                style={{ color: s.text_color || "#ffffff" }}
              >
                {s.caption_top}
              </p>
            )}
            {s.caption_bottom && (
              <p
                className="absolute bottom-3 left-0 right-0 text-center font-meme text-base sm:text-lg px-3 drop-shadow-[0_2px_4px_rgba(0,0,0,0.9)] break-words leading-tight"
                style={{ color: s.text_color || "#ffffff" }}
              >
                {s.caption_bottom}
              </p>
            )}
          </div>
          {selectedId === s.id && (
            <div className="absolute top-2 right-2 w-6 h-6 bg-brand rounded-full flex items-center justify-center">
              <span className="text-white text-xs">✓</span>
            </div>
          )}
          <div className="p-2 bg-surface-elevated">
            <p className="text-xs text-gray-400 truncate">{s.format_name} • {s.humor_type}</p>
          </div>
        </motion.button>
      ))}
    </div>
  );
}
