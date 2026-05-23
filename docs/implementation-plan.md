# Magicthon Implementation Plan

## Overview
AI-powered meme generator: React + Django + Fabric.js + WebSocket + OpenRouter (free vision models)

---

## Part 1: Local Development Build

### Phase 1: Project Scaffolding
**Goal:** Get both frontend and backend running locally with basic config.

| Task | Details |
|------|---------|
| 1.1 | Initialize Django project (`backend/`) with DRF, SQLite, in-memory channel layer |
| 1.2 | Initialize Vite + React + TypeScript project (`frontend/`) |
| 1.3 | Configure Tailwind CSS + design system (dark theme, brand colors) |
| 1.4 | Set up folder structure per spec (components, pages, hooks, contexts, services) |
| 1.5 | Configure CORS for local dev (`localhost:5173` ↔ `localhost:8000`) |
| 1.6 | Create `.env` files with OpenRouter key + local settings |
| 1.7 | Create Django models + run migrations (SQLite) |
| 1.8 | Set up Django Channels with in-memory channel layer |
| 1.9 | Configure local file storage (Django `MEDIA_ROOT`) instead of Cloudinary |

### Phase 2: Upload Flow (Step 1)
**Goal:** User can upload/paste/capture an image and see a preview.

| Task | Details |
|------|---------|
| 2.1 | Backend: `POST /api/upload/` — validate file type/size, save to local media, return image metadata |
| 2.2 | Frontend: `UploadZone` component — drag/drop with react-dropzone + visual feedback |
| 2.3 | Frontend: Clipboard paste support (Ctrl+V listener) |
| 2.4 | Frontend: `WebcamCapture` modal with react-webcam |
| 2.5 | Frontend: Client-side compression with browser-image-compression |
| 2.6 | Frontend: Image preview with file info + "Continue" CTA |
| 2.7 | Frontend: File type/size validation with error messages |

### Phase 3: AI Suggestion Engine (Step 2)
**Goal:** Uploaded image → 6 funny, photo-aware meme suggestions via OpenRouter.

| Task | Details |
|------|---------|
| 3.1 | Backend: `openrouter_client.py` — OpenAI SDK with OpenRouter base_url |
| 3.2 | Backend: Model fallback chain (Gemma 4 → Llama 4 Maverick → Gemma 4 26B) |
| 3.3 | Backend: System prompt integration (the "Soul" prompt from spec) |
| 3.4 | Backend: `POST /api/suggest/` — send image to vision model, return 6 suggestions |
| 3.5 | Backend: Error handling — timeout (15s per model), JSON parse failures, empty responses |
| 3.6 | Frontend: Skeleton loading animation during AI processing |
| 3.7 | Frontend: Retry button on failure/timeout |

### Phase 4: Suggestion Grid + Pick (Step 3)
**Goal:** Display 6 live previews, user picks one.

| Task | Details |
|------|---------|
| 4.1 | Frontend: `SuggestionGrid` — responsive 2x3 grid layout |
| 4.2 | Frontend: `MemePreview` cards — render photo + AI captions overlaid |
| 4.3 | Frontend: Selection indicator (purple border + checkmark) |
| 4.4 | Frontend: Hover/tap animations with scale transform |

### Phase 5: Canvas Editor (Step 4)
**Goal:** Full Fabric.js editor with editable, draggable text + styling.

| Task | Details |
|------|---------|
| 5.1 | Frontend: `MemeCanvas` — Fabric.js canvas with background image + text objects |
| 5.2 | Frontend: Inline text editing (double-click to edit) |
| 5.3 | Frontend: Draggable text positioning |
| 5.4 | Frontend: `StyleToolbar` — font family, size, color picker, stroke/shadow |
| 5.5 | Frontend: 6 meme template JSON configs |
| 5.6 | Frontend: `TemplateSwapper` — thumbnail strip for one-click template switching |
| 5.7 | Frontend: Undo/Redo (Ctrl+Z / Ctrl+Y) |

### Phase 6: Export + Share (Step 5)
**Goal:** Export PNG, generate shareable link, social meta tags.

| Task | Details |
|------|---------|
| 6.1 | Backend: `POST /api/memes/export/` — receive base64 PNG + canvas JSON, save, generate share_id |
| 6.2 | Backend: `GET /api/memes/{share_id}/` — return meme data for public view |
| 6.3 | Frontend: PNG export via `fabric.toDataURL()` |
| 6.4 | Frontend: Copy to clipboard (Clipboard API) + toast notification |
| 6.5 | Frontend: Download button (PNG to device) |
| 6.6 | Frontend: Share page with OG meta tags (react-helmet-async) |
| 6.7 | Frontend: Confetti animation on successful share |

### Phase 7: Reactions + WebSocket (Step 6)
**Goal:** Live emoji reactions via WebSocket, no signup required.

| Task | Details |
|------|---------|
| 7.1 | Backend: `POST /api/memes/{share_id}/react/` — add reaction, IP rate limiting |
| 7.2 | Backend: `GET /api/memes/{share_id}/reactions/` — fetch counts |
| 7.3 | Backend: Django Channels WebSocket consumer (in-memory layer) |
| 7.4 | Backend: Broadcast reaction updates to all connected clients |
| 7.5 | Frontend: `ReactionBar` — 4 emoji buttons (😂🔥💀👎) |
| 7.6 | Frontend: WebSocket client with auto-reconnect (exponential backoff) |
| 7.7 | Frontend: Emoji fly-up animation on click |
| 7.8 | Frontend: Live reaction count updates |

