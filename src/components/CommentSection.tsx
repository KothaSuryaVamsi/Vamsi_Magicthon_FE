import { useState, useEffect } from "react";
import toast from "react-hot-toast";
import { getComments, addComment, type CommentData } from "../utils/api";
import { useAuth } from "../contexts/AuthContext";

interface Props {
  shareId: string;
  onNewComment?: (comment: CommentData) => void;
}

export function CommentSection({ shareId, onNewComment }: Props) {
  const { user } = useAuth();
  const [comments, setComments] = useState<CommentData[]>([]);
  const [text, setText] = useState("");
  const [name, setName] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    getComments(shareId).then(setComments).catch(() => {});
  }, [shareId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    setSubmitting(true);
    try {
      const authorName = user?.username || name.trim() || "Anonymous";
      const comment = await addComment(shareId, text.trim(), authorName);
      setComments((prev) => [comment, ...prev]);
      setText("");
      onNewComment?.(comment);
    } catch (err: any) {
      toast.error(err?.response?.data?.error ?? "Failed to post comment.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mt-6">
      <h3 className="text-sm font-medium text-gray-400 mb-3">💬 Comments ({comments.length})</h3>

      {/* Comment form */}
      <form onSubmit={handleSubmit} className="flex flex-col gap-2 mb-4">
        {!user && (
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Your name (optional)"
            maxLength={50}
            className="px-3 py-2 bg-surface border border-gray-700 rounded-lg text-sm focus:border-brand outline-none"
          />
        )}
        <div className="flex gap-2">
          <input
            type="text"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Add a comment..."
            maxLength={500}
            className="flex-1 px-3 py-2 bg-surface border border-gray-700 rounded-lg text-sm focus:border-brand outline-none"
          />
          <button
            type="submit"
            disabled={submitting || !text.trim()}
            className="px-4 py-2 bg-brand rounded-lg text-sm font-medium hover:bg-brand-dark transition disabled:opacity-50"
          >
            Post
          </button>
        </div>
      </form>

      {/* Comments list */}
      <div className="space-y-3 max-h-[300px] overflow-y-auto">
        {comments.map((c) => (
          <div key={c.id} className="p-3 bg-surface-elevated rounded-lg">
            <div className="flex items-center justify-between mb-1">
              <span className="text-xs font-medium text-brand-light">{c.author_name}</span>
              <span className="text-[10px] text-gray-500">
                {new Date(c.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
              </span>
            </div>
            <p className="text-sm text-gray-300">{c.text}</p>
          </div>
        ))}
        {comments.length === 0 && (
          <p className="text-center text-xs text-gray-500 py-4">No comments yet. Be the first!</p>
        )}
      </div>
    </div>
  );
}

export { type CommentData };
