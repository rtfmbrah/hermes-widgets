# Interactive map widgets (address search, routing, tiles)

Use this for chat maps that let readers find an address or place, inspect it, and plan a route. The initial map has no pins, saved places or directions.

## Runtime services (no API key)

| Need | Service | Notes |
|---|---|---|
| Address autocomplete | `https://photon.komoot.io/api/?q=...&limit=5&lang=en` | CORS `*`. Photon supports search as you type; debounce edits by 275 ms, require at least two characters, abort superseded fetches and cache results. Do not query on prefill. The public demo is for reasonable volumes only. |
| Car / bike / foot routes | `https://routing.openstreetmap.de/routed-car|routed-bike|routed-foot/route/v1/driving/{lon},{lat};{lon},{lat}?overview=full&geometries=geojson` | CORS `*`. Each profile returns a genuinely different route/duration. Do **not** use `router.project-osrm.org` for mode switching: its public demo has only the car profile, so `/foot` and `/bike` return the same car geometry/time. |
| Transit | `https://api.transitous.org/api/v1/plan?fromPlace={lat},{lon}&toPlace={lat},{lon}&numItineraries=3` | CORS `*`. Accepts `lat,lon` places; first itinerary has `duration` and `legs[].legGeometry { points, precision }`. Read `precision` from the payload (observed `7`) before decoding the polyline and joining legs; do not assume precision 5/6. Handle `itineraries: []` as a real "No transit connection found" state. |
| Map tiles | `https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}` or `World_Dark_Gray_Base` | CORS `*`, no key. Show `Tiles © Esri — Esri, HERE, Garmin, © OpenStreetMap contributors`. Switch the base layer on theme changes using the injected surface/foreground tokens, with system theme as fallback. Do not load a reference or label layer. The base is a raster: its remaining detail comes from Esri. Above native zoom 16, Leaflet scales the last populated tiles instead of requesting blank higher levels. Bundle Leaflet and its stylesheet rather than loading code from a CDN. |

## Sandbox facts

Hermes' inline preview frame uses `sandbox="allow-scripts"` without `allow-same-origin`. Cross-origin `fetch` with CORS `*` and external `<img>` tiles work from that opaque origin. Do not rely on cookies or `localStorage` inside the preview frame. If tiles or APIs fail, show a restrained error state and keep markers/routes usable rather than crashing.

## Interaction and visual rules

- **Explore:** use a bottom search field and a local suggestion popover above it. Search, Start and Destination share the same combobox. Support ArrowUp/Down, Enter, Escape, click/tap and clear, with loading, empty and error states.
- **Place focus:** show a 36 px pin with a 52 px hit target. Zoom to the point above the bottom sheet; fit the bounds when framing several points. Keep the search field editable. Show structured address details and any available hours or phone. The Route button prefills the destination; X clears focus and the pin.
- **Route planner:** show editable Start and Destination fields and library Tabs for Drive, Bike, Walk and Transit. Slide a single active underline using `transform`. Request and draw a route only with two distinct selected places. Clear the route immediately when either field is edited; handle loading, missing routes and retry on error. X returns to the original focused place.
- **Endpoint inspection:** A/B pins are 40 px with 52 px hit targets. Click or tap one to show its details over the planner without removing its route; the planner hides while details are open and closing details restores it. Do not pin a tooltip to a map corner.
- **Layout and motion:** keep normal widget padding and overlay the controls on a clipped, rounded map frame. Keep attribution visible and controls keyboard-accessible. Animate sheet entry with translateY and opacity, and draw the SVG route and casing from start to destination. Respect reduced motion. For the tall demo use `--desktop-max-height 890 --mobile-max-height 840`. Avoid portaled components, horizontal overflow and internal scrollbars.
- **UI/UX quality:** for polish requests, load `claude-design`. Use an Explore composition, shared UI components and semantic tokens; skip decorative chrome.

## Verification

- `check-widget.py` treats any external HTTP resource as a failure by default (offline widgets). For an online map widget, use or add an explicit network allowance restricted to the exact Esri/Photon/routing/transit hosts; static external scripts, stylesheets, fonts and `@import` stay forbidden. Confirm real search selection, mode switching (including transit empty state), wheel zoom, endpoint details, close/back transitions and mobile layout with a DOM/CDP interaction probe, not only a static screenshot.
- Keep the exported widget self-contained apart from intentional runtime tile/API requests; inspect the final HTML for external script/style/font URLs.
