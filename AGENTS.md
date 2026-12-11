# Finora project guide

Use root npm commands from this repository. Read README.md and docs/PROGRESS.md before continuing work.

- client/src contains the React views. Entry.jsx and Ledger.jsx serve both transaction types.
- server/app.js mounts the routes. server/input.js validates writes. server/analytics.js and server/planning.js calculate account metrics.
- shared/rules.js defines rupee parsing, display formatting, reporting dates, categories and payment methods.
- Monetary values in MongoDB and API responses are integer paise. Form requests carry decimal rupee strings. Reporting dates use YYYY-MM-DD in Asia/Kolkata.
- Derive ownership from the verified user for queries, mutations, exports and aggregation pipelines.
- Keep .env, .local, demo credentials and database contents out of Git. Seed only the reserved demo account. Tests create their own uniquely named databases.
- Run npm test, npm run test:browser and npm run build for workflow changes. Keep the test report accurate when results change.
