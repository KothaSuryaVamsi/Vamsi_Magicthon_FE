import axios from "axios";
import { API_BASE_URL } from "../constants";
import { setAuthCookie, getAuthCookie, removeAuthCookie, setRefreshCookie } from "./cookies";

const api = axios.create({
  baseURL: `${API_BASE_URL}/api`,
  timeout: 120000,
});

// Attach JWT token from cookie
api.interceptors.request.use((config) => {
  const token = getAuthCookie();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

export interface UploadResponse {
  id: string;
  image_url: string;
  width: number;
  height: number;
}

export interface Suggestion {
  id: string;
  caption_top: string;
  caption_bottom: string;
  template_style: string;
  format_name: string;
  humor_type: string;
  humor_description: string;
  text_color?: string;
}

export interface MemeResponse {
  id: string;
  share_id: string;
  share_link: string;
  png_url: string;
  reactions: Record<string, number>;
  source_image_id: string;
  source_image_url: string;
  created_at: string;
}

export async function uploadImage(file: File): Promise<UploadResponse> {
  const formData = new FormData();
  formData.append("image", file);
  const { data } = await api.post("/upload/", formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return data;
}

export async function getSuggestions(imageId: string, mode: string = "normal", language: string = "english", excludeCaptions: string[] = []): Promise<Suggestion[]> {
  const { data } = await api.post("/suggest/", { image_id: imageId, mode, language, exclude_captions: excludeCaptions });
  return data.suggestions;
}

export async function trackSelection(suggestionId: string): Promise<void> {
  await api.post("/track-selection/", { suggestion_id: suggestionId });
}

export async function getTrending(): Promise<{ humor_type: string; picks: number }[]> {
  const { data } = await api.get("/trending/");
  return data.trending;
}

export async function exportMeme(
  imageData: string,
  canvasData: object,
  sourceImageId: string
): Promise<MemeResponse> {
  const { data } = await api.post("/memes/export/", {
    image_data: imageData,
    canvas_data: canvasData,
    source_image_id: sourceImageId,
  });
  return data;
}

export async function getMeme(shareId: string): Promise<MemeResponse> {
  const { data } = await api.get(`/memes/${shareId}/`);
  return data;
}

export async function addReaction(
  shareId: string,
  reactionType: string
): Promise<{ total_reactions: number; reactions: Record<string, number> }> {
  const { data } = await api.post(`/memes/${shareId}/react/`, {
    reaction_type: reactionType,
  });
  return data;
}

export async function getReactions(
  shareId: string
): Promise<{ reactions: Record<string, number> }> {
  const { data } = await api.get(`/memes/${shareId}/reactions/`);
  return data;
}

// ============ AUTH ============

export interface AuthResponse {
  user: { id: number; username: string };
  access: string;
  refresh: string;
}

export async function registerUser(username: string, password: string): Promise<AuthResponse> {
  const { data } = await api.post("/auth/register/", { username, password });
  setAuthCookie(data.access);
  setRefreshCookie(data.refresh);
  return data;
}

export async function loginUser(username: string, password: string): Promise<AuthResponse> {
  const { data } = await api.post("/auth/login/", { username, password });
  setAuthCookie(data.access);
  setRefreshCookie(data.refresh);
  // Fetch user info since SimpleJWT doesn't return it
  const user = await getMe();
  return { user, access: data.access, refresh: data.refresh };
}

export function logoutUser() {
  removeAuthCookie();
}

export async function getMe(): Promise<{ id: number; username: string }> {
  const { data } = await api.get("/auth/me/");
  return data;
}

export async function getMyMemes(): Promise<MemeResponse[]> {
  const { data } = await api.get("/auth/my-memes/");
  return data.memes;
}

// ============ COMMENTS ============

export interface CommentData {
  id: string;
  author_name: string;
  text: string;
  created_at: string;
}

export async function getComments(shareId: string): Promise<CommentData[]> {
  const { data } = await api.get(`/memes/${shareId}/comments/`);
  return data.comments;
}

export async function addComment(shareId: string, text: string, authorName: string): Promise<CommentData> {
  const { data } = await api.post(`/memes/${shareId}/comments/`, { text, author_name: authorName });
  return data;
}

// ============ LOCAL STORAGE (non-logged-in users) ============

export function saveLocalMeme(shareId: string, pngUrl: string) {
  const memes = JSON.parse(localStorage.getItem("local_memes") || "[]");
  if (memes.some((m: any) => m.share_id === shareId)) return;
  memes.unshift({ share_id: shareId, png_url: pngUrl, created_at: new Date().toISOString() });
  localStorage.setItem("local_memes", JSON.stringify(memes.slice(0, 50)));
}

export function getLocalMemes(): { share_id: string; png_url: string; created_at: string }[] {
  return JSON.parse(localStorage.getItem("local_memes") || "[]");
}
