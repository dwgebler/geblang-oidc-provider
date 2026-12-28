# geblang-oidc-provider

Turns a [Geblang](https://github.com/dwgebler/geblang) site into an OAuth2 and OpenID Connect provider, so that other apps can sign in
with it, the way sites offer "Sign in with Google". It works with any web framework, or none.

- For a [Gebweb](https://github.com/dwgebler/gebweb) app, use [gebweb-oidc-provider](https://github.com/dwgebler/gebweb-oidc-provider),
  which adds the routes, pages and tables.
- To sign your own users in *with* a provider, use [geblang-auth](https://github.com/dwgebler/geblang-auth).

## Install

Needs Geblang 1.55.2 or later. Install both packages in your app:

```sh
geblang install https://github.com/dwgebler/geblang-auth@v1.0.0
geblang install https://github.com/dwgebler/geblang-oidc-provider@v1.0.0
```

## Try it

A complete provider, and an app that signs in with it:

```sh
git clone https://github.com/dwgebler/geblang-oidc-provider && cd geblang-oidc-provider
geblang install https://github.com/dwgebler/geblang-auth@v1.0.0
export GEBLANG_PATH=.:examples
geblang examples/provider.gb
```

In a second terminal, in the same folder:

```sh
export GEBLANG_PATH=.:examples
geblang examples/client.gb
```

Open <http://localhost:8081> and sign in as `ada` with the password `correct horse`.

## What it does

- Sign-in with OpenID Connect, with PKCE, refresh tokens and requests sent ahead (PAR)
- Tokens for services, and sign-in on televisions and command line tools
- Access tokens for your APIs, as signed JWTs or as opaque tokens that the API asks about
- Logout in both directions: apps can sign users out, and are told when users sign out
- MCP clients such as Claude Code and VS Code, without registering them
- Signing keys that are created, replaced and stored encrypted, without any work

## Guides

| Guide | Module |
|---|---|
| [Getting started](docs/01-getting-started.md) | |
| [Provider settings and endpoints](docs/02-provider.md) | `geboidc.provider` |
| [Register the apps](docs/03-clients.md) | `geboidc.clients` |
| [Sign users in](docs/04-sign-in.md) | `geboidc.provider`, `geboidc.requests` |
| [Tokens and APIs](docs/05-tokens.md) | `geboidc.provider` |
| [Sign-in on devices](docs/06-devices.md) | `geboidc.provider` |
| [Logout](docs/07-logout.md) | `geboidc.provider` |
| [MCP clients](docs/08-mcp-clients.md) | `geboidc.metadata` |
| [Storage and signing keys](docs/09-storage-and-keys.md) | `geboidc.grants`, `geboidc.keys` |
| [Errors](docs/10-errors.md) | `geboidc.errors` |
| [Security checklist](docs/11-security.md) | |

`geblang doc src` prints every class and function. `geboidc.clientauth`, and anything whose name starts with `_`, is internal.

## What has been tested

The tests run on both Geblang backends. The OpenID Foundation's conformance suite finds no failures in its Basic, Config,
RP-Initiated Logout and Back-Channel Logout tests. The package is not officially certified. Keycloak has signed users in through it, and so has Claude Code
as an MCP client. The examples run in Chromium, and their database store also on PostgreSQL and MySQL.

Please [open an issue](https://github.com/dwgebler/geblang-oidc-provider/issues) if a client does not work with it.

## Development

`make` checks the code and runs the tests. It expects `geblang-auth` beside this folder; set `GEBAUTH` if it is elsewhere.
`make e2e` drives the examples in Chromium, and needs Node and Playwright. The [changelog](CHANGELOG.md) lists what changed.
