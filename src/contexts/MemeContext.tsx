import { createContext, useContext, useReducer, ReactNode } from "react";
import type { Suggestion, MemeResponse } from "../utils/api";

interface MemeState {
  step: number;
  imageId: string | null;
  imageUrl: string | null;
  imageFile: File | null;
  suggestions: Suggestion[];
  selectedSuggestion: Suggestion | null;
  meme: MemeResponse | null;
  loading: boolean;
  error: string | null;
  regenerateCount: number;
}

type MemeAction =
  | { type: "SET_STEP"; step: number }
  | { type: "SET_IMAGE"; imageId: string; imageUrl: string; file: File }
  | { type: "SET_SUGGESTIONS"; suggestions: Suggestion[] }
  | { type: "SELECT_SUGGESTION"; suggestion: Suggestion }
  | { type: "SET_MEME"; meme: MemeResponse }
  | { type: "SET_LOADING"; loading: boolean }
  | { type: "SET_ERROR"; error: string | null }
  | { type: "REGENERATE" }
  | { type: "RESET" };

const initialState: MemeState = {
  step: 1,
  imageId: null,
  imageUrl: null,
  imageFile: null,
  suggestions: [],
  selectedSuggestion: null,
  meme: null,
  loading: false,
  error: null,
  regenerateCount: 0,
};

function memeReducer(state: MemeState, action: MemeAction): MemeState {
  switch (action.type) {
    case "SET_STEP":
      return { ...state, step: action.step };
    case "SET_IMAGE":
      return { ...state, imageId: action.imageId, imageUrl: action.imageUrl, imageFile: action.file };
    case "SET_SUGGESTIONS":
      return { ...state, suggestions: action.suggestions, loading: false };
    case "SELECT_SUGGESTION":
      return { ...state, selectedSuggestion: action.suggestion };
    case "SET_MEME":
      return { ...state, meme: action.meme, loading: false };
    case "SET_LOADING":
      return { ...state, loading: action.loading, error: null };
    case "SET_ERROR":
      return { ...state, error: action.error, loading: false };
    case "REGENERATE":
      return { ...state, step: 2, suggestions: [], selectedSuggestion: null, loading: true, regenerateCount: state.regenerateCount + 1 };
    case "RESET":
      return initialState;
    default:
      return state;
  }
}

const MemeContext = createContext<{
  state: MemeState;
  dispatch: React.Dispatch<MemeAction>;
} | null>(null);

export function MemeProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(memeReducer, initialState);
  return (
    <MemeContext.Provider value={{ state, dispatch }}>
      {children}
    </MemeContext.Provider>
  );
}

export function useMemeContext() {
  const context = useContext(MemeContext);
  if (!context) throw new Error("useMemeContext must be used within MemeProvider");
  return context;
}
