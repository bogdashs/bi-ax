/**
 * Yandex SmartCaptcha: a Russian service, so the visitor's IP is not a
 * cross-border transfer. Without keys the check is skipped in development and
 * fails closed in production — better to block signups than to leave them open.
 */
export async function verifyCaptcha(
  token: string,
  ip: string,
): Promise<boolean> {
  const secret = process.env.SMARTCAPTCHA_SERVER_KEY;

  if (!secret) {
    if (process.env.NODE_ENV !== "production") return true;
    console.error("[captcha] SMARTCAPTCHA_SERVER_KEY is not set");
    return false;
  }

  if (!token) return false;

  try {
    const response = await fetch(
      "https://smartcaptcha.yandexcloud.net/validate",
      {
        method: "POST",
        headers: { "content-type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          secret,
          token,
          ...(ip ? { ip } : {}),
        }),
        cache: "no-store",
        // A slow provider must not hold an auth/report request open forever.
        signal: AbortSignal.timeout(8000),
      },
    );

    if (!response.ok) return false;

    const data = (await response.json()) as { status?: string };
    return data.status === "ok";
  } catch (error) {
    console.error("[captcha] validation failed", error);
    return false;
  }
}
