// Cloudflare Turnstile token hand-over between the widget and the auth calls in the store.
// Active only when NEXT_PUBLIC_TURNSTILE_SITE_KEY is set; then Supabase (Auth > Attack Protection) must have captcha enabled too,
// because Supabase requires the token on sign up, log in and password reset as soon as it is switched on.
let token: string | undefined;
let reset: (() => void) | undefined;

export const captchaEnabled = !!process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
export function setCaptchaToken(t: string | undefined, resetWidget?: () => void) {
  token = t;
  if (resetWidget) reset = resetWidget;
}
/** Returns the current token once (tokens are single-use) and asks the widget for a fresh one. */
export function takeCaptchaToken(): string | undefined {
  const t = token;
  token = undefined;
  reset?.();
  return t;
}
