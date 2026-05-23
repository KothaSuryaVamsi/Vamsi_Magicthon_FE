import { useState } from "react";

const FONTS = [
  "Impact", "Arial", "Arial Black", "Helvetica", "Verdana",
  "Georgia", "Times New Roman", "Courier New", "Comic Sans MS",
  "Trebuchet MS", "Palatino", "Garamond", "Bookman",
  "Roboto", "Open Sans", "Montserrat", "Oswald", "Raleway",
  "Poppins", "Lato", "Inter", "Playfair Display",
  "Bebas Neue", "Anton", "Lobster", "Pacifico",
  "Permanent Marker", "Bangers", "Righteous", "Bungee",
];

const QUICK_COLORS = ["#ffffff", "#000000", "#ff0000", "#ffff00", "#00ff00", "#0099ff", "#8b5cf6", "#ff69b4"];
const STICKERS = ["😂", "🔥", "💀", "❤️", "👑", "⭐", "💯", "🎯", "🤡", "😈", "💪", "🙌", "👀", "🫠", "✨"];

interface Props {
  onFontChange: (font: string) => void;
  onSizeChange: (size: number) => void;
  onColorChange: (color: string) => void;
  onAddSticker?: (emoji: string) => void;
}

export function StyleToolbar({ onFontChange, onSizeChange, onColorChange, onAddSticker }: Props) {
  const [fontSize, setFontSize] = useState(36);
  const [activeColor, setActiveColor] = useState("#ffffff");

  return (
    <div className="flex flex-wrap items-center gap-3 p-3 bg-surface-elevated rounded-lg">
      {/* Font selector */}
      <select
        onChange={(e) => onFontChange(e.target.value)}
        className="bg-surface border border-gray-600 rounded px-2 py-1.5 text-sm max-w-[140px]"
        aria-label="Font family"
        defaultValue="Impact"
      >
        {FONTS.map((f) => (
          <option key={f} value={f} style={{ fontFamily: f }}>{f}</option>
        ))}
      </select>

      {/* Size slider */}
      <label className="flex items-center gap-2 text-sm text-gray-400">
        <input
          type="range"
          min={12}
          max={72}
          value={fontSize}
          onChange={(e) => {
            const v = Number(e.target.value);
            setFontSize(v);
            onSizeChange(v);
          }}
          className="w-16 sm:w-24"
          aria-label="Font size"
        />
        <span className="text-xs w-6 text-gray-300">{fontSize}</span>
      </label>

      {/* Quick color swatches */}
      <div className="flex gap-1 items-center">
        {QUICK_COLORS.map((c) => (
          <button
            key={c}
            onClick={() => { setActiveColor(c); onColorChange(c); }}
            className={`w-5 h-5 rounded-full border-2 transition ${activeColor === c ? "border-white scale-125" : "border-gray-600 hover:border-gray-400"}`}
            style={{ backgroundColor: c }}
            aria-label={`Color ${c}`}
          />
        ))}
        {/* Full color picker */}
        <label className="relative ml-1 cursor-pointer" title="Custom color">
          <div className="w-5 h-5 rounded-full border-2 border-gray-600 overflow-hidden bg-gradient-to-br from-red-500 via-green-500 to-blue-500" />
          <input
            type="color"
            value={activeColor}
            onChange={(e) => { setActiveColor(e.target.value); onColorChange(e.target.value); }}
            className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
            aria-label="Custom color picker"
          />
        </label>
      </div>

      {/* Stickers */}
      {onAddSticker && (
        <div className="flex gap-1 overflow-x-auto">
          {STICKERS.map((s) => (
            <button key={s} onClick={() => onAddSticker(s)} className="text-lg hover:scale-125 transition shrink-0" aria-label={`Add ${s}`}>
              {s}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
