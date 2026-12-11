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
5. Drafts a single comment listing each commit with a link, and shows it to you.
6. Posts it under your own Jira account only after you approve that ticket.

Only commit subjects, the ticket summary and a short excerpt of its description are
used. Diffs never leave GitHub.

Forbes Social Hub is the pilot repository. To try it on a branch:

```sh
npm run tracker -- --login <github login> --through-now                        # draft only
npm run tracker -- --login <github login> --through-now --approve APPENG-7065 --post
```

Run these from the Engineering Knowledge Hub repository.
