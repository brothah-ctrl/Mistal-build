# Site-to-store test report

## Implementation checks

- `npm ci` — passed; dependencies were installed from the existing lockfile.
- `npm run typecheck` — passed.
- `npm run build` — passed; Next.js generated `/site-to-store` as a static route.
- `npm run lint` — blocked by the repository's existing script: Next 16 rejects `next lint` with `Invalid project directory provided ... /lint`. No lint configuration or dependency changes were made for this page.

## Browser checks

A temporary Playwright Chromium installation outside the repository was used against the production build on `127.0.0.1:3000`. The app was started on loopback only.

| Viewport | Result |
| --- | --- |
| Desktop 1440 × 1000 | One H1, nine expected H2 chapters, 26 H3 topics, no horizontal overflow |
| Tablet 820 × 1180 | One H1, nine expected H2 chapters, 26 H3 topics, no horizontal overflow |
| Mobile 360 × 800 | One H1, nine expected H2 chapters, 26 H3 topics, no horizontal overflow |

For every viewport:

- The fixed scene retained the same viewport bounds before and after scrolling and computed as `position: fixed`.
- All in-page hash links resolved to an existing element.
- WhatsApp calls to action used `https://wa.me/27646104459` with an encoded prefilled message.
- No empty links, console errors, or page errors were found.
- Desktop and mobile screenshot previews were inspected for the cinematic scene, monitor composition, offer panel, and stacked mobile cards.

The mobile navigation check confirmed that the menu button exposes `aria-expanded="true"`, the menu becomes visible, and selecting `#offer` closes the menu and updates the hash. Reduced-motion emulation reported `scroll-behavior: auto` and `0s` transitions.

## Release notes

- The storefront mockup is labelled `STORE CONCEPT`; sample products are illustrative rather than a live catalogue.
- The R1,999 offer is labelled as a reference offer. Hosting, domain, email, renewal, and checkout terms must be confirmed before publication as a commercial package.
- No production deployment was performed as part of this test report.
