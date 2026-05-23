import { useState } from "react";
import toast from "react-hot-toast";
import { registerUser, loginUser } from "../utils/api";
import { useAuth } from "../contexts/AuthContext";

interface Props {
  onClose: () => void;
}

export function AuthModal({ onClose }: Props) {
  const { setUser } = useAuth();
  const [isLogin, setIsLogin] = useState(true);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const fn = isLogin ? loginUser : registerUser;
      const data = await fn(username, password);
      setUser(data.user);
      toast.success(isLogin ? "Welcome back!" : "Account created!");
      onClose();
    } catch (err: any) {
      const msg = err?.response?.data?.error || err?.response?.data?.detail || "Auth failed.";
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4" role="dialog" aria-modal="true">
      <div className="bg-surface-elevated rounded-xl p-6 w-full max-w-sm border border-gray-700">
        <div className="flex justify-between items-center mb-5">
          <h2 className="text-lg font-semibold">{isLogin ? "Login" : "Create Account"}</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-white text-xl">×</button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          <input
            type="text"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder="Username"
            minLength={3}
            required
            className="w-full px-3 py-2.5 bg-surface border border-gray-700 rounded-lg text-sm focus:border-brand outline-none"
          />
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Password"
            minLength={6}
            required
            className="w-full px-3 py-2.5 bg-surface border border-gray-700 rounded-lg text-sm focus:border-brand outline-none"
          />
          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 bg-brand rounded-lg font-semibold hover:bg-brand-dark transition disabled:opacity-50"
          >
            {loading ? "..." : isLogin ? "Login" : "Sign Up"}
          </button>
        </form>

        <p className="text-center text-xs text-gray-500 mt-4">
          {isLogin ? "Don't have an account?" : "Already have an account?"}{" "}
          <button onClick={() => setIsLogin(!isLogin)} className="text-brand-light hover:underline">
            {isLogin ? "Sign up" : "Login"}
          </button>
        </p>
      </div>
    </div>
  );
}