### Phase 8: Mobile + Polish
**Goal:** Fully responsive, animations, error states.

| Task | Details |
|------|---------|
| 8.1 | Responsive pass — all breakpoints (sm/md/lg/xl) |
| 8.2 | Mobile canvas editor — full viewport, sticky bottom toolbar |
| 8.3 | Touch gestures for Fabric.js (pinch/zoom) |
| 8.4 | Progress stepper bar (steps 1-6) |
| 8.5 | Framer Motion page transitions |
| 8.6 | Error states for all API failures |
| 8.7 | "I'm Feeling Lucky" one-click button |
| 8.8 | End-to-end testing on mobile viewport |

### Phase 9: API Security Hardening
**Goal:** Secure all endpoints for production readiness.

| Task | Details |
|------|---------|
| 9.1 | Input validation on all endpoints (file type, size, payload structure) |
| 9.2 | Rate limiting (django-ratelimit) — upload: 10/min, suggest: 5/min, react: 20/min |
| 9.3 | IP hashing with server-side salt for reaction deduplication |
| 9.4 | CSRF protection for non-API routes |
| 9.5 | Content-type validation + sanitization |
| 9.6 | Request size limits (10MB upload, 5MB export) |
| 9.7 | Error responses — never leak internal details |

---

## Part 2: Production Deployment Migration

### Phase 10: Database Migration (SQLite → PostgreSQL)
| Task | Details |
|------|---------|
| 10.1 | Add `psycopg2-binary` + `dj-database-url` to requirements |
| 10.2 | Update `settings.py` to parse `DATABASE_URL` env var |
| 10.3 | Run migrations on Railway PostgreSQL |

### Phase 11: Storage Migration (Local → Cloudinary)
| Task | Details |
|------|---------|
| 11.1 | Create Cloudinary account, get credentials |
| 11.2 | Add `cloudinary` + `django-cloudinary-storage` to requirements |
| 11.3 | Update upload view to use Cloudinary SDK |
| 11.4 | Update export view to upload PNG to Cloudinary |
| 11.5 | Update `DEFAULT_FILE_STORAGE` in settings |

### Phase 12: WebSocket Migration (In-Memory → Redis)
| Task | Details |
|------|---------|
| 12.1 | Add Redis plugin in Railway |
| 12.2 | Add `channels-redis` to requirements |
| 12.3 | Update `CHANNEL_LAYERS` to use `RedisChannelLayer` with `REDIS_URL` |

### Phase 13: Backend Deployment (Railway)
| Task | Details |
|------|---------|
| 13.1 | Create `Procfile`: `web: daphne -b 0.0.0.0 -p $PORT config.asgi:application` |
| 13.2 | Add `runtime.txt` for Python version |
| 13.3 | Set all environment variables in Railway dashboard |
| 13.4 | Configure `ALLOWED_HOSTS` for Railway domain |
| 13.5 | Enable HTTPS (Railway auto-provides) |
| 13.6 | Run `python manage.py migrate` on Railway |
| 13.7 | Smoke test all API endpoints |

### Phase 14: Frontend Deployment (Vercel)
| Task | Details |
|------|---------|
| 14.1 | Connect GitHub repo to Vercel |
| 14.2 | Set `VITE_API_URL` and `VITE_WS_URL` env vars in Vercel |
| 14.3 | Configure build command (`npm run build`) and output dir (`dist/`) |
| 14.4 | Update CORS on backend to allow Vercel domain |
| 14.5 | Test full flow on live URL |
| 14.6 | Test OG meta tags with social media debuggers |

### Phase 15: Final Production Checklist
| Task | Details |
|------|---------|
| 15.1 | `DEBUG=False` in production |
| 15.2 | Static files served via WhiteNoise |
| 15.3 | HTTPS enforced on both ends |
| 15.4 | All env vars set (no hardcoded secrets) |
| 15.5 | OpenRouter API key tested with curl |
| 15.6 | End-to-end test on real mobile device |
| 15.7 | Test WebSocket reconnection on network drop |
| 15.8 | Verify rate limiting works in production |

---

## Tech Stack Summary

| Layer | Local Dev | Production |
|-------|-----------|------------|
| Frontend | Vite dev server (localhost:5173) | Vercel |
| Backend | Django runserver (localhost:8000) | Railway + Daphne |
| Database | SQLite | PostgreSQL (Railway) |
| Storage | Local filesystem (MEDIA_ROOT) | Cloudinary |
| WebSocket | In-memory channel layer | Redis (Railway plugin) |
| AI | OpenRouter free models | Same |

---

## Build Order Priority

```
P0 (Must ship):  Phases 1-7 (full 6-step flow working locally)
P0 (Security):   Phase 9 (API hardening)
P1 (Polish):     Phase 8 (mobile + animations)
P2 (Deploy):     Phases 10-15 (production migration)
```
