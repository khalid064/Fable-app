# FINORA — Smart Money Manager

A modern personal finance dashboard built with Next.js, TypeScript and Tailwind CSS.

## Current status

- [x] Initial responsive dashboard UI
- [x] Sample balance, income, expense and savings cards
- [x] Cash-flow and budget visual sections
- [x] Recent transactions and savings goal preview
- [ ] Real transaction storage
- [ ] Supabase authentication and database
- [ ] Budgets and reports
- [ ] AI-powered spending insights

> The current dashboard uses sample figures only. It is not connected to a bank account and does not store real financial data.

## Run locally

Requirements: Node.js 20.9 or newer.

```bash
npm install
npm run dev
```

Open http://localhost:3000.

## Tech stack

- Next.js 15
- React 19
- TypeScript
- Tailwind CSS
- Recharts (for upcoming analytics)
- Lucide React icons

## Security

Never commit API keys, passwords, access tokens, or private financial information. Future user data must be protected with Supabase Row Level Security and server-side validation.
