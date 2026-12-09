# Branch naming

Every branch that carries ticketed work is named after its Jira ticket, and only after it:

| Branch                              | Maps to       |
| ----------------------------------- | ------------- |
| `APPENG-7065`                       | APPENG-7065   |
| `APPENG-7065-daily-jira-comments`   | APPENG-7065   |

The key comes first, in capitals, then an optional lowercase slug joined with hyphens.
Prefixes (`feature/`), lowercase keys, underscores or two keys in one name are not
matched, so tooling never has to guess which ticket a branch belongs to.
