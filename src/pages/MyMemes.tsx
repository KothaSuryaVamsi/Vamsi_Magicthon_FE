import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { useAuth } from "../contexts/AuthContext";
import { getMyMemes, getLocalMemes } from "../utils/api";

export function MyMemes() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [memes, setMemes] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user) {
      getMyMemes().then(setMemes).catch(() => {}).finally(() => setLoading(false));
    } else {
      setMemes(getLocalMemes());
      setLoading(false);
    }
  }, [user]);

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-8">
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, i) => <div key={i} className="aspect-square skeleton rounded-xl" />)}
        </div>
      </div>
    );
  }

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="max-w-4xl mx-auto px-4 py-8">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-xl font-semibold">🖼️ {user ? "My Memes" : "Recent Memes (this browser)"}</h1>
        <button onClick={() => navigate("/")} className="text-sm text-gray-400 hover:text-white">← Back</button>
      </div>

      {memes.length === 0 ? (
        <div className="text-center py-16">
          <p className="text-4xl mb-3">🎨</p>
          <p className="text-gray-400">No memes yet. Create your first one!</p>
          <button onClick={() => navigate("/")} className="mt-4 px-6 py-2 bg-brand rounded-lg text-sm font-medium">
            Create Meme
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
          {memes.map((meme: any) => (
            <button
              key={meme.share_id}
              onClick={() => navigate(`/share/${meme.share_id}`)}
              className="relative rounded-xl overflow-hidden border border-gray-700 hover:border-brand transition group"
            >
              <img src={meme.png_url} alt="" className="w-full aspect-square object-contain bg-black" />
              <div className="absolute inset-0 bg-black/0 group-hover:bg-black/30 transition flex items-end">
                <div className="w-full p-2 bg-gradient-to-t from-black/80 to-transparent opacity-0 group-hover:opacity-100 transition">
                  <p className="text-[10px] text-gray-300">
                    {new Date(meme.created_at).toLocaleDateString()}
                  </p>
                </div>
              </div>
            </button>
          ))}
        </div>
      )}
    </motion.div>
  );
}
