/** A GitHub login: 1 to 39 alphanumerics or single hyphens, not starting or ending with one. */
const LOGIN = /^[a-z\d](?:[a-z\d]|-(?=[a-z\d])){0,38}$/i;

export function isValidUsername(value: string): boolean {
  return LOGIN.test(value);
}

/**
 * What a visitor types into the login field, as a login: spaces trimmed, a leading "@" or a
 * GitHub profile URL ("github.com/octocat", with or without https) reduced to the login.
 */
export function normalizeUsername(input: string): string {
  const value = input.trim();
  const url = value.match(
    /^(?:https?:\/\/)?(?:www\.)?github\.com\/([^/?#\s]+)\/?(?:[?#].*)?$/i,
  );
  if (url) return url[1];
  return value.replace(/^@/, "");
}
