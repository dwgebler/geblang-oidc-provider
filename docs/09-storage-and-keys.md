# Storage and signing keys

`grants.MemoryGrantStore()` and `keys.MemoryKeyStore()` are for development. After a restart, every token stops working.

[sql_store.gb](../examples/sql_store.gb) keeps everything in SQLite, PostgreSQL or MySQL. Copy it into your app:

```gb
import db;
import sql_store;

let conn = db.connect("sqlite", "provider.db");
sql_store.install(conn);
let grantStore = sql_store.SqlGrantStore(conn);
let keyStore = sql_store.SqlKeyStore(conn);
```

Codes and tokens are stored as hashes, so someone who can read the database cannot use them. Expired records are deleted as you go.

## Write your own

`GrantStore` and `KeyStore` are interfaces. `geblang doc src/grants.gb` and `geblang doc src/keys.gb` describe each method. Three things matter
for security:

- **`use` must be one conditional update,** such as `UPDATE ... SET is_used = 1 WHERE token_key = ? AND is_used = 0`, and return true only if a
  row changed. Otherwise two requests at once could both use a code.
- **`use` and `end` must stay done** even if the request fails later. Do not run them in a transaction that may be rolled back.
- **`save` and `add` must return false for a duplicate,** which needs a unique column. For keys, that is how several servers agree on one new key.

Comparisons must be exact. MySQL ignores case unless you tell it not to.

## Signing keys

Keys look after themselves:

```gb
import geboidc.keys as keys;

let ring = keys.KeyRing({
    "store": keyStore,
    "encryptionSecrets": [keySecret],
});
```

| Option | Default | Meaning |
|---|---|---|
| `store` | required | A `KeyStore` |
| `encryptionSecrets` | required | Random strings of at least 32 characters |
| `algorithms` | `RS256` | The first is used unless a client asks for another. Every OpenID client supports RS256 |
| `publishSeconds` | a day | How long a new key is published before it signs anything |
| `rotateSeconds` | 90 days | How long a key signs |
| `retainSeconds` | a day | How long it stays published afterwards. Must exceed the longest token lifetime |
| `refreshSeconds` | 60 | How long each server keeps the keys in memory |

**Keep the encryption secret safe, and separate from the database and its backups.** Without it the keys cannot be read. The provider then
reports an error, and does not make new keys, because that would sign everyone out.

To change it, put the new secret first and keep the old one in the list. New keys use the first. Remove the old one when the last key it encrypted is
gone, about 90 days later.

If a key may have leaked, withdraw it:

```gb
site.keys.revoke(kid);
```

A new one replaces it at once. Other servers stop using the old key within `refreshSeconds`, and clients stop trusting it when their cached
copy expires, an hour later at most.
