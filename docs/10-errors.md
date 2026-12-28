# Errors

- **`geboidc.errors.OAuthError`**: a request was refused. Expect these, and catch them.
- **`ValueError`**: your settings are wrong. Most appear at startup.
- **`RuntimeError`** from `KeyRing`: the signing keys cannot be read or saved. Check the encryption secret and the store.

An `OAuthError` has:

| Field | Meaning |
|---|---|
| `code` | An OAuth2 error code |
| `message` | A short explanation for the app's developer. Escape it if you show it |
| `status` | The HTTP status for an error page |
| `redirect` | Where to send the browser. Empty when the app or its address cannot be trusted: show an error page then |

Only calls behind your own pages throw it: `authorize`, `next`, `approve`, `restore`, `logout`, and `parseForm`. The calls that return a
`Reply`, such as `site.token`, turn errors into the right answer themselves.

## What app developers will ask you about

| They see | Usual cause |
|---|---|
| `there is no such client` | A wrong client ID |
| `redirect_uri is not registered for this client` | The address differs from the registered one, perhaps by a slash at the end |
| `code_challenge is required` | The app does not use PKCE. See [Apps without PKCE](03-clients.md#apps-without-pkce) |
| `code_verifier is required` | The app sent a challenge, but not the matching verifier |
| `invalid_client` | A wrong secret, or sent another way than `authMethod` says |
| `unauthorized_client` | The client's `grants` do not include this one |
| `invalid_scope` | The client may have none of the scopes it asked for |
| `invalid_target` | The API is not in the client's `resources` |
| `invalid_grant` | The code or refresh token has expired, or was already used |
| `access_denied` | The user refused |
| `login_required`, `consent_required` | The app asked not to show a page, but one is needed |
| `authorization_pending` | Normal: the user has not answered yet on their phone |
