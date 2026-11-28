export type AuthState = {
  error?: string;
};

export const EMPTY_AUTH_STATE: AuthState = {};

/** Result of asking the server to email a registration code. */
export type CodeRequestState =
  | { ok: true }
  | { ok: false; error: string };
