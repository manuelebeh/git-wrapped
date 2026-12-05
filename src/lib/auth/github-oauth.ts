import "server-only";

/**
 * GitHub OAuth App web flow, scope `read:user` only.
 * - login:    state + PKCE (S256) stored in a short-lived httpOnly cookie → redirect to GitHub
 * - callback: check state, exchange code + code_verifier, fetch /user, create session
 * - logout:   revoke the token on GitHub, clear the session cookie
 */
export const GITHUB_SCOPE = "read:user";
