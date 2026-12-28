# geblang-oidc-provider

Building blocks for an OAuth2 and OpenID Connect provider in Geblang, so that other apps can sign in with yours. It has
no framework dependency. To sign in *with* a provider, use
[geblang-auth](https://github.com/dwgebler/geblang-auth) instead.

| Module | What it does |
|---|---|
| `geboidc.clients` | The apps that may ask for tokens |
| `geboidc.metadata` | Clients that describe themselves, such as MCP clients |
| `geboidc.keys` | Signing keys: created, rotated and stored encrypted |
| `geboidc.provider` | The provider: discovery, sign-in requests and tokens |
| `geboidc.requests` | A checked sign-in request, and who is signed in |
| `geboidc.grants` | Storage for codes and tokens |
| `geboidc.errors` | Refused requests |

**Status:** in development, not yet released. The protocol is complete.
Needs Geblang 1.55.2 or later.

## Install

The package needs `geblang-auth` (namespace `gebauth`), which your app installs itself.

## Set up a provider

```gb
import geboidc.clients as clients;
import geboidc.grants as grants;
import geboidc.keys as keys;
import geboidc.provider as provider;
import secrets;

let site = provider.Provider({
    "issuer": "https://id.example.com",
    "scopes": ["openid", "profile", "email"],
    "clients": clients.ClientList([
        clients.Client({
            "id": "shop",
            "name": "Example Shop",
            "authMethod": "client_secret_basic",
            "secret": secrets.requireEnv("SHOP_CLIENT_SECRET"),
            "redirectUris": ["https://shop.example.com/auth/callback"],
            "scopes": ["openid", "email"],
        }),
    ]),
    "keys": keys.KeyRing({
        "store": keyStore,
        "encryptionSecrets": [secrets.requireEnv("KEY_ENCRYPTION_SECRET")],
    }),
    "grants": grants.MemoryGrantStore(),
    "claims": func(string subject, list<string> scopes): any {
        let user = findUser(subject);
        return user == null ? null : (scopes.contains("email") ? {"email": user.email, "email_verified": true} : {});
    },
});
```

Create the provider once, at startup, and share it. Then serve:

- `site.metadata()` as JSON at every path in `site.metadataPaths()`. These start at the root of the host, even when the
  issuer has a path.
- `site.keys.jwks()` as JSON at `/oauth2/jwks` after the issuer, or where the `paths` option says. Let clients cache it for
  `site.keys.cacheSeconds()`, and no longer.

The issuer cannot change later, because every client and token names it.

`claims` says what clients learn about a user, for the scopes they were granted. It is asked at sign-in, refresh, userinfo and
introspection. Return null for a user who may no longer sign in, and all of those stop working for them.

## The authorize endpoint

Serve it for `GET` and `POST` at `/oauth2/authorize`.

```gb
import geboidc.errors as errors;
import geboidc.requests as requests;

try {
    let request = site.authorize(provider.parseForm(query));
    let step = site.next(request, user, consented);
    # "redirect": send the browser to step.address.
    # "login": keep request.toDict() on the server, sign the user in, then
    #          call site.next again with site.restore(saved).
    # "consent": ask the user, then redirect to site.approve(request, user)
    #            or site.deny(request).
} catch (errors.OAuthError e) {
    # Redirect to e.redirect. If it is empty, show an error page instead.
}
```

- `user` is `requests.SignIn(id, signedInAt, ["pwd"], sessionId)`, or null when nobody is signed in. The ID must be permanent, and must
  not be an email address. `sessionId` names this browser's session at your site and stays the same until the user signs out. Clients
  see only a hash of it. Without it, signing out cannot reach them.
- For "login", have the user sign in even if they already are: the client asked for that. Then use the new sign-in time.
- `consented` is whether this user agreed before to give this client `request.scopes` and `request.resource`. You store that. Desktop and
  mobile apps that return to `localhost` or to their own address scheme ask every time anyway, because another program on the device could
  pretend to be them.
- `site.next` also throws `errors.OAuthError`. Limit request bodies to about 64 KB in your framework; `parseForm` refuses more than 32 KB.
- Protect the consent form against CSRF, and forbid showing it in a frame.

## The token endpoint

Serve it for `POST` at `/oauth2/token`:

```gb
let reply = site.token(authorizationHeader, provider.parseForm(body));
# Send reply.body as JSON, with reply.status and reply.headers.
```

Codes work once, for a minute. Using one twice ends the approval it came from. PKCE is required unless a
client is [registered without it](#clients). Access tokens and
ID tokens last 10 minutes; `accessTokenSeconds` and `idTokenSeconds` change that.

### Refresh tokens

A client gets refresh tokens when its `grants` include both `"authorization_code"` and `"refresh_token"`. Each works once and comes back
with a new one. It lasts 30 days if unused; `refreshTokenSeconds` changes that. Using one twice ends the approval and every token
from it, because someone else may have a copy. The user then has to sign in again.

### Tokens for a client itself

A service with `"client_credentials"` in its `grants` can get a token with no user involved. It covers all the client's scopes unless
the request names fewer. Its `sub` is the client's ID, so **never give a client the same ID as a user.** An API can tell the two apart
because `sub` and `client_id` are equal.

### Storage

`MemoryGrantStore` is for development. To use a database, implement `GrantStore`; `use` must be a single conditional update, so that
only one of several simultaneous requests can succeed.

## Pushed requests

Clients may send their sign-in request directly to the provider, so that the user's browser cannot change it. Serve
`site.push(authorizationHeader, provider.parseForm(body))` for `POST` at `/oauth2/par`. `site.authorize` accepts the reference that the
client then sends, for 90 seconds.

## Sign-in on devices

Televisions and command line tools show a short code, which the user types on their phone or computer. The client needs
`"urn:ietf:params:oauth:grant-type:device_code"` in its `grants`; `clients.DEVICE_GRANT` is the same text.

1. Serve `site.startDevice(authorizationHeader, provider.parseForm(body))` for `POST` at `/oauth2/device_authorization`.
2. Serve a page at `/device` that asks for the code. The address may already contain it as `user_code`.
3. Have the user sign in, then show them what they are about to allow:

```gb
let request = site.device(code);
if (request == null) {
    # Wrong, expired or already used. Ask for the code again.
} else {
    # Show request.client.name, request.scopes, request.resource and the code.
}
# When they answer:
bool done = site.approveDevice(code, user);
bool refused = site.denyDevice(code);
```

- **Always ask, even if they agreed before,** and tell them to continue only if the code is on a device in front of them. A common trick
  is to send someone a code and hope they approve it.
- Limit how often each user and address can try a code. Codes last 10 minutes.
- Protect the page against CSRF, and forbid showing it in a frame.

## Userinfo, revocation and introspection

| Serve | At | With |
|---|---|---|
| `GET` and `POST` | `/oauth2/userinfo` | `site.userinfo(authorizationHeader)` |
| `POST` | `/oauth2/revoke` | `site.revoke(authorizationHeader, provider.parseForm(body))` |
| `POST` | `/oauth2/introspect` | `site.introspect(authorizationHeader, provider.parseForm(body))` |

Each returns the same kind of reply as `site.token`.

- **Userinfo** accepts only tokens issued without a `resource`. Otherwise any API that receives a token could use it to read the user's
  profile.
- **Revoking** a refresh token ends the whole approval. A revoked access token stops working here and at introspection, but an API that
  checks JWTs by itself accepts it until it expires, at most 10 minutes later. Give the client `"accessTokens": "opaque"` if that is
  too long.
- **Introspection** is how an API checks opaque tokens. Register the API as a client of its own, which can see only tokens meant for it:

```gb
clients.Client({
    "id": "orders-api",
    "authMethod": "client_secret_basic",
    "secret": secrets.requireEnv("ORDERS_API_SECRET"),
    "grants": [],
    "introspects": ["https://orders.example.com"],
});
```

## Logout

### When a user signs out of your site

Whatever made them sign out, call `signOut` with the same `SignIn`, then tell the clients in the background:

```gb
for (notice in site.signOut(user)) {
    # In a job queue, or async.run. False means the client did not confirm, so try again later.
    site.deliver(notice);
}
```

This ends the refresh tokens the session gave out. Two kinds survive: those of devices, and those of clients that were granted the
`offline_access` scope. Offer that scope to apps that must keep working after the user leaves, by listing it in `scopes`.

Clients hear about a logout if they have a `backchannelLogoutUri`, for up to 30 days after sign-in. Set `sessionSeconds` if sessions at
your site can last longer.

### When a client asks for it

Serve `GET` and `POST` at `/oauth2/logout`:

```gb
let request = site.logout(params, user);
if (request.confirm) {
    # Ask "Do you want to sign out?" and keep `params`. Any site can send users here.
}
# Then end your own session, call signOut as above, and go to
# request.redirect, or to a page of your own if that is empty.
```

It throws `errors.OAuthError` for a bad request. Show an error page then, and do not redirect.

### When access must end everywhere

`site.disconnect(userId)` ends every approval the user has given, on every device. Call it after a password reset, or when you disable
an account. `site.disconnect(userId, clientId)` does it for one app. Both return notices to deliver.

## Clients

- **Secrets:** use `clients.newSecret()`. Shorter than 32 characters is refused. `client.toDict()` gives you everything to
  store, with hashes in place of secrets, and `Client(stored)` builds the client again. To load clients from a table,
  implement `ClientStore`.
- **Apps that cannot keep a secret,** such as browser, mobile and desktop apps, use `"authMethod": "none"`.
- **Redirect addresses** must match exactly. They can be `https`, `http` on this machine (`localhost`, `127.0.0.1` or `[::1]`,
  where any port is accepted), or an app's own scheme if it contains a dot, such as `com.example.app:/callback`.
- **`"requirePkce": false`** is for older apps that do not support PKCE, and are refused with "code_challenge is required". It is only accepted
  for registered clients with a secret or key. PKCE protects users from being signed in with someone else's code, so without it the app
  must check `state` and `nonce` itself. If the app does send PKCE, it is checked as usual.
- **`skipConsent`** is for your own apps. It is refused where another program could pass itself off as the app.

## Clients that describe themselves

MCP clients such as Claude Code and VS Code can sign in without being registered first. Their client ID is an `https` address, and the
provider reads the client's name and redirect addresses from the document there (OAuth Client ID Metadata Documents). Turn it on by
wrapping your clients:

```gb
import geboidc.metadata as metadata;

let known = metadata.MetadataClients({
    "clients": clients.ClientList([]),      # your own, asked first
    "scopes": ["openid", "email"],
    "resources": ["https://mcp.example.com"],
});
```

Pass it to the provider as `clients`.

| Option | Default | Meaning |
|---|---|---|
| `clients` | none | A `ClientStore` with the clients you registered |
| `scopes`, `resources` | `openid`, none | What **any** such client may ask a user for |
| `allows` | every host | `func(string host): bool`, to accept only some |
| `cacheSeconds` | 900 | How long a document is used before it is read again |
| `transport` | `metadata.publicTransport()` | How documents are read |

- **Anyone can be such a client.** Users are asked every time, even if they agreed before, and errors are shown on your page rather than sent to
  the client. Show them `clients.hostOf(request.client.id)`,
  because the client chose its own name.
- **Warn them** when `request.client.canBeCopied(request.redirectUri)` is true and the client is not registered. The user then returns to a
  program on their own computer, and any program there could pretend to be this one.
- Every endpoint that takes a `client_id` may read a stranger's address, which can take 5 seconds. Limit requests to all of them.
- **Do not load the client's logo** in your page. The provider ignores it.
- They can use codes and refresh tokens, but not devices, client credentials or shared secrets.
- Strangers choose which addresses are read, so private networks are refused, redirects are not followed, and time and size are limited.
  The provider reads these clients' keys the same way; its `publicTransport` option replaces that. A transport of your own must
  refuse private networks too. If your server uses an HTTP proxy, make the proxy refuse them as well.
- If a client's website stops answering, a client already known keeps working for a day.
- The caching instructions of the client's website are not followed; `cacheSeconds` decides alone.

## Signing keys

Keys look after themselves. Each is published a day before it is used, signs for 90 days, and stays published for a day
afterwards; all three are options.

Implement `KeyStore` to keep keys in a database. `MemoryKeyStore` is for development: tokens stop working when the program
restarts. `add` must return false when the `slot` is taken, which needs a unique column, because that is how several servers
agree on one new key.

Private keys are encrypted before they reach the store. **Keep the encryption secret safe and separate from the database.**
Without it the keys cannot be read, and the provider reports that rather than making new ones.

If a key may have leaked, call `site.keys.revoke(kid)`. Other servers stop using it within `refreshSeconds`, and clients
stop trusting it once their cached copy expires.

## Development

`make` checks the code and runs the tests on both Geblang backends. It expects `geblang-auth` beside this folder; set
`GEBAUTH` if it is elsewhere.
