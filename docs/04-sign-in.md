# Sign users in

An app sends the user to `/oauth2/authorize`. You sign them in, ask whether the app may have what it wants, and send them back with a code.

```gb
import geboidc.errors as errors;
import geboidc.provider as provider;
import geboidc.requests as requests;

try {
    let request = site.authorize(provider.parseForm(query));
    let step = site.next(request, user, agreed);
    # Do what step.kind says.
} catch (errors.OAuthError e) {
    # Redirect to e.redirect. If it is empty, show an error page instead.
}
```

`query` is the query string, or the body of a `POST`.

| `step.kind` | What to do |
|---|---|
| `redirect` | Send the browser to `step.address` |
| `login` | Keep `request.toDict()` in the user's session and show your login page. Afterwards, call `site.next` again with `site.restore(saved)` |
| `consent` | Keep `request.toDict()` and ask the user. Then redirect to `site.approve(request, user)` or `site.deny(request)` |

`site.next`, `site.approve` and `site.restore` can throw `errors.OAuthError` too.

The [example](../examples/provider.gb) does all of this in `proceed`, `login` and `consent`.

## Who is signed in

`user` is null, or:

```gb
let user = requests.SignIn(userId, signedInAt, ["pwd"], sessionName);
```

| Argument | Meaning |
|---|---|
| `userId` | A permanent ID. Every app sees it, so do not use an email address |
| `signedInAt` | When they last proved who they are, in Unix seconds |
| `["pwd"]` | How: `pwd` for a password, `otp` for a one-time code, `hwk` for a security key |
| `sessionName` | A random name for this browser's session at your site. It must stay the same until the user signs out |

Without `sessionName`, signing out cannot reach the apps.

**When the step is `login`, always ask the user to sign in,** even if they are signed in already. The app asked for that. Use the new time in
`signedInAt`, or the step will be `login` again.

## Asking the user

Show `request.client.name`, `request.scopes` in words, `request.resource` if there is one, and who is signed in.

`agreed` is whether this user already agreed to give this client `request.scopes` and `request.resource`. You store that. Desktop and
mobile apps that return to `localhost` or to their own scheme ask every time anyway, because another program on the device could pretend
to be them.

- **Protect the form against CSRF,** and forbid showing the page in a frame. Otherwise another site can press "Allow" for the user.
- For clients you did not register, there is [more to show](08-mcp-clients.md).

## What the app gets

The app exchanges the code at `/oauth2/token`. A code works once, for a minute. Using one twice ends the approval it came from.

The ID token says who the user is, and has what your `claims` function returned. The app can also ask for that at `/oauth2/userinfo`.

## Requests sent ahead

Apps may send their request directly to `/oauth2/par` first, so that the user's browser cannot change it. `site.authorize` accepts the
reference that they get back, for 90 seconds. You have nothing else to do.
