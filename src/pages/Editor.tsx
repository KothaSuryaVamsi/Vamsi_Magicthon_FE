import { useEffect, useRef, useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import toast from "react-hot-toast";
import gifshot from "gifshot";
import { useMemeContext } from "../contexts/MemeContext";
import { SuggestionGrid } from "../components/SuggestionGrid";
import { MemeCanvas, type MemeCanvasHandle } from "../components/MemeCanvas";
import { StyleToolbar } from "../components/StyleToolbar";
import { getSuggestions, exportMeme, trackSelection } from "../utils/api";
import templates from "../constants/meme-templates.json";

export function Editor() {
  const navigate = useNavigate();
  const { state, dispatch } = useMemeContext();
  const canvasRef = useRef<MemeCanvasHandle>(null);
  const [templateId, setTemplateId] = useState("classic_top_bottom");
  const [exporting, setExporting] = useState(false);
  const [roastMode, setRoastMode] = useState(false);
  const [language, setLanguage] = useState("english");
  const [loadingMore, setLoadingMore] = useState(false);
  const lastFetchedCount = useRef(-1);
  const roastRef = useRef(roastMode);
  const langRef = useRef(language);
  roastRef.current = roastMode;
  langRef.current = language;

  // Single fetch effect — triggers on imageId or regenerateCount change
  useEffect(() => {
    if (!state.imageId) {
      navigate("/");
      return;
    }
    if (lastFetchedCount.current === state.regenerateCount) return;
    lastFetchedCount.current = state.regenerateCount;

    dispatch({ type: "SET_LOADING", loading: true });
    getSuggestions(state.imageId, roastRef.current ? "roast" : "normal", langRef.current)
      .then((suggestions) => {
        dispatch({ type: "SET_SUGGESTIONS", suggestions });
        dispatch({ type: "SET_STEP", step: 3 });
      })
      .catch((err) => {
        lastFetchedCount.current = -1;
        const msg = err?.response?.data?.error ?? "AI failed. Please retry.";
        dispatch({ type: "SET_ERROR", error: msg });
        toast.error(msg);
      });
  }, [state.imageId, state.regenerateCount, dispatch, navigate]);

  const handleRoastToggle = useCallback(() => {
    if (!state.imageId) return;
    setRoastMode((prev) => !prev);
    lastFetchedCount.current = -1;
    dispatch({ type: "REGENERATE" });
  }, [state.imageId, dispatch]);

  const handleRetry = useCallback(() => {
    if (!state.imageId) return;
    lastFetchedCount.current = -1;
    dispatch({ type: "SET_ERROR", error: null });
    dispatch({ type: "REGENERATE" });
  }, [state.imageId, dispatch]);

  const handleBack = useCallback(() => {
    if (state.selectedSuggestion) {
      dispatch({ type: "SELECT_SUGGESTION", suggestion: null as any });
      dispatch({ type: "SET_STEP", step: 3 });
    } else {
      dispatch({ type: "RESET" });
      navigate("/");
    }
  }, [state.selectedSuggestion, dispatch, navigate]);

  const handleSelect = useCallback((s: any) => {
    dispatch({ type: "SELECT_SUGGESTION", suggestion: s });
    dispatch({ type: "SET_STEP", step: 4 });
    setTemplateId(s.template_style);
    // Track selection in background
    trackSelection(s.id).catch(() => {});
  }, [dispatch]);

  const handleExport = useCallback(async () => {
    if (!canvasRef.current || !state.imageId) return;
    setExporting(true);
    try {
      const imageData = canvasRef.current.exportPNG();
      const canvasData = canvasRef.current.getCanvasJSON();
      const meme = await exportMeme(imageData, canvasData, state.imageId);
      dispatch({ type: "SET_MEME", meme });
      dispatch({ type: "SET_STEP", step: 5 });
      navigate(`/share/${meme.share_id}`);
    } catch (err: any) {
      toast.error(err?.response?.data?.error ?? "Export failed.");
    } finally {
      setExporting(false);
    }
  }, [state.imageId, dispatch, navigate]);

  const handleExportGIF = useCallback(() => {
    if (!canvasRef.current) return;
    const frames = canvasRef.current.exportFrames();
    if (frames.length === 0) return;
    toast.loading("Creating GIF...", { id: "gif" });
    gifshot.createGIF(
      { images: frames, gifWidth: 600, gifHeight: 600, interval: 0.5, numFrames: frames.length },
      (obj: any) => {
        toast.dismiss("gif");
        if (obj.error) {
          toast.error("GIF creation failed.");
          return;
        }
        // Download the GIF
        const a = document.createElement("a");
        a.href = obj.image;
        a.download = "meme.gif";
        a.click();
        toast.success("GIF downloaded! 🎬");
      }
    );
  }, []);

  const handleFontChange = useCallback((font: string) => canvasRef.current?.setFont(font), []);
  const handleSizeChange = useCallback((size: number) => canvasRef.current?.setFontSize(size), []);
  const handleColorChange = useCallback((color: string) => canvasRef.current?.setColor(color), []);
  const handleAddSticker = useCallback((emoji: string) => canvasRef.current?.addSticker(emoji), []);

  if (!state.imageUrl) return null;

  // Loading state
  if (state.loading) {
    return (
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="max-w-6xl mx-auto px-4 py-8">
        <BackButton onClick={handleBack} />
        <h2 className="text-xl font-semibold text-center mb-2">
          {roastMode ? "🔥 Roasting your photo..." : "🧠 AI is analyzing your image..."}
        </h2>
        <p className="text-center text-gray-400 text-sm mb-6">This takes 2-5 seconds</p>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="aspect-[4/5] sm:aspect-[3/4] skeleton rounded-xl" />
          ))}
        </div>
      </motion.div>
    );
  }

  // Error state
  if (state.error) {
    return (
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="max-w-lg mx-auto px-4 py-16 text-center">
        <BackButton onClick={handleBack} />
        <p className="text-5xl mb-4">😵</p>
        <p className="text-red-400 mb-4">{state.error}</p>
        <button onClick={handleRetry} className="px-6 py-3 bg-brand rounded-lg font-semibold hover:bg-brand-dark transition">
          🔄 Retry
        </button>
      </motion.div>
    );
  }

  // Step 3: Pick a suggestion
  if (!state.selectedSuggestion) {
    return (
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="max-w-6xl mx-auto px-4 py-8">
        <BackButton onClick={handleBack} />
        <div className="flex items-center justify-between mb-6 flex-wrap gap-2">
          <h2 className="text-xl font-semibold">🎯 Pick your meme</h2>
          <div className="flex items-center gap-2">
            {/* Language selector */}
            <select
              value={language}
              onChange={(e) => {
                setLanguage(e.target.value);
                lastFetchedCount.current = -1;
                dispatch({ type: "REGENERATE" });
              }}
              className="px-2 py-1.5 text-xs bg-surface border border-gray-600 rounded-full"
              aria-label="Humor language"
            >
              <option value="english">🇬🇧 English</option>
              <option value="hindi">🇮🇳 Hindi</option>
              <option value="telugu">🇮🇳 Telugu</option>
              <option value="tamil">🇮🇳 Tamil</option>
              <option value="spanish">🇪🇸 Spanish</option>
              <option value="french">🇫🇷 French</option>
              <option value="german">🇩🇪 German</option>
              <option value="japanese">🇯🇵 Japanese</option>
              <option value="korean">🇰🇷 Korean</option>
              <option value="portuguese">🇧🇷 Portuguese</option>
              <option value="arabic">🇸🇦 Arabic</option>
            </select>
            {/* Roast Mode Toggle */}
            <button
              onClick={handleRoastToggle}
              className={`flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium transition ${
                roastMode
                  ? "bg-red-500/20 border border-red-500 text-red-400"
                  : "bg-surface-elevated border border-gray-600 text-gray-400 hover:border-orange-500"
              }`}
            >
              <span>{roastMode ? "🔥" : "😈"}</span>
              <span className="hidden sm:inline">{roastMode ? "Roast ON" : "Roast"}</span>
            </button>
          </div>
        </div>
        <SuggestionGrid
          suggestions={state.suggestions}
          imageUrl={state.imageUrl}
          selectedId={null}
          onSelect={handleSelect}
        />
        <div className="flex justify-center mt-6">
          <button
            onClick={() => {
              if (!state.imageId || loadingMore) return;
              setLoadingMore(true);
              const existing = state.suggestions.map((s) => s.caption_top + " " + s.caption_bottom);
              getSuggestions(state.imageId, roastMode ? "roast" : "normal", language, existing)
                .then((newSuggestions) => {
                  dispatch({ type: "SET_SUGGESTIONS", suggestions: [...state.suggestions, ...newSuggestions] });
                })
                .catch(() => toast.error("Failed to load more."))
                .finally(() => setLoadingMore(false));
            }}
            disabled={loadingMore}
            className="flex items-center gap-2 px-6 py-3 bg-surface-elevated border border-gray-600 rounded-full hover:border-brand transition disabled:opacity-50"
          >
            {loadingMore ? (
              <span className="w-4 h-4 border-2 border-gray-400 border-t-white rounded-full animate-spin" />
            ) : (
              <span>✨</span>
            )}
            {loadingMore ? "Loading..." : "Show More"}
          </button>
        </div>
      </motion.div>
    );
  }

  // Step 4: Edit
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="w-full mx-auto px-4 py-4 sm:py-8 pb-32 sm:pb-8">
      <BackButton onClick={handleBack} />
      <h2 className="text-lg sm:text-xl font-semibold text-center mb-4">✏️ Edit your meme</h2>

      <div className="flex flex-col lg:flex-row gap-4 lg:gap-6">
        {/* Canvas + Toolbar */}
        <div className="flex-1 space-y-3 min-w-0">
          <MemeCanvas
              ref={canvasRef}
              imageUrl={state.imageUrl}
              captionTop={state.selectedSuggestion.caption_top}
              captionBottom={state.selectedSuggestion.caption_bottom}
              templateId={templateId}
            />
          <StyleToolbar
            onFontChange={handleFontChange}
            onSizeChange={handleSizeChange}
            onColorChange={handleColorChange}
            onAddSticker={handleAddSticker}
          />
        </div>

        {/* Templates + Actions */}
        <div className="w-full lg:w-1/4 lg:min-w-[200px] space-y-3">
          <h3 className="text-sm font-medium text-gray-400">Templates</h3>
          <div className="flex lg:flex-col gap-2 overflow-x-auto pb-2 lg:pb-0">
            {templates.map((t) => (
              <button
                key={t.id}
                onClick={() => setTemplateId(t.id)}
                className={`shrink-0 p-2 rounded-lg text-left text-sm transition ${
                  templateId === t.id ? "bg-brand/20 border border-brand" : "bg-surface-elevated hover:bg-surface-card"
                }`}
              >
                <p className="font-medium text-xs sm:text-sm">{t.name}</p>
                <p className="text-[10px] sm:text-xs text-gray-500 hidden sm:block">{t.description}</p>
              </button>
            ))}
          </div>

          {/* Desktop buttons */}
          <div className="hidden sm:block space-y-2 pt-2">
            <button
              onClick={handleExport}
              disabled={exporting}
              className="w-full py-3 bg-gradient-to-r from-brand to-pink-500 rounded-lg font-semibold hover:opacity-90 transition disabled:opacity-50"
            >
              {exporting ? "Exporting..." : "🔗 Export & Share"}
            </button>
            <button
              onClick={handleExportGIF}
              className="w-full py-2.5 bg-surface-elevated border border-gray-600 rounded-lg text-sm font-medium hover:border-brand transition"
            >
              🎬 Download as GIF
            </button>
          </div>
        </div>
      </div>

      {/* Mobile sticky bottom bar */}
      <div className="fixed bottom-0 left-0 right-0 p-3 bg-surface/95 backdrop-blur border-t border-gray-800 flex gap-2 sm:hidden z-30">
        <button
          onClick={handleExportGIF}
          className="flex-1 py-3 bg-surface-elevated border border-gray-600 rounded-lg text-sm font-medium"
        >
          🎬 GIF
        </button>
        <button
          onClick={handleExport}
          disabled={exporting}
          className="flex-[2] py-3 bg-gradient-to-r from-brand to-pink-500 rounded-lg font-semibold disabled:opacity-50"
        >
          {exporting ? "..." : "🔗 Export & Share"}
        </button>
      </div>
    </motion.div>
  );
}

function BackButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className="flex items-center gap-1 text-gray-400 hover:text-white mb-4 transition"
      aria-label="Go back"
    >
      <span>←</span> <span className="text-sm">Back</span>
    </button>
  );
}
