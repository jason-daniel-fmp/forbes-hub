# Branch naming

Every branch that carries ticketed work is named after its Jira ticket, and only after it:

| Branch                              | Maps to       |
| ----------------------------------- | ------------- |
| `APPENG-7065`                       | APPENG-7065   |
| `APPENG-7065-daily-jira-comments`   | APPENG-7065   |

The key comes first, in capitals, then an optional lowercase slug joined with hyphens.

These are not matched, so tooling never has to guess which ticket a branch belongs to:

| Branch                                      | Why it is skipped                    |
| ------------------------------------------- | ------------------------------------ |
| `feature/introducing-journeys-in-scroll`    | No ticket key                        |
| `feature/APPENG-7065-daily-updates`         | Prefix before the key                |
| `appeng-7065-daily-updates`                 | Key not in capitals                  |
| `APPENG-7065_daily_updates`                 | Underscores instead of hyphens       |
| `APPENG-7065-Daily-Updates`                 | Slug not in lowercase                |
| `APPENG-7065-APPENG-7066`                   | Two keys in one name                 |

Only projects the Knowledge Hub knows (APPENG, WM, UE) count. A skipped branch still
merges normally; its commits just never reach a Jira comment.
