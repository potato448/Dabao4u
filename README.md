# Dabao4U PWA — MVP

A mobile-first student errands / peer-to-peer delivery PWA prototype built with static HTML, CSS and vanilla JavaScript.

## Run locally
1. Extract the ZIP.
2. Open the folder in VS Code.
3. Start a local web server (recommended: VS Code Live Server).
4. Open the local URL in your browser.

You can also run `python -m http.server 8000` from this folder and visit `http://localhost:8000`.

## Install on your phone
### Android (Chrome)
1. Open the app's `http://dabao4u.up.railway.app/` link in **Google Chrome**.
2. Tap the **three-dot menu (`⋮`)** in the top-right corner.
3. Tap **Install app** (or **Add to Home screen**) and confirm.

### iPhone / iPad (Safari)
1. Open the app's `http://dabao4u.up.railway.app/` link in **Safari** (third-party iOS browsers may not show the install option).
2. Tap the **Share** button (square with an upward arrow) at the bottom of the screen.
3. Scroll down and tap **Add to Home Screen**, then tap **Add**.

> PWA installation and service workers require HTTPS or localhost. Opening `index.html` directly using `file://` will show the app, but service-worker installation will not work.

## Demo features
- Buyer / Runner mode switching
- Create shopping requests and broadcast trips
- Request a runner from an available trip
- Runner accepts requests
- Receipt image upload and preview
- Order progression: Requested → Accepted → Purchased → On the Way → Delivered
- Delivery confirmation
- Profile editing and in-app notifications
- Local persistence using browser `localStorage`
- PWA manifest, app icon and offline static-asset cache

## Important prototype limitations
This is a **single-browser demo**, not a production multi-user service. Data is saved in the current browser's `localStorage`; a different student/device will not see the same orders. Demo runner/trip records are sample data. Receipt images are stored locally in the browser and may use substantial storage.

The following production integrations are not connected:
- Google Maps Platform (Maps JavaScript, Places Autocomplete, Geocoding and secure location matching)
- ILMU AI order parsing / receipt extraction
- Student email or matriculation verification
- Backend database, live multi-user updates and push notification service
- Payment gateway, escrow or automated payout

Do not put private API keys in frontend JavaScript. For production, use a backend (or managed backend such as Firebase/Supabase), enforce access rules server-side, and restrict Google API keys by domain and API.

## Suggested production architecture
- Frontend: this PWA (HTML/CSS/JS)
- Authentication: verified university email / student ID flow
- Database: users, trips, orders, order_items, receipts, negotiations, notifications
- Realtime: database subscriptions / WebSocket
- Storage: private receipt bucket with signed access
- Server functions: fee agreement, order state validation, receipt processing, payment webhooks
- Maps: browser-restricted Maps key for maps UI; server-side key for protected APIs where appropriate
