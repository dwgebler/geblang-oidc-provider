# Provider settings and endpoints

Create one `Provider` at startup, and use it for every request:

```gb
import geboidc.clients as clients;
import geboidc.keys as keys;
import geboidc.provider as provider;
import secrets;

let site = provider.Provider({
    "issuer": "https://id.example.com",
    "scopes": ["openid", "email"],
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
    "grants": grantStore,
    "claims": func(string subject, list<string> scopes): any {
        let user = findUser(subject);
        if (user == null) {
            return null;
        }
        return scopes.contains("email") ? {"email": user.email, "email_verified": true} : {};
    },
});
```

## Options

| Option | Default | Meaning |
|---|---|---|
| `issuer` | required | Your site's address. It cannot change later |
| `clients` | required | A [`ClientStore`](03-clients.md) |
| `keys`, `grants` | required | Where [keys and tokens](09-storage-and-keys.md) are kept |
| `claims` | required | What clients learn about a user, for the scopes they were granted |
| `scopes` | `openid` | What clients may be allowed to ask for |
| `accessTokenSeconds`, `idTokenSeconds` | 600 | How long these tokens last |
| `refreshTokenSeconds` | 30 days | How long a refresh token may lie unused |
| `sessionSeconds` | 30 days | How long a user can stay signed in to your site |
| `paths` | below | Where you serve the endpoints, such as `{"device": "/tv"}` |
| `transport` | the network | Reads the keys of clients you registered |
| `publicTransport` | the network, without private addresses | Reads the keys of [other clients](08-mcp-clients.md) |
| `clock` | the time | Returns Unix seconds, for tests |

**`claims`** is asked at sign-in, refresh, userinfo and introspection. Return null for a user who no longer exists or may not sign in. All
of those then stop working for them.

## Endpoints

You serve these. `Authorization` is that header's value, or `""`. `form` is `provider.parseForm(...)` of the posted body.

| Endpoint | Name in `paths` | Method | Answer with |
|---|---|---|---|
| every path in `site.metadataPaths()` | | `GET` | `site.metadata()` as JSON |
| `/oauth2/jwks` | `jwks` | `GET` | `site.keys.jwks()` as JSON |
| `/oauth2/authorize` | `authorize` | `GET`, `POST` | Your pages: [Sign users in](04-sign-in.md) |
| `/oauth2/token` | `token` | `POST` | `site.token(authorization, form)` |
| `/oauth2/userinfo` | `userinfo` | `GET`, `POST` | `site.userinfo(authorization)` |
| `/oauth2/revoke` | `revoke` | `POST` | `site.revoke(authorization, form)` |
| `/oauth2/introspect` | `introspect` | `POST` | `site.introspect(authorization, form)` |
| `/oauth2/par` | `par` | `POST` | `site.push(authorization, form)` |
| `/oauth2/device_authorization` | `deviceAuthorization` | `POST` | `site.startDevice(authorization, form)` |
| `/oauth2/logout` | `logout` | `GET`, `POST` | Your pages: [Logout](07-logout.md) |
| `/device` | `device` | `GET`, `POST` | Your page: [Sign-in on devices](06-devices.md) |

- All of them come after the issuer, except the metadata paths, which start at the root of the host.
- Let clients cache the keys for `site.keys.cacheSeconds()`, and no longer.
- The calls that take `authorization` return a `Reply`. Send `reply.body` as JSON, with `reply.status` and `reply.headers`.
- `parseForm` throws `errors.OAuthError` for a request that is too large. Limit request bodies to about 64 KB in your framework as well.

`site.metadata()` announces all of these endpoints, so serve them all.
