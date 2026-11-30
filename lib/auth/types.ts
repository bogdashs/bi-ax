export type AuthState = {
  error?: string;
  /**
   * The server reached the one-time captcha check. Its token is spent, so the
   * form has to show a fresh challenge before the next attempt.
   */
  captchaUsed?: boolean;
};

export const EMPTY_AUTH_STATE: AuthState = {};

/** Result of asking the server to email a registration code. */
export type CodeRequestState =
  | { ok: true }
  | { ok: false; error: string };

/** Form state for reset / deletion flows: either a generic success or a reason. */
export type NoticeState = {
  ok?: boolean;
  error?: string;
  /** The one-time captcha token was spent; the form must ask for a new one. */
  captchaUsed?: boolean;
};

export const EMPTY_NOTICE_STATE: NoticeState = {};
