import "server-only";

/**
 * Stateless session: encrypted (JWE, via jose), httpOnly, Secure, SameSite=Lax cookie.
 * Holds { login, accessToken, expiresAt }. Max 8 h (= GitHub expiring token lifetime),
 * then the user signs in again: no refresh logic.
 * The access token never reaches the client.
 */
export interface Session {
  login: string;
  accessToken: string;
  expiresAt: number;
}

export async function getSession(): Promise<Session | null> {
  throw new Error("Not implemented");
}
