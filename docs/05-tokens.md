# Tokens and APIs

## Access tokens for your API

An API has an address, such as `https://orders.example.com`. List it in the client's `resources`, and its permissions in `scopes`:

```gb
clients.Client({
    "id": "shop",
    "name": "Example Shop",
    "authMethod": "client_secret_basic",
    "secret": shopSecret,
    "redirectUris": ["https://shop.example.com/auth/callback"],
    "scopes": ["openid", "orders:read"],
    "resources": ["https://orders.example.com"],
});
```

The provider's own `scopes` must include `orders:read` as well. The app then sends `resource=https://orders.example.com` when it signs a user
in, and gets a token that only this API accepts.

The API checks it with `gebauth.bearer` from geblang-auth:

```gb
import gebauth.bearer as bearer;

let verifier = bearer.JwtVerifier({
    "issuer": "https://id.example.com",
    "audience": "https://orders.example.com",
    "jwksUri": "https://id.example.com/oauth2/jwks",
});
```

geblang-auth's [guide](https://github.com/dwgebler/geblang-auth/blob/v1.0.0/docs/04-protect-an-api.md) has the rest. Other languages can use
any JWT library that checks `iss`, `aud`, `exp` and the type `at+jwt`.

A token issued without a `resource` works only at your provider's own `/oauth2/userinfo`. A token issued with one is refused there, because
otherwise every API that receives a token could read the user's profile.

## Opaque tokens

An API that checks JWTs by itself accepts a revoked token until it expires, at most 10 minutes later. If that is too long, set
`"accessTokens": "opaque"` on the client. The API then asks the provider about every token, and needs a client of its own to do so:

```gb
clients.Client({
    "id": "orders-api",
    "authMethod": "client_secret_basic",
    "secret": ordersApiSecret,
    "grants": [],
    "introspects": ["https://orders.example.com"],
});
```

It posts `token` to `/oauth2/introspect`, and learns only about tokens meant for it.

## Refresh tokens

A client gets them when its `grants` include both `authorization_code` and `refresh_token`.

- Each works once, and comes back with a new one. It lasts 30 days if unused.
- Using one twice ends the approval and every token from it, because someone else may have a copy. The user has to sign in again.
- They end when the user signs out of your site, unless the client was granted the `offline_access` scope. Offer that scope to apps that
  must keep working after the user leaves, by listing it in `scopes`.

## Tokens for a service

A client with `client_credentials` in its `grants` gets a token with no user involved:

```sh
curl -u "$CLIENT_ID:$CLIENT_SECRET" -d grant_type=client_credentials -d resource=https://orders.example.com \
  https://id.example.com/oauth2/token
```

It covers all the client's scopes unless the request names fewer. `sub` is the client's ID, so an API can tell it from a user's token because `sub` and
`client_id` are equal. **Never give a client the same ID as a user.**

## Revoking

Clients post `token` to `/oauth2/revoke`. Revoking a refresh token ends the whole approval. To end access yourself, see
[Logout](07-logout.md#end-access-everywhere).
