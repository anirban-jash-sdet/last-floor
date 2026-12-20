# LAST FLOOR

A browser-first roguelite survival climb.

## Play

The production build is published through GitHub Pages:

- https://anirban-jash-sdet.github.io/last-floor/

## Controls

### Desktop
- WASD / Arrow Keys — move
- E / Enter — attack
- Space — dash
- Esc — pause

### Mobile
Use the on-screen movement, attack and dash controls.

## Game loop

Reach the elevator, survive the floor, choose one upgrade, and climb higher. Every fifth floor is a Warden boss floor. Daily Challenge runs use a deterministic seed for the UTC calendar day.

## Production notes

- No external runtime libraries or CDN dependencies.
- Responsive browser UI with mobile controls.
- PWA manifest and service-worker caching.
- Local best-floor and sound preferences.
- GitHub Pages compatible static deployment.
- index.html is the site entry point.

## QA status

The repository has been hardened for release and the source has been statically reviewed. Live browser playthrough testing from this development environment is not available, so final device/browser smoke testing should be performed from the published URL before submitting to third-party game portals.

## License

All rights reserved unless otherwise specified by the repository owner.