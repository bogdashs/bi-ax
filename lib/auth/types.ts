export type AuthState = {
  error?: string;
};

export const EMPTY_AUTH_STATE: AuthState = {};

/** Result of asking the server to email a registration code. */
export type CodeRequestState =
  | { ok: true }
  | { ok: false; error: string };

/** Form state for reset / deletion flows: either a generic success or a reason. */
export type NoticeState = { ok?: boolean; error?: string };

export const EMPTY_NOTICE_STATE: NoticeState = {};
