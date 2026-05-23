export const API_BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:8000";
export const WS_BASE_URL = import.meta.env.VITE_WS_URL || "ws://localhost:8000";

export const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024;
export const MAX_FILE_SIZE_LABEL = "10MB";
export const ALLOWED_FILE_TYPES = ["image/jpeg", "image/png", "image/gif", "image/webp"];
export const ALLOWED_EXTENSIONS_LABEL = "JPEG, PNG, GIF, WebP";

export const COMPRESSION_OPTIONS = {
  maxSizeMB: 2,
  maxWidthOrHeight: 1920,
  useWebWorker: true,
};

export const REACTION_TYPES = ["laugh", "fire", "dead", "nah"] as const;
export type ReactionType = (typeof REACTION_TYPES)[number];

export const REACTION_EMOJIS: Record<ReactionType, string> = {
  laugh: "😂",
  fire: "🔥",
  dead: "💀",
  nah: "👎",
};

export const STEPS = [
  { id: 1, label: "Upload", icon: "📸" },
  { id: 2, label: "Suggest", icon: "🧠" },
  { id: 3, label: "Pick", icon: "🎯" },
  { id: 4, label: "Edit", icon: "✏️" },
  { id: 5, label: "Share", icon: "🔗" },
  { id: 6, label: "React", icon: "💬" },
] as const;

export const WS_RECONNECT_DELAYS_MS = [1000, 2000, 4000, 8000, 16000];
