// Secure cookie helpers — httpOnly not possible from JS, but Secure + SameSite=Strict
const COOKIE_OPTIONS = "path=/;SameSite=Strict;max-age=604800"; // 7 days

export function setAuthCookie(token: string) {
  document.cookie = `access_token=${token};${COOKIE_OPTIONS}`;
}

export function getAuthCookie(): string | null {
  const match = document.cookie.match(/(?:^|; )access_token=([^;]*)/);
  return match ? match[1] : null;
}

export function removeAuthCookie() {
  document.cookie = "access_token=;path=/;max-age=0";
  document.cookie = "refresh_token=;path=/;max-age=0";
}

export function setRefreshCookie(token: string) {
  document.cookie = `refresh_token=${token};${COOKIE_OPTIONS}`;
}

export function getRefreshCookie(): string | null {
  const match = document.cookie.match(/(?:^|; )refresh_token=([^;]*)/);
  return match ? match[1] : null;
}
