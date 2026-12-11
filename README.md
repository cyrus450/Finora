# Finora

A local-first personal finance tracker for INR. Record income and expenses, set monthly budgets, allocate savings to goals and explore an interactive financial statement. The development demo contains six months of synthetic activity.

## Quick start

Install Git and Node.js 22.12 or later with npm. Clone the repository on your computer.

```sh
git clone https://github.com/cyrus450/Finora.git
cd Finora
```

If you already have the project locally, open a terminal in its existing folder. On first use, install the dependencies, generate the demo and start both web servers.

```sh
npm run setup
npm run db
npm run seed
npm run dev
```

Open **[Finora](http://127.0.0.1:5173)** and click **Explore demo**. For a password-based demonstration, choose **Sign in** and use the credentials printed by this local command.

```sh
cat .local/demo-credentials.json
```

The demo email is `demo@finora.local`. Setup and seeding generate the secret and demo password locally. Both files are Git-ignored. On subsequent launches, `npm run dev` is sufficient. Stop the web servers with Ctrl+C in their terminal. MongoDB continues to hold the data on disk.

New registrations start with an empty ledger. The public landing page shows a labeled illustrative statement. Signing in opens the account's live MongoDB-backed dashboard.

![Finora dashboard](docs/screenshots/dashboard-1440-dark.png)

## Prerequisites and storage

Use Node.js 22.12 or newer, npm and Git. The verified machine runs macOS on arm64 with Node 24.5.0. The initial package and database binary downloads require network access. Fonts and application assets are bundled locally.

- **Project-local native MongoDB on Apple Silicon.** On first setup, Finora probes MongoDB on 127.0.0.1:27017. If it is unavailable, setup selects 127.0.0.1:27170. Seeding or development starts a real arm64 MongoDB 8.0.12 process on that port. The download helper locates the native executable under `.local/bin/`. MongoDB stores its WiredTiger files in `.local/data/` and its log in `.local/mongod.log`. This is the path used for this delivery.
- **Existing native service.** A running accessible MongoDB on port 27017 can be reused, including a Homebrew service on an Apple Silicon Mac. To use a different local installation, set `MONGO_URI` in `.env` to its connection URI with a dedicated database name. Finora leaves that service's configuration and lifecycle to its owner.
- **Optional Docker service.** Start Docker Desktop and run `docker compose up -d mongo`. Set `MONGO_URI=mongodb://127.0.0.1:27018/finora` in `.env`, then seed and start the app. The compose file uses a named volume and a loopback-only port. Use `docker compose stop mongo` to stop it while retaining the data.

The local binary can be stopped from a Mongo shell connected to **the Finora-managed port** with `mongosh mongodb://127.0.0.1:27170/admin --eval 'db.shutdownServer()'` if mongosh is installed. The next `npm run dev` starts that instance again.

## Commands

| Command | Result |
| --- | --- |
| `npm run setup` | Install the lockfile with npm ci, create missing local settings, preserve an existing JWT secret |
| `npm run db` | Connect to the configured database or start the project-managed instance |
| `npm run seed` | Insert missing demo records, budgets and goals using the reserved demo identity |
| `npm run dev` | Start Express and Vite on loopback |
| `npm test` | Run API, money, calendar, isolation and theme-contrast checks |
| `npm run test:browser` | Start isolated test servers, run Chrome flows and regenerate screenshots |
| `npm run build` | Compile the React app into client/dist |
| `npm start` | Serve the API and an existing client/dist from Express |

Run `npm run db` before the tests if the database is stopped. The suites create uniquely named test databases. The browser suite discovers Chrome in /Applications or accepts a `CHROME_PATH` environment variable. On a machine without Chrome, install Playwright's browser with `npx playwright install chromium`.

### Local production-build preview

With MongoDB running, use a second loopback port for the built client.

```sh
npm run build
PORT=4173 APP_ORIGIN=http://127.0.0.1:4173 NODE_ENV=production npm start
```

Open [the built app](http://127.0.0.1:4173) and use **Sign in** with the local demo credentials. The one-click demo endpoint is development-only.

## Troubleshooting

| Symptom | Action |
| --- | --- |
| MongoDB unavailable | Open [API health](http://127.0.0.1:4100/api/health), check MONGO_URI, run `npm run db` and inspect .local/mongod.log for the managed instance |
| Port in use | Check `lsof -nP -iTCP:5173 -sTCP:LISTEN` and the same command for 4100. Reuse a running Finora session or change APP_ORIGIN and PORT in .env and restart |
| Origin error on save | Open the exact APP_ORIGIN from .env. The default hostname is 127.0.0.1 |
| Empty demo or missing demo identity | Run `npm run seed` and select the current reporting month |
| Demo password changed | Use the updated password and update the ignored credentials file before reseeding |
| No network on first setup | Allow the npm registry and MongoDB download, or supply a preinstalled local MongoDB and cached dependencies |
| Expired session | Sign in again. Password changes expire sessions on all devices |

## Project guide

- [Architecture and request flow](docs/ARCHITECTURE.md)
- [Collections and indexes](docs/DATABASE_SCHEMA.md)
- [REST API and examples](docs/API_DOCUMENTATION.md)
- [MCA viva guide and five-minute demonstration](docs/PROJECT_EXPLANATION.md)
- [Executed tests, visual evidence and limitations](docs/TEST_REPORT.md)
- [Resume checklist](docs/PROGRESS.md)
