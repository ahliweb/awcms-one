---
bump: patch
type: fix
impact: public
---

# A customer session no longer keeps a client address that can be recovered

When a customer signs in, the session keeps a fingerprint of the client address. It was a plain hash. There are about four billion IPv4 addresses, so whoever could read the table or a backup could find the address behind it by trying them all.

- The fingerprint is now keyed with `AUTH_IP_HASH_SECRET`, as it is for staff sessions. Without that secret nothing is stored.
- A plain hash from an earlier release is removed when the session is used again. A session that is not used expires within 30 days.
