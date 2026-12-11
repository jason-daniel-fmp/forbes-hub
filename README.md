# Forbes Hub

An Expo mobile prototype for returning to Forbes journeys across Home, Credit Cards and Travel. Run `pnpm install --frozen-lockfile` followed by `pnpm --filter @forbes/mobile start`. The mobile app is under `apps/mobile`.

[Phase one architecture and acceptance criteria](docs/phase-one.md)

Start the JSON mock service with `pnpm --filter @forbes/backend start` before opening the Hub. The service listens on loopback port 8175. The optional `EXPO_PUBLIC_HUB_API_URL` selects a different reachable endpoint for a device build. The local demo trusts the supplied email and is intended for synthetic data.

[Seed database](apps/backend/data/hub.seed.json) contains a versioned catalog and a users object keyed by trimmed, lowercase email. Each account holds interests and an activity map keyed by article ID. Reading state and explicit interactions are independent. An empty interaction list can accompany a read article. The service creates an empty profile for an unknown email and persists updates in the ignored sibling file hub.local.json. Use one server process per data file.

POST JSON to `/hub` with an email to load the profile. Include an optional event with article ID (`id`), `kind` (in_progress, read, completed or interest), and optional Forbes URL (`url`) to update one article. A read event represents an observed read supplied by an upstream source. Opening a tile records in_progress. The demo has no live Forbes telemetry integration.
