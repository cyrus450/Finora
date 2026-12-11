# REST API

The browser requests /api through Vite at http://127.0.0.1:5173. Express listens at http://127.0.0.1:4100 by default. JSON writes include Content-Type application/json, Origin equal to APP_ORIGIN and X-Finora-Request set to 1. The signed finora cookie identifies the session. Owner IDs supplied in payloads are ignored.

Input amounts use rupees, preferably decimal strings such as "1250.50". Returned amounts, limits, targets, totals, remaining balances and daily averages use integer paise. Percentages use ordinary numbers, where 80 means 80%. Undefined ratios are JSON null. Successful creates return 201, other JSON responses return 200 and deletes/logout/password changes return 204.

## Health, identity and settings

| Method | Route | Request and result |
| --- | --- | --- |
| GET | /api/health | Public. Returns database ready (200) or unavailable (503) |
| POST | /api/auth/register | name, email, password. Creates an empty account, sets cookie, returns public profile |
| POST | /api/auth/login | email, password. Sets cookie and returns profile |
| POST | /api/auth/demo | Development shortcut. Opens only the seeded, explicitly marked demo account |
| POST | /api/auth/logout | Clears the session cookie |
| GET | /api/profile | id, name, email, theme and demo for the current session |
| PATCH | /api/profile | name and/or theme (dark or light). Returns updated profile |
| PUT | /api/profile/password | currentPassword and password. Invalidates existing sessions and clears this cookie |

Names allow up to 60 characters. Passwords require at least eight characters and at most 72 UTF-8 bytes. Authentication is limited to 30 requests per IP per minute.

## Transactions

| Method | Route | Result |
| --- | --- | --- |
| POST | /api/transactions | Create a validated transaction |
| GET | /api/transactions | Return items, total, page and limit |
| GET | /api/transactions/export | Stream all filtered rows in the chosen order as UTF-8 CSV |
| GET | /api/transactions/:id | Read one owned transaction |
| PUT | /api/transactions/:id | Replace the editable fields using the same shape as creation |
| DELETE | /api/transactions/:id | Delete an owned transaction |

Example request body for expense entry.

```json
{
  "title": "Weekly groceries",
  "type": "expense",
  "amount": "1250.50",
  "category": "Groceries",
  "method": "UPI",
  "date": "2025-04-01",
  "note": ""
}
```

| Query parameter | Accepted values |
| --- | --- |
| from, to | Inclusive YYYY-MM-DD dates |
| type | income or expense |
| category | A supported category, compatible with type when type is supplied |
| method | UPI, Cash, Card or Bank transfer |
| search | Literal case-insensitive text across title, note and category, up to 100 characters |
| sort | date-desc (default), date-asc, amount-desc or amount-asc. _id breaks ties in the same direction |
| page | Integer from 1 through 1000000, default 1. Pages past the end resolve to the last available page |
| limit | Integer from 1 through 100, default 10 |

The export route is registered before the identifier route. It shares the list's filters and ordering. Its cursor continues beyond the current page. Text cells are quoted, embedded quotation marks are doubled and formula-leading text is prefixed with an apostrophe.

## Budgets and goals

| Method | Route | Request and result |
| --- | --- | --- |
| GET | /api/budgets?month=2025-01 | Budgets with spent, remaining, utilization and status. Defaults to current month |
| POST | /api/budgets | month, scope, limit and category for category scope |
| PUT | /api/budgets/:id | Same editable fields as POST |
| DELETE | /api/budgets/:id | Delete one budget |
| GET | /api/goals | Owned goals, contributions, saved, progress and complete |
| POST | /api/goals | title, target and targetDate |
| PUT | /api/goals/:id | Update title, target and targetDate |
| POST | /api/goals/:id/contributions | amount and key. Returns updated goal. Reuse the same key when retrying an allocation |
| DELETE | /api/goals/:id | Delete a goal and its embedded contributions |

## Analytics

GET /api/analytics accepts month (YYYY-MM, defaults to current) and period (3, 6 or 12 months, default 6). The period ends in the selected month.

| Response fields | Meaning |
| --- | --- |
| month, first, cutoff, period | Selected month, first trend month, balance cutoff date and trend length |
| income, expenses, net, rate | Selected-month income, expenses, their difference and savings rate |
| recordedBalance | All income less all expenses through cutoff |
| trend | Ordered monthly income, expenses, net and rate, including zero-filled months |
| expenseCategories, incomeCategories | Sorted objects with name, value in paise and percent |
| daily, days, dailyAverage | Daily expense totals, calculation day count and rounded average paise per day |
| changes | Previous-month percentage changes for income, expenses and net plus rate difference in percentage points |
| budgets, recent | Monthly budget actuals and up to five recent transactions in the selected month |

## Errors

Error bodies have an error string. Typical statuses are 400 for invalid data, 401 for missing or expired authentication, 403 for origin/header checks, 404 for unavailable owned records, 409 for duplicate email/budget or conflicting contribution key, 429 for authentication throttling and 503 for database unavailability.
