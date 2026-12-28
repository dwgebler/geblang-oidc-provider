# Register the apps

A client is an app that may ask for tokens:

```gb
import geboidc.clients as clients;

let shop = clients.Client({
    "id": "shop",
    "name": "Example Shop",
    "authMethod": "client_secret_basic",
    "secret": shopSecret,
    "redirectUris": ["https://shop.example.com/auth/callback"],
    "grants": ["authorization_code", "refresh_token"],
    "scopes": ["openid", "email"],
});
```

## Which kind of app?

| App | `authMethod` | `grants` |
|---|---|---|
| Website with a server | `client_secret_basic` or `client_secret_post` | `authorization_code`, and `refresh_token` if it works while the user is away |
| Browser, mobile or desktop app | `none` | the same |
| Service, with no user | `client_secret_basic` | `client_credentials` |
| Television or command line tool | `none` | `clients.DEVICE_GRANT`, and `refresh_token` |
| Your API, to [check opaque tokens](05-tokens.md#opaque-tokens) | `client_secret_basic` | none: `[]` |

`private_key_jwt` replaces a secret with a key pair, and is stronger. Give the public keys as `jwks`, or as an address in `jwksUri`.

## Options

| Option | Default | Meaning |
|---|---|---|
| `id` | required | The client ID. **Never the same as a user's ID** |
| `name` | the ID | What users see |
| `authMethod` | required | How the app proves who it is |
| `secret` or `secretHashes` | | The secret, or stored hashes of it |
| `redirectUris` | none | Where users may return to |
| `postLogoutRedirectUris` | none | Where users may return to after signing out |
| `backchannelLogoutUri` | none | Where to tell the app that a user signed out |
| `grants` | `authorization_code` | How it may get tokens |
| `scopes` | `openid` | What it may ask for |
| `resources` | none | The APIs it may ask for tokens for |
| `introspects` | none | For an API: its own addresses |
| `accessTokens` | `jwt` | `jwt` or `opaque` |
| `idTokenAlg` | the provider's first | A signing algorithm this app needs |
| `skipConsent` | false | Do not ask users. For your own apps only |
| `requirePkce` | true | See [below](#apps-without-pkce) |

**Redirect addresses** must match exactly. They can be:

- `https` addresses;
- `http` on the user's own machine (`localhost`, `127.0.0.1` or `[::1]`), where any port is accepted;
- an app's own scheme, if it contains a dot, such as `com.example.app:/callback`.

`skipConsent` is refused where another program could pass itself off as the app.

## Secrets

```gb
string secret = clients.newSecret();
```

Show it to the app's developer once, and store only its hash. Secrets shorter than 32 characters are refused.

To change a secret without an interruption, accept both for a while:

```gb
let hashes = [clients.hashSecret(newSecret), clients.hashSecret(oldSecret)];
```

and pass them as `secretHashes`.

## Load clients from a table

`client.toDict()` holds everything to store, with hashes in place of secrets, and `Client(stored)` builds the client again:

```gb
import json;

class SavedClients implements clients.ClientStore {
    func find(string id): ?clients.Client {
        ?string saved = clientRow(id);
        return saved == null ? null : clients.Client(json.parse(saved as string) as dict<string, any>);
    }
}
```

`id` comes from the request, so pass it to your database as a parameter. The comparison must be exact: MySQL ignores case unless you tell
it not to.

## Apps without PKCE

PKCE stops an attacker from signing a user in with someone else's code, and every client must use it. Some older apps cannot, and are refused with
"code_challenge is required". Set `"requirePkce": false` for those.

This is only accepted for a client that you registered and that has a secret or a key. The app must then check `state` and `nonce` itself. If it
does send PKCE, it is checked as usual.
