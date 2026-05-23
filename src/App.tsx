import { useState, useRef, useEffect } from "react";
import { BrowserRouter, Routes, Route, useNavigate } from "react-router-dom";
import { Toaster } from "react-hot-toast";
import { HelmetProvider } from "react-helmet-async";
import { MemeProvider, useMemeContext } from "./contexts/MemeContext";
import { AuthProvider, useAuth } from "./contexts/AuthContext";
import { ProgressStepper } from "./components/ProgressStepper";
import { AuthModal } from "./components/AuthModal";
import { Home } from "./pages/Home";
import { Editor } from "./pages/Editor";
import { Share } from "./pages/Share";
import { MyMemes } from "./pages/MyMemes";

function AppLayout() {
  const { state } = useMemeContext();
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [showAuth, setShowAuth] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Close dropdown on outside click
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) setShowDropdown(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  return (
    <div className="min-h-screen bg-surface">
      {/* Top Bar */}
      <header className="sticky top-0 z-40 bg-surface/90 backdrop-blur border-b border-gray-800">
        <div className="flex items-center justify-between px-4 py-2">
          {/* Logo */}
          <button onClick={() => navigate("/")} className="flex items-center gap-2 shrink-0">
            <span className="text-xl">✨</span>
            <span className="text-sm font-bold bg-gradient-to-r from-brand to-pink-500 bg-clip-text text-transparent">
              Magicthon
            </span>
          </button>

          {/* Profile */}
          <div className="flex items-center gap-2 shrink-0">
            {user ? (
              <div className="relative" ref={dropdownRef}>
                <button
                  onClick={() => setShowDropdown(!showDropdown)}
                  className="flex items-center gap-1 px-3 py-1.5 text-xs bg-surface-elevated border border-gray-700 rounded-full hover:border-brand transition"
                >
                  <span>👤</span>
                  <span className="hidden sm:inline">{user.username}</span>
                  <span className="text-gray-500">▾</span>
                </button>
                {showDropdown && (
                  <div className="absolute right-0 mt-2 w-44 bg-surface-elevated border border-gray-700 rounded-lg shadow-xl z-50 overflow-hidden">
                    <div className="px-4 py-2 border-b border-gray-700 sm:hidden">
                      <p className="text-xs text-gray-400">{user.username}</p>
                    </div>
                    <button
                      onClick={() => { navigate("/my-memes"); setShowDropdown(false); }}
                      className="w-full px-4 py-2.5 text-left text-sm hover:bg-surface-card transition"
                    >
                      🖼️ My Memes
                    </button>
                    <button
                      onClick={() => { logout(); setShowDropdown(false); }}
                      className="w-full px-4 py-2.5 text-left text-sm text-red-400 hover:bg-surface-card transition"
                    >
                      🚪 Logout
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <button
                onClick={() => setShowAuth(true)}
                className="px-3 py-1.5 text-xs bg-surface-elevated border border-gray-700 rounded-full hover:border-brand transition"
              >
                Login
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Progress Stepper — below topbar, above content */}
      <div className="px-4 pt-3">
        <ProgressStepper currentStep={state.step} />
      </div>

      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/editor" element={<Editor />} />
        <Route path="/share/:shareId" element={<Share />} />
        <Route path="/m/:shareId" element={<Share />} />
        <Route path="/my-memes" element={<MyMemes />} />
      </Routes>

      {showAuth && <AuthModal onClose={() => setShowAuth(false)} />}
    </div>
  );
}

export default function App() {
  return (
    <HelmetProvider>
      <BrowserRouter>
        <AuthProvider>
          <MemeProvider>
            <AppLayout />
            <Toaster
              position="bottom-center"
              toastOptions={{
                style: { background: "#1a1a2e", color: "#fff", border: "1px solid #333" },
              }}
            />
          </MemeProvider>
        </AuthProvider>
      </BrowserRouter>
    </HelmetProvider>
  );
}
