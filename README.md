# Trip Splitter

A two-page app for splitting shared trip expenses: record who paid, choose how each expense is split (equally, exact amounts or percentages) and see every person's balance.

Built with React, React Router, Redux Toolkit and strict TypeScript. No form, validation or component libraries; styling is plain CSS.

## Run it

```bash
npm install
npm run dev        # http://localhost:5173
npm test           # Vitest + React Testing Library
npm run typecheck  # tsc --noEmit, zero errors
npm run lint       # ESLint + typescript-eslint
npm run build
```

Everything in the brief is implemented. Nothing is knowingly unfinished.

## Money rules

- Money is integer **paise** everywhere; amounts are parsed from text with string handling, never `parseFloat`. Percentages are handled as integer hundredths.
- **Rounding rule:** every member first gets the floor of their exact share; the paise left over are handed out one each, in the order of the trip's member list, to members with a share above zero. ₹100 between 3 is ₹33.34 + ₹33.33 + ₹33.33. Equal and percent splits both use this single function (`allocateByWeight`), so the rule is the same everywhere.
- Balance = paid − share of every expense the member is part of (the payer need not be in the split). Balances always sum to exactly ₹0.

## Three decisions

1. **Redux holds committed data only** (members, expenses, and a one-off "notice" message). Form values, the category filter and the pending delete are component state, because nothing else needs them. Balances are derived with a memoised selector, never stored.
2. **localStorage is written by a listener middleware**, only after an add or delete action. Components never touch storage, and reading goes through a validating loader that falls back to the sample data if the saved value is missing, unreadable or inconsistent (for example, a split that does not add up).
3. **The form keeps raw strings; a pure `validateExpenseForm` turns them into a typed `NewExpense` or a map of errors.** The component only renders and handles events, and the same pure helpers drive the live "₹12.50 left to assign" hint and the per-member share preview. Errors show after the first Save, then update as the user fixes them.

Data from JSON and localStorage is narrowed with type guards (`lib/parse.ts`), so there are no `as` casts, `any` or `!` anywhere (ESLint enforces it).

## With another day

- Settle-up suggestions (minimum number of payments).
- Edit an expense, and an undo for deletes.
- Editable member list, and tests for keyboard focus handling in the delete dialog.
- A Playwright smoke test at 360 px.

## How I used AI tools

For this project, I used AI tools  as a development assistant throughout the development process.
Initially, I used AI to break down the requirements, explore the application structure, and scaffold the initial implementation using React, TypeScript, Redux Toolkit, and React Router.
During development, I used AI to explore different approaches for managing application state, structuring reusable components, implementing expense-splitting logic, and handling data persistence using localStorage.
One important part of the application was accurately calculating individual expense shares. I used AI to explore different approaches for handling equal, percentage-based, and exact-amount splits, especially the rounding issues that can occur when dividing money among multiple people.
I also used AI assistance to draft test cases, identify potential edge cases, understand errors, and improve code quality.