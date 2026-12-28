# geblang-oidc-provider

Building blocks for an OAuth2 and OpenID Connect provider in Geblang, so that other apps can sign in with yours. It has
no framework dependency. To sign in *with* a provider, use
[geblang-auth](https://github.com/dwgebler/geblang-auth) instead.

| Module | What it does |
|---|---|
| `geboidc.clients` | The apps that may ask for tokens |
| `geboidc.keys` | Signing keys: created, rotated and stored encrypted |
| `geboidc.provider` | The provider and its discovery document |

**Status:** in development, not yet released, and not yet usable: there is no authorize or token endpoint so far.
Needs Geblang 1.55.2 or later.

## Install

The package needs `geblang-auth` (namespace `gebauth`), which your app installs itself.

## Set up a provider

```gb
import geboidc.clients as clients;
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
});
```

Create the provider once, at startup, and share it. Then serve:

- `site.metadata()` as JSON at every path in `site.metadataPaths()`. These start at the root of the host, even when the
  issuer has a path.
- `site.keys.jwks()` as JSON at `/oauth2/jwks` after the issuer, or where the `paths` option says. Let clients cache it for
  `site.keys.cacheSeconds()`, and no longer.

The issuer cannot change later, because every client and token names it.

## Clients

- **Secrets:** use `clients.newSecret()`. Shorter than 32 characters is refused. `client.toDict()` gives you everything to
  store, with hashes in place of secrets, and `Client(stored)` builds the client again. To load clients from a table,
  implement `ClientStore`.
- **Apps that cannot keep a secret,** such as browser, mobile and desktop apps, use `"authMethod": "none"`.
- **Redirect addresses** must match exactly. They can be `https`, `http` on this machine (`localhost`, `127.0.0.1` or `[::1]`,
  where any port is accepted), or an app's own scheme if it contains a dot, such as `com.example.app:/callback`.
- **`skipConsent`** is for your own apps. It is refused where another program could pass itself off as the app.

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
