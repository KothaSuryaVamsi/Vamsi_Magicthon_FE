import { useState, useCallback, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import toast from "react-hot-toast";
import { UploadZone } from "../components/UploadZone";
import { WebcamCapture } from "../components/WebcamCapture";
import { useMemeContext } from "../contexts/MemeContext";
import { uploadImage, getTrending, getSuggestions } from "../utils/api";

export function Home() {
  const navigate = useNavigate();
  const { dispatch } = useMemeContext();
  const [preview, setPreview] = useState<string | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [showWebcam, setShowWebcam] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [luckyLoading, setLuckyLoading] = useState(false);
  const [trending, setTrending] = useState<{ humor_type: string; picks: number }[]>([]);
  const trendingFetched = useRef(false);

  useEffect(() => {
    if (trendingFetched.current) return;
    trendingFetched.current = true;
    getTrending().then(setTrending).catch(() => {});
  }, []);

  const handleFile = useCallback((f: File) => {
    setFile(f);
    setPreview(URL.createObjectURL(f));
  }, []);

  const handleContinue = async () => {
    if (!file) return;
    setUploading(true);
    try {
      const data = await uploadImage(file);
      dispatch({ type: "SET_IMAGE", imageId: data.id, imageUrl: data.image_url, file });
      dispatch({ type: "SET_STEP", step: 2 });
      navigate("/editor");
    } catch (err: any) {
      const msg = err?.response?.data?.error ?? "Upload failed. Please try again.";
      toast.error(msg);
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-80px)] flex flex-col">
      {/* Hero Section */}
      <motion.section
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        className="flex-1 flex flex-col items-center justify-center px-4 py-8 sm:py-12"
      >
        {/* Logo & Tagline */}
        <motion.div
          initial={{ scale: 0.9 }}
          animate={{ scale: 1 }}
          transition={{ delay: 0.2, type: "spring", stiffness: 200 }}
          className="text-center mb-8 sm:mb-12"
        >
          <h1 className="text-5xl sm:text-7xl font-bold mb-3">
            <span className="bg-gradient-to-r from-brand via-pink-500 to-orange-400 bg-clip-text text-transparent">
              ✨ Magicthon
            </span>
          </h1>
          <p className="text-lg sm:text-xl text-gray-300 font-medium">
            Make It a Meme — Powered by AI
          </p>
          <p className="text-sm text-gray-500 mt-2 max-w-md mx-auto">
            Upload any photo and our AI creates hilarious, photo-aware meme suggestions in seconds
          </p>
        </motion.div>

        {/* Main Content Area */}
        <AnimatePresence mode="wait">
          {!preview ? (
            <motion.div
              key="upload"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="w-full max-w-xl"
            >
              <UploadZone onFileAccepted={handleFile} disabled={uploading} />

              {/* Action buttons */}
              <div className="flex items-center justify-center gap-4 mt-6">
                <button
                  onClick={() => setShowWebcam(true)}
                  className="flex items-center gap-2 px-5 py-2.5 bg-surface-elevated border border-gray-700 rounded-full hover:border-brand/50 hover:bg-surface-card transition text-sm"
                  aria-label="Open webcam"
                >
                  <span>📷</span> Webcam
                </button>
                <span className="text-gray-600 text-xs">or</span>
                <label className="flex items-center gap-2 px-5 py-2.5 bg-surface-elevated border border-gray-700 rounded-full hover:border-brand/50 hover:bg-surface-card transition text-sm cursor-pointer">
                  <span>📁</span> Browse
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/gif,image/webp"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) handleFile(f);
                    }}
                  />
                </label>
              </div>

              {/* Features */}
              <div className="grid grid-cols-3 gap-4 mt-10 max-w-lg mx-auto">
                {[
                  { icon: "🧠", label: "AI-Powered", desc: "Vision AI analyzes your photo" },
                  { icon: "✏️", label: "Full Editor", desc: "Drag, edit, style your meme" },
                  { icon: "🔗", label: "Instant Share", desc: "One-click shareable link" },
                ].map((f) => (
                  <div key={f.label} className="text-center">
                    <p className="text-2xl mb-1">{f.icon}</p>
                    <p className="text-xs font-medium text-gray-300">{f.label}</p>
                    <p className="text-[10px] text-gray-500 mt-0.5">{f.desc}</p>
                  </div>
                ))}
              </div>

              {/* Trending styles */}
              {trending.length > 0 && (
                <div className="mt-8 text-center">
                  <p className="text-xs text-gray-500 mb-2">🔥 Trending meme styles today</p>
                  <div className="flex items-center justify-center gap-2 flex-wrap">
                    {trending.map((t) => (
                      <span key={t.humor_type} className="px-3 py-1 bg-surface-elevated rounded-full text-xs text-gray-300 border border-gray-700">
                        {t.humor_type} ({t.picks})
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </motion.div>
          ) : (
            <motion.div
              key="preview"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="w-full max-w-lg"
            >
              {/* Image Preview */}
              <div className="relative rounded-2xl overflow-hidden border border-gray-700 shadow-2xl shadow-brand/10">
                <img
                  src={preview}
                  alt="Preview"
                  className="w-full max-h-[350px] sm:max-h-[400px] object-contain bg-black/50"
                />
                {/* Overlay badge */}
                <div className="absolute top-3 right-3 px-2 py-1 bg-black/60 backdrop-blur rounded-full text-xs text-gray-300">
                  Ready to meme ✨
                </div>
              </div>

              {/* Actions */}
              <div className="flex gap-3 mt-5">
                <button
                  onClick={() => { setPreview(null); setFile(null); }}
                  className="flex-1 py-3 border border-gray-600 rounded-xl hover:bg-surface-elevated transition font-medium text-sm"
                >
                  ← Change Photo
                </button>
                <button
                  onClick={handleContinue}
                  disabled={uploading || luckyLoading}
                  className="flex-1 py-3 bg-gradient-to-r from-brand to-pink-500 rounded-xl font-semibold hover:opacity-90 transition disabled:opacity-50 text-sm"
                >
                  {uploading ? "Uploading..." : "Generate Memes →"}
                </button>
              </div>
              {/* I'm Feeling Lucky */}
              <button
                onClick={async () => {
                  if (!file) return;
                  setLuckyLoading(true);
                  try {
                    const data = await uploadImage(file);
                    const suggestions = await getSuggestions(data.id);
                    const pick = suggestions[Math.floor(Math.random() * suggestions.length)];
                    // Auto-export with first template
                    dispatch({ type: "SET_IMAGE", imageId: data.id, imageUrl: data.image_url, file });
                    dispatch({ type: "SET_SUGGESTIONS", suggestions });
                    dispatch({ type: "SELECT_SUGGESTION", suggestion: pick });
                    dispatch({ type: "SET_STEP", step: 4 });
                    navigate("/editor");
                  } catch {
                    toast.error("Lucky failed. Try again!");
                  } finally {
                    setLuckyLoading(false);
                  }
                }}
                disabled={uploading || luckyLoading}
                className="w-full mt-3 py-2.5 bg-surface-elevated border border-gray-600 rounded-xl text-sm font-medium hover:border-yellow-500 transition disabled:opacity-50"
              >
                {luckyLoading ? "🎲 Generating..." : "🍀 I'm Feeling Lucky"}
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.section>

      {/* Footer */}
      <footer className="text-center py-4 text-xs text-gray-600">
        Built with React + Django + AI • No signup required
      </footer>

      {/* Webcam Modal */}
      {showWebcam && (
        <WebcamCapture
          onCapture={(f) => { handleFile(f); setShowWebcam(false); }}
          onClose={() => setShowWebcam(false)}
        />
      )}
    </div>
  );
}
