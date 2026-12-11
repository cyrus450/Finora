# Presenting Finora

## Problem and objectives

A bank statement lists transactions. A student or household also needs to know how much remains from this month's income, which categories explain the spending and how close a planned purchase is. Finora connects these questions to an editable local ledger. Clicking a spending category leads directly to the records behind the chart.

The objectives are to capture activity accurately in INR, isolate accounts on a shared computer, compare periods, give early feedback on budgets and track allocations toward goals. Every account metric comes from that account's stored records. The public landing page uses illustrative data.

## Design choices to explain

1. React Router supplies public and protected screens. Separate income and expense routes reuse the same ledger and entry form.
2. Express owns validation and calculations. This keeps exports, charts and editable forms consistent.
3. MongoDB stores transactions, limits and goals as separate resources. Mongoose schemas and indexes describe their constraints. Goals embed contributions so a single conditional update can prevent a duplicate allocation.
4. Date-only ISO strings retain the day the user entered. A reporting month ends at the next month's first day, exclusively. This handles December to January with the same query as every other month.
5. Integer paise preserve exact input amounts. The interface applies en-IN grouping at display time. A goal contribution represents an allocation of existing savings and changes only that goal.
6. The App uses a locally generated JWT secret, HttpOnly cookies and a checked session version. The API reads the owner from authentication on every request.

## Trace one transaction from the browser to storage

The browser suite actually registers a fresh user, enters **Weekly groceries** with ₹1,250.50, the default expense category Food, UPI and the current reporting day, then reloads the page. The title is free text. The selected category controls reporting.

```mermaid
sequenceDiagram
  actor Student
  participant Form as Entry.jsx
  participant API as Express ledger
  participant DB as MongoDB
  participant View as Dashboard
  Student->>Form: Save ₹1,250.50 expense
  Form->>API: POST /api/transactions with rupee string
  API->>API: Check origin, cookie, session and fields
  API->>DB: Insert owner, type expense, amount 125050
  DB-->>API: Saved document
  API-->>Form: 201 JSON
  Form->>View: Close dialog and refresh revision
  View->>API: GET /api/analytics for selected month
  API->>DB: Match owner and dates, group and sum
  DB-->>API: Expense sum 125050
  API-->>View: Monthly totals in paise
  View-->>Student: Monthly expenses ₹1,250.50
```

Read client/src/Entry.jsx, server/input.js, server/ledger.js and server/analytics.js in that order. The test checks the MongoDB amount, edits the entry to ₹1,500.75 and checks negative net savings on the dashboard. Refreshing the browser reconstructs the view from the database and the cookie.

## Explain one actual aggregation

The category pipeline in server/analytics.js expands its totalBy helper into the following three stages.

```js
[
  { $match: { owner, date: { $gte: start, $lt: end } } },
  { $group: { _id: { type: '$type', category: '$category' }, value: { $sum: '$amount' } } },
  { $sort: { value: -1, '_id.category': 1 } }
]
```

1. **Match.** For January 2025, start is 2025-01-01 and end is 2025-02-01. The owner/date index can narrow the scan to the account and reporting window.
2. **Group.** MongoDB emits one total per type and category. In the fixture, Food produces 120000 paise and Transport produces 80000 paise.
3. **Sort.** Larger totals come first and category name orders tied totals. The server selects expense groups and divides each total by 200000 paise. Recharts receives Food at 60% and Transport at 40%.

```mermaid
flowchart LR
  T[Owner's transactions] --> M[Selected month]
  M --> G[Sum by type and category]
  G --> D[Expense donut]
  D --> F[Selected category and date filters]
  F --> L[Paginated ledger]
  F --> E[Complete filtered CSV]
```

## Acceptance example you can calculate by hand

December contributes ₹2,000 to the opening January balance. January contains ₹10,000 income and ₹2,000 expenses. Net savings are ₹8,000, the savings rate is 80% and the through-January balance is ₹10,000. The ₹5,000 monthly limit is 40% used. Food has ₹300 left against its ₹1,500 limit. The laptop allocation is ₹2,000 of ₹10,000, or 20%.

Editing Food from ₹1,200 to ₹1,500 changes monthly expenses to ₹2,300, net savings to ₹7,700, overall budget use to 46% and Food use to 100%. The laptop still shows 20%. Run npm test for this deterministic fixture. The rolling presentation demo is a separate dataset.

## Likely viva questions

| Question | Short answer |
| --- | --- |
| How do monthly net savings and recorded balance differ? | Net savings uses one month's records. Balance accumulates all records through the selected month's cutoff, starting from zero. |
| What if income is zero? | Net savings can be negative. The savings rate is undefined and the UI displays N/A. |
| Why does Food show warning at exactly 80%? | The unrounded ratio selects the status. Warning starts at 80%, limit reached is exactly 100%, and exceeded is above it. |
| How does Finora prevent duplicate budgets? | MongoDB enforces a unique compound index on owner, month, scope and category. |
| Why preserve a request key for contributions? | A retry may follow a successful write whose response was lost. The same key can append at most one contribution. |
| Can someone read another user's ledger by changing a URL? | Each identifier lookup also matches the authenticated owner. Queries and aggregation pipelines apply the same owner constraint. |
| Why does a password change sign out another browser? | The change increments sessionVersion. A token containing the previous version fails the next protected request. |
| Why use a secondary sort? | Equal dates and amounts are common. Sorting by _id as a second field makes their order deterministic. |
| Why does a CSV contain more rows than the page? | The server applies the same filter and sort to a cursor and omits pagination for the export. |
| What makes the application local-first? | The UI, API, fonts and persistent database run on the user's machine. Saving still requires the local services to be available. |

## Five-minute demonstration

| Time | Show and explain |
| --- | --- |
| 0:00–0:35 | Open the landing page and click **Explore demo**. Identify the selected month, recorded balance cutoff and the synthetic demo account. |
| 0:35–1:20 | Compare income, expenses and net savings. Point to a grouped bar and read its tooltip. Choose **Food** in the expense breakdown. |
| 1:20–2:05 | Read the category and date filters in Transactions. Export the CSV. Reset filters, search for a record and change the sorting. |
| 2:05–2:55 | Add a small Food expense for today. Read the new dashboard total, edit the amount and refresh to show persistence. |
| 2:55–3:40 | Open Budgets. Compare an exceeded Food limit with a healthy category. Show remaining rupees and the actual percentage. |
| 3:40–4:20 | Open a goal and add a small contribution. Show the changed progress, then return to the dashboard to verify monthly net savings. |
| 4:20–5:00 | Switch Analytics between three and six months. Finish with the category pipeline and the acceptance test results. |

Demo edits persist between presentations. Use the ledger and goal dialogs to manage demonstration records. The insert-only seed preserves existing matching records.

## Scope and limitations

The project uses a single currency and a zero opening balance. It has manual entry, a single-machine API and no queued offline writes. Search and offset pagination target a personal ledger. The in-process rate limiter suits one server process. Contributions share their goal's document-size limit. Account recovery, deployment infrastructure and bank synchronization are outside this local project.
