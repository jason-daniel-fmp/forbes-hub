# Forbes Hub, phase one

## Demo cycle

1. Enter an email and the locally displayed preview code. The demo simulates the email challenge. A production service must deliver and verify a short-lived code, issue a session and authorize profile access on the server.
2. Use reader@example.com for a returning reader with Moving and card-review history. Use explorer@example.com for a reader with Travel preferences. Use quiet@example.com for passive reading history. A fresh email goes straight to the generic catalog.
3. Select a genre and switch between Cinema, Journal and Studio. Genre and selected story belong to the screen, independently of the layout.
4. Tap the first item to open Forbes directly, navigate and choose Save and return. Reopen the item to resume the saved Forbes URL. Mark complete from the detail screen. Sign out and revisit the same account to check persistence.

## Data and responsibilities

The local mock API owns the catalog, per-account preferences, visits, and category ordering. A story has a stable ID and canonical URL. A visit stores its status, timestamp and last visited Forbes URL. The local backend stores profiles by normalized email. The prototype resumes at page granularity. Form fields, lead submissions and scroll position on external sites are outside the demo.

Within each genre, unfinished journeys lead, followed by expressed interest, unexplored items and completed journeys. Most recent activity breaks ties. Genres use their leading item and then declared interests. Unknown readers receive the default catalog. A future API can apply voluntarily supplied demographic preferences when selecting eligible genres before ranking. Never infer sensitive traits from activity.

Cinema uses horizontal shelves. Journal uses a serif editorial lead and ruled story lists. Studio uses a compact activity dashboard. All three consume the same ordered genre response and open the same destinations.

## Service integration sequence

1. Replace local preview codes with email delivery, server verification, expiring sessions and sign-out.
2. Serve the mock response shape from an authenticated hub endpoint. Resolve the account from the session. Return ordered genres, stable story IDs, canonical links, resume links and statuses.
3. Save progress through an authenticated journey event endpoint. Include an event ID and occurrence time so retries are idempotent and older devices cannot overwrite newer progress.
4. Validate the full cycle on iOS and Android with returning, preference-only and unknown accounts. Test slow networks, external redirects, inaccessible pages, layout switching and account isolation.
5. Measure successful resume opens and voluntary next-step actions separately. A page open alone does not establish a lead conversion.

Netflix documents separate ranking of rows and items and the use of initial preferences before behavioral signals accumulate. This informs the prototype’s per-genre ordering. [Netflix recommendation system](https://help.netflix.com/en/node/100639/)
