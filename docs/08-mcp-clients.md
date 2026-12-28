# MCP clients

MCP clients such as Claude Code and VS Code can sign in without being registered first. Their client ID is an `https` address, and the
provider reads the client's name and redirect addresses from the document there. This is called OAuth Client ID Metadata Documents.

Turn it on by wrapping your clients:

```gb
import geboidc.clients as clients;
import geboidc.metadata as metadata;

let known = metadata.MetadataClients({
    "clients": clients.ClientList([]),
    "scopes": ["openid", "email"],
    "resources": ["https://mcp.example.com"],
});
```

Pass `known` to the provider as `clients`. Your MCP server then checks tokens
[like any API](05-tokens.md#access-tokens-for-your-api).

| Option | Default | Meaning |
|---|---|---|
| `clients` | none | A `ClientStore` with the clients you registered. It is asked first |
| `scopes`, `resources` | `openid`, none | What **any** such client may ask a user for |
| `allows` | every host | `func(string host): bool`, to accept only some |
| `cacheSeconds` | 900 | How long a document is used before it is read again |
| `transport` | `metadata.publicTransport()` | How documents are read |

## Show users who is asking

Anyone can be such a client, and it chose its own name. Users are asked every time. On that page, when `request.client.registered` is false:

- show `clients.hostOf(request.client.id)`, the website the client comes from;
- if `request.client.canBeCopied(request.redirectUri)` is true, warn that the access goes to a program on the user's own computer, and that any
  program there could pretend to be this one;
- **do not load the client's logo.** The provider ignores it.

Errors are shown on your page, and never sent to the client.

## Limits

- **Limit requests to every endpoint that takes a `client_id`.** Each can make the provider read a stranger's address, which can take 5
  seconds.
- Private networks are refused, redirects are not followed, and time and size are limited. A transport of your own must refuse private
  networks too, both here and in the provider's `publicTransport`. If your server uses an HTTP proxy, make the proxy refuse them.
- These clients can use codes and refresh tokens, but not devices, client credentials or shared secrets.
- If a client's website stops answering, a client already known keeps working for a day.
