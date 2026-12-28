# Sign-in on devices

Televisions and command line tools show a short code, which the user types on their phone or computer.

The client needs `clients.DEVICE_GRANT` in its `grants`. Then:

1. Serve `site.startDevice(authorization, form)` at `/oauth2/device_authorization`. The device gets its code there.
2. Serve a page at `/device` that asks for the code. The address may already have it as `user_code`.
3. Have the user sign in.
4. Look the code up, and show what they are about to allow:

```gb
let request = site.device(code);
if (request == null) {
    # Wrong, expired or already used. Ask for the code again.
} else {
    # Show request.client.name, request.scopes, request.resource and the code.
}
```

5. Pass on their answer. Both return false if the code has expired meanwhile:

```gb
bool done = allowed ? site.approveDevice(code, user) : site.denyDevice(code);
```

`user` is the same [`SignIn`](04-sign-in.md#who-is-signed-in) as for other sign-ins. The [example](../examples/provider.gb) has the whole page
in `device`.

## Protect your users

- **Always ask, even if they agreed before.** Tell them to continue only if the code is on a device in front of them. A common trick is to
  send someone a code and hope they approve it.
- **Limit attempts** for each user and address. Codes last 10 minutes.
- Protect the form against CSRF, and forbid showing the page in a frame.

## Try it

With the example running:

```sh
curl -u shop:example-only-secret-0123456789abcdef -d "scope=openid email" http://localhost:8080/oauth2/device_authorization
```

Open the `verification_uri_complete` address from the answer. The device meanwhile asks for its tokens:

```sh
curl -u shop:example-only-secret-0123456789abcdef -d grant_type=urn:ietf:params:oauth:grant-type:device_code \
  -d device_code=PASTE_DEVICE_CODE http://localhost:8080/oauth2/token
```

It gets `authorization_pending` until the user has answered.
