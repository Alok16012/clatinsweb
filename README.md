This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.

## Blog API token (daily blog automation)

A token that can only create, read and update blogs. Any other admin route answers 403.

**Setup**
1. Supabase → SQL Editor: run `supabase/migrations/create_blog_api_log.sql`.
2. Run `node scripts/new-blog-token.mjs`. It prints a token and its hash.
3. Hosting → environment variables: set `BLOG_API_TOKEN_HASH` to the hash, then redeploy.
4. Give the token (not the hash) to the automation. Never commit it.

**Change it:** put both hashes in the variable (`new,old`), move the automation to the new token, then remove the old hash.
**Turn it off:** remove the hash. Both need a redeploy to take effect.

**Use**
```
POST /api/admin/blogs            create (title and content required)
GET  /api/admin/blogs/<slug>     read
PUT  /api/admin/blogs/<slug>     update (fields left out stay as they are)
Authorization: Bearer <token>
```
Fields: `slug, title, excerpt, content (HTML), category, categoryColor, author, authorAvatar, date, readTime, tags[]`. Scripts, iframes and event handlers are removed from `content`.

Limit: 20 requests per rolling hour (429 after that). Accepted tokens' requests are logged in the `blog_api_log` table; 401 and 403 attempts go to the hosting log.

## CRM team logins, accounts and attendance

Run `supabase/migrations/create_team_accounts.sql` once in the Supabase SQL editor. Until then the main admin login works as before and the new pages show a notice.

- **Logins:** the owner uses `ADMIN_PASSWORD`. Team members are added in CRM → Team & Access and log in at `/admin/login?team=1`.
- **Access rules** live in `src/lib/access.ts`. Pages call `requirePage(area)`; every admin API checks `canCallApi`. An API address not listed there is open to admins only, so add new routes to the list.
- **Accounts** reads fee payments from invoices and adds the entries in `account_entries`. Each payment mode lands in one money account.
- **Salaries** = monthly salary less absent days, half of half days, and days before joining.

## Offline students

Run `supabase/migrations/create_offline_students.sql` once (after `create_team_accounts.sql`). Online students stay in the LMS; this part of the CRM is only for classroom students.

- **Two areas:** `students` sees all details; `classes` is for teachers and never receives phone numbers, fees or notes.
- **Fee instalments** are stored on the invoice. `feeDues()` in `src/lib/crm.ts` fills the earliest instalment first; everything about dues uses it.
- WhatsApp buttons open a ready message; nothing is sent by the server.
