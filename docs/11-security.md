# Security checklist

The package checks everything that apps send. It cannot see your pages, sessions and settings, so these are yours.

**Pages**

- [ ] Protect the login, consent, device and logout forms against CSRF.
- [ ] Forbid showing them in a frame, with `X-Frame-Options: DENY` or `frame-ancestors 'none'`.
- [ ] Escape client names, scopes and error messages.
- [ ] Say who is signed in, and which app is asking.
- [ ] On the device page, tell users to approve only a code on a device in front of them.

**Sessions**

- [ ] Change the session ID when a user signs in.
- [ ] Mark session cookies `Secure`, `HttpOnly` and `SameSite=Lax`.
- [ ] Keep the unfinished request in the session, never in a hidden form field or the address.
- [ ] Use a permanent user ID, and never give a client the same one.
- [ ] Call `signOut` for every way a user can sign out, and `disconnect` when a password is reset or an account is disabled.
- [ ] Return null from `claims` for disabled users.

**Server**

- [ ] Use `https` everywhere.
- [ ] Limit requests: strictly on the login and device pages, and generously on `/oauth2`, where one address can stand for many users.
- [ ] Limit the size of request bodies to about 64 KB.
- [ ] Use a database store, and keep the encryption secret out of it and its backups.
- [ ] Do not log tokens, codes, secrets, or the addresses users are sent to.

**Clients**

- [ ] Store hashes of secrets, not the secrets.
- [ ] Use `skipConsent` only for your own apps.
- [ ] Leave `requirePkce` on unless an app fails without it.

## Report a vulnerability

Please do not open a public issue. Use "Report a vulnerability" on the repository's Security tab.
