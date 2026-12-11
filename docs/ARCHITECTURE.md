# Architecture

Finora has one React application, one Express API and one persistent MongoDB database. Development uses Vite's same-origin API proxy. Express serves the built SPA for a local production preview. The application binds to loopback.

```mermaid
flowchart LR
  U[Browser] --> V[React Router and views]
  V --> A[Axios]
  A --> P[Vite /api proxy]
  P --> E[Express]
  E --> S[Origin and session checks]
  S --> R[Resource routes]
  R --> M[Mongoose]
  M --> D[(MongoDB)]
  D --> M
  M --> R
  R --> J[JSON result]
  J --> V
  V --> C[Recharts]
```

## Follow a feature

| Layer | Implementation | Responsibility |
| --- | --- | --- |
| Public entry | client/src/Public.jsx | Registration, login, illustrative landing and local demo access |
| Shell | client/src/main.jsx | Session bootstrap, router, month, theme, dialogs, refresh counter |
| Forms | client/src/Entry.jsx and Planning.jsx | Render labeled fields, send mutations, report validation errors |
| Ledger | client/src/Ledger.jsx | Keep filters in the URL, request a server page and reuse filters for CSV |
| Reporting | client/src/Overview.jsx and charts.jsx | Display server metrics and navigate from a category to its underlying ledger |
| API boundary | server/app.js and auth.js | Enforce origin/header checks, cookie authentication and consistent errors |
| Data access | server/ledger.js and planning.js | Scope CRUD to one owner, enforce idempotent contributions, stream CSV |
| Analytics | server/analytics.js | Aggregate month/type, categories, daily spending and cumulative balance |
| Storage | server/models.js | Four collections, access indexes, uniqueness and Mongoose schema definitions |

## State and refresh

The workspace holds the selected month. Successful mutations increment a refresh counter. Mounted data views re-fetch their resource and ignore responses from superseded requests. Navigation reloads the destination view with the current month. The category drill-down constructs a Transactions URL with type, category and inclusive dates. A reload preserves these filters.

The profile stores theme preference. A browser-local copy applies it to public pages after logout. The collapsible sidebar preference stays local to the browser. Native modal dialogs constrain keyboard focus and restore it to the trigger on dismissal. CSS honors reduced motion and the charts have text equivalents.

## Identity and writes

The server trims and normalizes email, hashes passwords with bcrypt and issues an eight-hour HS256 JWT in an HttpOnly SameSite=Strict cookie. The configured HTTPS origin enables the Secure cookie flag. Each protected request verifies the token and checks the user's current sessionVersion. Password changes require the current password and atomically increment that version. Logout clears the cookie.

State-changing requests must carry the configured Origin and X-Finora-Request header. Authentication endpoints share a per-IP, in-process rate limiter. The API chooses the owner from the verified session and only accepts designated resource fields from the client.

## Reporting conventions

Rupee strings are split into whole and fractional digits before conversion to integer paise. Valid ISO calendar strings sort chronologically. MongoDB matches a month with an included first day and an excluded first day of the next month. The server computes today in Asia/Kolkata. UTC construction is used only for calendar arithmetic and display of those date-only strings.

A zero opening balance makes the through-month balance reproducible. Net savings may be negative. For percentage change, divide the difference by the absolute previous value so improvement from a loss reads as positive. A previous value of zero yields null, rendered as N/A. Savings-rate comparisons use percentage points. Current-month daily averages divide by elapsed calendar days and completed-month averages use the full month.

The seed uses stable document identifiers and insert-only upserts. Reruns preserve matching documents. The reserved email and demo marker are checked before population. Presentation data stays separate from fresh accounts and disposable test databases.
