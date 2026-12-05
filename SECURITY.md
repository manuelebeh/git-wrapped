# Security Policy

## Supported versions

Only the latest version deployed from `main` is supported.

## Reporting a vulnerability

Please **do not** report security issues through public issues, discussions or pull requests.

Report them privately through GitHub: go to the repository's **Security** tab, then **Report a vulnerability** ([private vulnerability reporting](https://docs.github.com/en/code-security/security-advisories/guidance-on-reporting-and-writing-information-about-vulnerabilities/privately-reporting-a-security-vulnerability)).

Please include:

- a description of the issue and its impact,
- steps to reproduce or a proof of concept,
- affected routes, files or versions, if known.

You can expect an acknowledgment within 72 hours and an update on the fix within 14 days. Once fixed, the issue will be disclosed in a security advisory, with credit if you wish.

## Scope

Of particular interest:

- the GitHub OAuth flow (`state`, PKCE, callback handling),
- session cookies and access token handling (a user's token must never reach the browser or another user),
- leaks of private data through caching, logs, URLs or the share card,
- abuse of the server-side GitHub token.

Out of scope: rate limiting of GitHub's API itself, issues in third-party dependencies without a demonstrated impact on this project (report those upstream), and social engineering.
