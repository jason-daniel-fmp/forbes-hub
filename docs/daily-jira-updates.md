# Daily Jira updates

Engineers who opt in get one comment per ticket per day, posted at their chosen cutoff
time by the Engineering Knowledge Hub's Jira tracker. It:

1. Collects the commits you pushed since the previous cutoff, across every repository.
2. Groups them by branch and reads the ticket key from the branch name
   (see [branch-naming.md](branch-naming.md)). Branches that do not follow the
   convention are skipped.
3. Checks that the ticket exists, is assigned to you, and has no update for today yet.
4. Asks a classifier whether the commit subjects fit the ticket, and holds the
   comment back if they do not.
5. Posts a single comment listing each commit with a link, under your own Jira account.

Only commit subjects and the ticket summary are used. Diffs never leave GitHub.
