# TableList

TableList is a dependency-free Node.js prototype for organizing small professional dinners and coffee meetings. It includes member profiles, matching, invitations, RSVPs, deposits, chat, feedback, reports, and blocks.

## Run

```powershell
node server.js
```

Open `http://localhost:4173`. Node.js 20 or newer is recommended.

The app creates `data/db.json` on first run. That file is ignored by Git and should stay local.

## Demo accounts

The seeded accounts use reserved `.local` addresses, including `ava@northstar.local` and `marcus@capital.local`.

## Checks

```powershell
npm run check
npm run smoke
```

Start the server before running the smoke test. Manual test cases are listed in [TESTING.md](TESTING.md).

## Implementation

- Node.js HTTP server with no runtime packages.
- Vanilla HTML, CSS, and JavaScript frontend.
- JSON persistence for local development.
- Mock payment and messaging boundaries; no real charges or messages are sent.

The login flow is for demonstration only and uses a returned user ID as the session value. Replace it with signed sessions before deploying the app or accepting real user data.

## Author

Nolan Woo
