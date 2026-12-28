# Getting started

A provider needs a login page, a page that asks users whether to let an app in, a database, and routes for the endpoints. This guide starts
from the example, which has all of them in two files:

| File | What it is |
|---|---|
| [provider.gb](../examples/provider.gb) | The site: settings, pages and routes |
| [sql_store.gb](../examples/sql_store.gb) | Codes, tokens and signing keys in SQLite, PostgreSQL or MySQL |

With Gebweb you need neither: [gebweb-oidc-provider](https://github.com/dwgebler/gebweb-oidc-provider) has them built in.

## 1. Create the project

```sh
mkdir myid && cd myid
mkdir src
printf 'name: myid\nversion: 0.0.1\nsource: src\n' > geblang.yaml
geblang install https://github.com/dwgebler/geblang-auth@v1.0.0
geblang install https://github.com/dwgebler/geblang-oidc-provider@v1.0.0
```

Copy `provider.gb` and `sql_store.gb` into `src`, then start the site:

```sh
geblang src/provider.gb
```

<http://localhost:8080> asks you to sign in. The user is `ada`, with the password `correct horse`.

## 2. See what apps see

```sh
curl http://localhost:8080/.well-known/openid-configuration
```

This tells an app where everything is. You only ever give an app three things: your address, its client ID and its secret.

## 3. Sign in from an app

Save [client.gb](../examples/client.gb) as `src/client.gb`, and run it in a second terminal:

```sh
geblang src/client.gb
```

Open <http://localhost:8081> and choose "Sign in with Example ID". Sign in and choose "Allow", and the app greets you. Sign out on either
site, and you are signed out of both.

`client.gb` uses [geblang-auth](https://github.com/dwgebler/geblang-auth), but any OpenID Connect library works.

## 4. Make it yours

In `provider.gb`, replace:

1. **`SITE`** with your real `https` address. It cannot change later, because every app and token names it.
2. **`users`** with your own users. The name in `SignIn` and in `claims` must be a permanent ID, never an email address.
3. **The login form** with the one you have, if you have one.
4. **`sessions` and `agreed`** with tables, so that they survive a restart.
5. **The secrets** with random ones from the environment. `clients.newSecret()` makes one.
6. **The clients** with your own: see [Register the apps](03-clients.md).

Then go through the [security checklist](11-security.md).
