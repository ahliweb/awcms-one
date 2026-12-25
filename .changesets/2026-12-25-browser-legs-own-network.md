---
bump: patch
type: fix
impact: internal
---

# The browser checks run in a network of their own

A browser drops the requests that wait for a connection when an address appears on the host or goes away, and every container that starts or stops on the CI server does that. A storefront test could then fail although the application was right (issue #756).

- **The `local-ci/e2e-*` legs** run Playwright, the stub and the storefront in a network that holds nothing of the host. It needs Linux with `unshare` and `ip`, and a kernel that lets a user make a network. Elsewhere the tests run in the network of the host as before, and the result line of the leg says so and names the reason.
- **Derived repositories** need to do nothing. A browser test that calls the internet fails in such a network, so it has to use the stub.
