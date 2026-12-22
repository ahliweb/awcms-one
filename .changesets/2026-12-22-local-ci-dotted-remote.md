---
bump: patch
type: fix
impact: internal
---

# Local CI accepts GitHub repository names that contain dots

Closes issue #650. `parseGitHubRemoteUrl` rejected a repository name with a dot, such as one named after a domain, so `ci:pr` stopped with "is not a github.com remote" unless `LOCAL_CI_GITHUB_OWNER` and `LOCAL_CI_GITHUB_REPO` were set. Only a trailing `.git` is now stripped.
