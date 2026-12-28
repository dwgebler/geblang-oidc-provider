# Logout

## When a user signs out of your site

Whatever made them sign out, call `signOut` with their [`SignIn`](04-sign-in.md#who-is-signed-in), then tell the apps in the background:

```gb
import async;

for (notice in site.signOut(user)) {
    async.run(func(): bool { return site.deliver(notice); });
}
```

`deliver` returns false when the app did not confirm, so try again later. A notice is a plain dict, which fits in a job queue.

This also ends the refresh tokens that the session gave out. Two kinds survive: those of devices, and those of clients that were granted
`offline_access`.

The notice names the user's session at your site, which the app knows as `sid` from the ID token. When you
[end access everywhere](#end-access-everywhere), it names only the user, and the app should end all of that user's sessions.

An app is told only if it has a `backchannelLogoutUri`, and for up to 30 days after sign-in. Set `sessionSeconds` if sessions at your site can
last longer.

## When an app asks for it

Serve `GET` and `POST` at `/oauth2/logout`:

```gb
let request = site.logout(params, user);
if (request.confirm) {
    # Ask "Do you want to sign out?", and keep `params` meanwhile.
}
```

Then end your own session, call `signOut` as above, and go to `request.redirect`, or to a page of your own if that is empty.

`confirm` is true when the request does not prove which user it is about. Any site can send users here, so ask.

It throws `errors.OAuthError` for a bad request. Show an error page then, and do not redirect.

## End access everywhere

`site.disconnect(userId)` ends every approval the user has given, on every device. Call it when they reset their password, or when you
disable or delete the account:

```gb
import async;

for (notice in site.disconnect(userId)) {
    async.run(func(): bool { return site.deliver(notice); });
}
```

`site.disconnect(userId, clientId)` does it for one app. Use that for a page where users remove apps, and forget that they agreed.
