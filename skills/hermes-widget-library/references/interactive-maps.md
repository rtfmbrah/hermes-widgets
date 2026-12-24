# Interactive map widgets (address search, routing, tiles)

Use this for chat maps that accept arbitrary addresses and switch travel modes. A fixed list of demo places is not enough: start and destination must be searchable anywhere, and the map must refit to the chosen route.

## Runtime services (no API key)

| Need | Service | Notes |
|---|---|---|
| Address autocomplete | `https://photon.komoot.io/api/?q=...&limit=5&lang=en` | CORS `*`. Photon supports search as you type; debounce edits by 275 ms, require at least two characters, abort superseded fetches and cache results. Do not query on prefill. The public demo is for reasonable volumes only. |
| Car / bike / foot routes | `https://routing.openstreetmap.de/routed-car|routed-bike|routed-foot/route/v1/driving/{lon},{lat};{lon},{lat}?overview=full&geometries=geojson` | CORS `*`. Each profile returns a genuinely different route/duration. Do **not** use `router.project-osrm.org` for mode switching: its public demo has only the car profile, so `/foot` and `/bike` return the same car geometry/time. |
| Transit | `https://api.transitous.org/api/v1/plan?fromPlace={lat},{lon}&toPlace={lat},{lon}&numItineraries=3` | CORS `*`. Accepts `lat,lon` places; first itinerary has `duration` and `legs[].legGeometry { points, precision }`. Read `precision` from the payload (observed `7`) before decoding the polyline and joining legs; do not assume precision 5/6. Handle `itineraries: []` as a real "No transit connection found" state. |
| Map tiles | `https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}` plus `World_Light_Gray_Reference` for light, or `World_Dark_Gray_Base` plus `World_Dark_Gray_Reference` for dark | CORS `*`, no key. Show `Tiles © Esri — Esri, HERE, Garmin, © OpenStreetMap contributors`. Switch both base and reference layers on theme changes using the injected surface/foreground tokens, with system theme as fallback. Bundle Leaflet and its stylesheet rather than loading code from a CDN. |

## Sandbox facts

Hermes' inline preview frame uses `sandbox="allow-scripts"` without `allow-same-origin`. Cross-origin `fetch` with CORS `*` and external `<img>` tiles work from that opaque origin. Do not rely on cookies or `localStorage` inside the preview frame. If tiles or APIs fail, show a restrained error state and keep markers/routes usable rather than crashing.

## Interaction and visual rules

- **Address inputs:** searchable Start and Destination comboboxes, prefilled but replaceable. Typing opens suggestions without Enter; results show a primary place name plus secondary address, and ArrowUp/Down/Enter/Escape, click/tap and clear work. Selecting a result recomputes the route; keep loading, no-results and error states.
- **Travel modes:** Drive, Bike, Walk, Transit use library `Tabs`, switchable by pointer or arrow keys. Recompute geometry, distance and duration immediately; use loading/error/retry states and never display invented times. Keep the mode switch accessible (labels + icons, not icon-only).
- **Place details:** hover card follows the cursor (same clamped right/left/below/above pattern as `MoleculeViewer`'s atom card; `pointer-events: none`; hide on leave; tap pins on touch). Show structured details: name, street + house number, postcode + city, district, opening hours, phone, and A/B role for route endpoints. Do not settle for vague area labels like "Neumarkt area". Enrich OSM POIs with tags and reverse geocoding where needed.
- **Marker state:** clicking/hovering a pin shrinks it slightly (`transform: scale(0.88)`, `transform-origin: bottom center`, ~120–150 ms transition) — never move it downward with `translateY`. Leaflet marker wrappers already use transforms for positioning, so apply the scale to an inner pin element.
- **Layout:** full-bleed map card, floating zoom/reset controls, directions panel beneath the map. Route distance and duration are large and prominent; start → destination text sits with them. Map-first layouts intentionally exceed the usual 450 px desktop / 600 px mobile budgets; check against 880 px desktop and 820 px mobile, including the directions panel and attribution; keep 44 px touch targets, no horizontal overflow and no internal scroll container.
- **Fit and controls:** fit bounds to the route/endpoints after routing (not all demo pins), keep zoom in/out/reset buttons keyboard-accessible, and use semantic theme tokens throughout. Avoid portaled shadcn components.
- **Route drawing:** animate the SVG route and casing together from start to destination. Check that the stroke has no dash offset after the animation and that reduced motion shows the complete route immediately.
- **Map engine:** bundle Leaflet via npm into the single-file export (no CDN map scripts/styles); use Esri Gray Canvas base and reference tiles with required attribution, custom HTML pins and our own zoom/reset controls. Handle tile errors without crashing.
- **UI/UX quality:** for polish or "unslop" requests, load `claude-design` and apply its surface-first/anti-slop check: purposeful hierarchy, real states, restrained palette, no gradients, glassmorphism, emoji filler or decorative icon-topper cards.

## Verification

- `check-widget.py` treats any external HTTP resource as a failure by default (offline widgets). For an online map widget, use or add an explicit network allowance restricted to the exact Esri/Photon/routing/transit hosts; static external scripts, stylesheets, fonts and `@import` stay forbidden. Confirm real search selection, mode switching (including transit empty state), wheel zoom, hover-card details and mobile layout with a DOM/CDP interaction probe, not only a static screenshot.
- Keep the exported widget self-contained apart from intentional runtime tile/API requests; inspect the final HTML for external script/style/font URLs.
