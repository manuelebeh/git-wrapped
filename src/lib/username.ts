/** A GitHub login: 1 to 39 alphanumerics or single hyphens, not starting or ending with one. */
const LOGIN = /^[a-z\d](?:[a-z\d]|-(?=[a-z\d])){0,38}$/i;

export function isValidUsername(value: string): boolean {
  return LOGIN.test(value);
}
