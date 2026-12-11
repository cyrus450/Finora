# Finora verification

Executed on 11 December 2026 on macOS arm64, with Node 24.5.0, npm 11.5.1, Git 2.54.0, native MongoDB 8.0.12 and installed Google Chrome driven by Playwright 1.66.0. Express, Vite and MongoDB ran on loopback. API and browser fixtures used separate randomly named MongoDB databases and removed them after successful runs.

## Commands and observed results

| Command | Observed result |
| --- | --- |
| `npm install` | Installed the client, server and test dependencies and generated the root npm lockfile |
| `npm run setup` | Clean installation from manifests and lockfile succeeded. Rerun preserved the existing .env byte for byte, checked with SHA-256 |
| `npm audit --json` | Initial audit identified three dependency findings associated with the MongoDB driver. Updated Mongoose to 9.13.4 and the binary helper to 12.0.0. The final clean npm install audit reported zero vulnerabilities |
| `npm run db` | Downloaded and started the native arm64 mongod on 127.0.0.1:27170 with persistent storage |
| `npm run seed` | Created the demo. Rerun retained 180 transactions. The demo spans July–December 2026, with four goals and four budget scopes per month |
| `npm run dev` | Served the React app on 5173 and the API on 4100. The API and Vite-proxied health endpoints both returned HTTP 200 and database ready |
| `npm test` | 11 passed, 0 failed, 0 skipped. Includes real MongoDB API integration and palette-contrast checks |
| `npm run test:browser` | Passed registration, persistence, editing, demo login, chart filters, CSV, goal and budget workflows, responsive checks, dialog keyboard checks and touch drill-down |
| `npm run build` | Vite transformed 2,797 modules and produced local font, CSS and JavaScript assets with no build warning |
| `node tests/local-preview.js` | Read the ignored credentials file, signed in to the real demo at 5173 and the production build at 4173, refreshed each dashboard, loaded charts and read 180 ledger rows in each environment |
| `docker compose config --quiet` | Parsed the optional Docker configuration successfully |

The production smoke test starts and stops its own Express process on 4173. It requires the local demo, running development app and a current production build.

## Milestone A

Before implementing the rest of the app, the first Chrome flow registered a new account, saved a ₹1,250.50 expense, reloaded the dashboard and compared the displayed value with the actual MongoDB document containing 125050 paise. The final browser suite repeats the flow, edits the expense to ₹1,500.75 and verifies the resulting negative net savings.

## Deterministic acceptance fixture

December 2024 and January 2025 exercise the year boundary. The expense dates include the first and last day of January. Tests queried the real API and MongoDB aggregations.

| Metric | Initial observed value | After editing Food |
| --- | --- | --- |
| January income | ₹10,000 | Income record unchanged |
| January expenses | ₹2,000 | ₹2,300 |
| January net savings | ₹8,000 | ₹7,700 |
| January savings rate | 80% | — |
| Balance through January | ₹10,000 | — |
| Overall budget used | 40% | 46% |
| Food budget used | 80%, ₹300 remaining | 100%, Limit reached |
| Expense distribution | Food 60%, Transport 40% | Filtered Food ledger and CSV both returned the single ₹1,500 record |
| Laptop allocation | 20% | 20% |

A dash marks a metric without a separate post-edit assertion.

## Additional coverage

- Email normalization and uniqueness, registration, login, logout, cookie flags, expired tokens, password verification, multi-session invalidation and request-origin checks.
- Health returns 503 while disconnected, then 200 when MongoDB connects. Protected calls report database unavailability.
- Validation of decimal precision, positive ranges, impossible dates, future actual transactions, leap day and type-specific categories.
- Two accounts tested across reads, edits, deletes, budgets, allocations, summaries and exports. One account's identifier cannot grant the other access.
- Duplicate budget constraints, all utilization thresholds, simultaneous contribution retries, conflicting retry payloads, edits that preserve allocations and completed goals.
- Date/amount ordering, stable ties, inclusive dates, category/type/method filters, literal search, pagination limits and CSV beyond the current page. CSV coverage includes commas, quotes and formula-leading content.
- Empty months, negative savings, zero-income ratios, prior-month comparison, percentage points, current-month elapsed days and zero-filled trends.
- All eight workspace pages checked at 1440, 1280, 768 and 390 CSS pixels in dark and light mode. The suite checks horizontal overflow, maximum supported monetary input, long titles, focus restoration after Escape, mobile navigation and keyboard/touch activation of Food drill-down. Core text and semantic palette colors reached 4.5:1 against the card surface in both themes.

## Visual evidence

| View | Screenshot |
| --- | --- |
| Public landing | [Desktop](screenshots/landing-desktop.png) · [Phone](screenshots/landing-phone.png) |
| Dashboard | [1440 dark](screenshots/dashboard-1440-dark.png) · [1280 light](screenshots/dashboard-1280-light.png) · [768 dark](screenshots/dashboard-768-dark.png) |
| Phone dashboard | [390 dark](screenshots/dashboard-390-dark.png) · [390 light](screenshots/dashboard-390-light.png) |
| Empty account and maximum amount | [Empty account](screenshots/empty-account.png) · [Large INR amounts on phone](screenshots/large-amount-phone.png) |
| Detailed workflows | [Analytics](screenshots/analytics-desktop.png) · [Exceeded budget](screenshots/budgets-phone-light.png) · [Transaction dialog](screenshots/entry-phone.png) |

During review, large values on phone cards wrapped across digits. The revised layout stacks those cards and gives a large balance a separate rate row. The empty cash-flow panel now gives entry guidance. A browser-test race after sign-out was corrected by waiting for the sign-in screen before navigating. Port 4173 was verified for the built preview.

## Remaining verification limits

The native database, development workflow and built-client workflow were exercised on this Apple Silicon Mac. Docker Desktop's daemon was stopped, so container startup and volume persistence remain unverified. No separately installed Homebrew MongoDB service was available to exercise the existing-service branch. Screen widths and touch were emulated in Chrome. Physical devices, Safari, Firefox and a screen-reader audit were outside the executed checks.
