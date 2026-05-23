import { useEffect, useState, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { Helmet } from "react-helmet-async";
import toast from "react-hot-toast";
import confetti from "canvas-confetti";
import { ReactionBar } from "../components/ReactionBar";
import { CommentSection } from "../components/CommentSection";
import { useWebSocket } from "../hooks/useWebSocket";
import { useMemeContext } from "../contexts/MemeContext";
import { getMeme, saveLocalMeme } from "../utils/api";
import type { MemeResponse } from "../utils/api";

export function Share() {
  const { shareId } = useParams<{ shareId: string }>();
  const { dispatch } = useMemeContext();
  const navigate = useNavigate();
  const [meme, setMeme] = useState<MemeResponse | null>(null);
  const [reactions, setReactions] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showAnimation, setShowAnimation] = useState(false);

  useEffect(() => {
    dispatch({ type: "SET_STEP", step: 6 });
  }, [dispatch]);

  useEffect(() => {
    if (!shareId) return;
    getMeme(shareId)
      .then((data) => {
        setMeme(data);
        setReactions(data.reactions);
        setLoading(false);
        // Save to local storage for non-logged-in users
        if (data.png_url) saveLocalMeme(shareId, data.png_url);
      })
      .catch(() => {
        setError("Meme not found.");
        setLoading(false);
      });
  }, [shareId]);

  useEffect(() => {
    if (meme) confetti({ particleCount: 80, spread: 70, origin: { y: 0.6 } });
  }, [meme]);

  const handleWSMessage = useCallback((msg: any) => {
    if (msg.type === "reaction_update") {
      setReactions(msg.all_reactions);
    }
    // Comments are handled inside CommentSection via its own state
  }, []);

  useWebSocket(shareId ?? null, handleWSMessage);

  const copyLink = () => {
    navigator.clipboard.writeText(window.location.href).then(() => toast.success("Link copied! 📋"));
  };

  const downloadPNG = async () => {
    if (!meme?.png_url) return;
    try {
      const res = await fetch(meme.png_url);
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `meme-${shareId}.png`;
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      window.open(meme.png_url, "_blank");
    }
  };

  if (loading) {
    return <div className="flex justify-center py-20"><div className="skeleton w-80 h-80 rounded-xl" /></div>;
  }

  if (error || !meme) {
    return <div className="text-center py-20 text-red-400">{error ?? "Something went wrong."}</div>;
  }

  const totalReactions = Object.values(reactions).reduce((a, b) => a + b, 0);

  return (
    <>
      <Helmet>
        <title>Meme on Magicthon</title>
        <meta property="og:title" content="Check out this meme I made on Magicthon!" />
        <meta property="og:image" content={meme.png_url} />
        <meta name="twitter:card" content="summary_large_image" />
      </Helmet>

      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="max-w-lg mx-auto px-4 py-8"
      >
        <div className="rounded-xl overflow-hidden border border-gray-700 mb-6 shadow-xl shadow-brand/5 relative">
          <img src={meme.png_url} alt="Your meme" className="w-full" />
          {showAnimation && (
            <div className="absolute inset-0 bg-black flex items-center justify-center">
              <img
                src={meme.png_url}
                alt=""
                className="w-full animate-meme-reveal"
              />
            </div>
          )}
          <button
            onClick={() => { setShowAnimation(true); setTimeout(() => setShowAnimation(false), 3000); }}
            className="absolute bottom-3 right-3 px-2 py-1 bg-black/70 backdrop-blur rounded-full text-xs text-white hover:bg-black/90 transition"
          >
            🎬 Animate
          </button>
        </div>

        {/* Reactions */}
        <div className="mb-4">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-medium text-gray-400">Reactions</h3>
            <span className="text-xs text-gray-500">{totalReactions} total</span>
          </div>
          <ReactionBar shareId={shareId!} reactions={reactions} onUpdate={setReactions} />
        </div>

        {/* Actions */}
        <div className="grid grid-cols-3 gap-3 mb-4">
          <button onClick={copyLink} className="py-3 bg-surface-elevated rounded-lg hover:bg-surface-card transition font-medium text-sm">
            📋 Copy
          </button>
          <button onClick={downloadPNG} className="py-3 bg-gradient-to-r from-brand to-pink-500 rounded-lg hover:opacity-90 transition font-medium text-sm">
            ⬇️ Download
          </button>
          <button
            onClick={() => {
              if (!meme?.source_image_id || !meme?.source_image_url) return;
              dispatch({ type: "SET_IMAGE", imageId: meme.source_image_id, imageUrl: meme.source_image_url, file: null as any });
              dispatch({ type: "REGENERATE" });
              navigate("/editor");
            }}
            className="py-3 bg-surface-elevated border border-gray-600 rounded-lg hover:border-brand transition font-medium text-sm"
          >
            🔄 Remix
          </button>
        </div>

        {/* Comments */}
        <CommentSection shareId={shareId!} />

        {/* Share info */}
        <div className="mt-6 p-3 bg-surface-elevated rounded-lg text-center">
          <p className="text-xs text-gray-400">Anyone with this link can react & comment!</p>
          <p className="text-xs text-brand-light mt-1 font-mono break-all">{window.location.href}</p>
        </div>
      </motion.div>
    </>
  );
}
