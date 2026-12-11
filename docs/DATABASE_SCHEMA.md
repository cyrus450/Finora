# Database schema

The default database name is finora. All four collections use Mongoose ObjectId identifiers and createdAt/updatedAt timestamps. Date-only reporting fields are strings. Creation and modification timestamps are instants.

| Collection | Fields | Indexes beyond the default _id |
| --- | --- | --- |
| users | name, normalized email, passwordHash, sessionVersion, theme, demo | Unique email |
| transactions | owner, type, title, amount, category, method, date, note | owner ascending, date descending, _id descending |
| budgets | owner, month, scope, category, limit | Unique compound owner, month, scope, category |
| savingsgoals | owner, title, target, targetDate, contributions | owner ascending |

```mermaid
erDiagram
  USER ||--o{ TRANSACTION : records
  USER ||--o{ BUDGET : sets
  USER ||--o{ SAVINGS_GOAL : owns
  SAVINGS_GOAL ||--o{ CONTRIBUTION : embeds
  TRANSACTION {
    ObjectId owner
    string type
    number amount
    string category
    string date
  }
  BUDGET {
    ObjectId owner
    string month
    string scope
    string category
    number limit
  }
  SAVINGS_GOAL {
    ObjectId owner
    string title
    number target
    string targetDate
  }
  CONTRIBUTION {
    string key
    number amount
    string date
  }
```

## Values and constraints

- Amount, limit and target use integer paise from 1 through 99999999999. An input of ₹1,25,000.50 becomes 12500050. Each saved transaction counts as completed.
- Transaction types are income and expense. Category validation uses the matching list from shared/rules.js. Payment methods are UPI, Cash, Card and Bank transfer. Titles are capped at 100 characters and notes at 500.
- Reporting month is YYYY-MM. Dates are YYYY-MM-DD. Actual transactions must fall on or before today in Asia/Kolkata. Goals accept future target dates.
- Overall budgets use scope overall with category null. Category budgets use scope category and one expense category. The compound unique index prevents duplicates across concurrent requests.
- Contributions embed a caller-generated key, positive amount in paise and reporting date. The update matches the goal's owner, identifier and absence of that key before appending. A replay with the same amount returns the existing result. Reusing the key with another amount returns a conflict.
- Goal progress, budget utilization and recorded balances are calculated on read. Editing a transaction therefore updates its dependent metrics. Goal edits update title, target and targetDate while preserving allocations.

## Index tradeoffs

The transaction compound index supports the common owner/date window and stable date ordering. Amount sorting and case-insensitive title/note searches can require additional work within an owner's records. This keeps index cost modest for a local personal ledger. Embedded goal contributions allow atomic single-document allocations and inherit MongoDB's document-size limit.
