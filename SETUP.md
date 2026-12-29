# My Ebook Store — setup and launch guide

An ebook store for India: storefront, UPI checkout, private PDF delivery, admin dashboard,
ebook workspace, marketing centre, profit calculator and analytics. All amounts are in ₹ INR.

## How it is built

| Part | Technology |
| --- | --- |
| Website and server | TanStack Start (React 19, TypeScript, Tailwind CSS v4) |
| Database and file storage | Lovable Cloud (Postgres with row-level security, private storage) |
| Accounts | Lovable Auth (email + password, email code, Google) |
| Payments | Direct UPI to the owner's UPI ID, confirmed by the owner in the admin area |

Key folders: `src/routes` (pages; `admin.*` is the dashboard), `src/lib` (server functions and
business logic), `src/components`, `drizzle/migrations` (database setup).

## First launch checklist (needs your real details)

1. **Sign in as the owner.** Use Sign in (not Create account) with the email of the Lovable
   account that owns this project, or Continue with Lovable. Open the menu → Admin dashboard.
2. **Settings → Your UPI ID.** Enter the UPI ID that should receive money and the name on it.
   Checkout stays closed until this is filled in. Add your WhatsApp number and support email.
3. **Ebooks.** Add your own ebooks: cover, private PDF, optional free sample, price, discount.
   An ebook cannot be published or sold without its PDF. Delete the three demo listings.
4. **Check the policies.** Read `/privacy` and `/terms` and adjust the refund terms to your own.
5. **Publish** the site, then (optionally) connect your own domain in Project Settings → Domains.

Nothing here needs bank verification or a business PAN: money goes straight to your UPI ID.

## How a purchase works

1. The buyer signs in, adds ebooks to the cart and continues to payment.
2. The server creates the order with prices read from the database.
3. The buyer pays by scanning the QR code or opening their UPI app, then enters the UPI
   transaction number (UTR).
4. You open **Admin → Orders → To confirm**, check the number against your bank or UPI app,
   and press **Confirm payment received**.
5. Only then does the ebook appear under the buyer's **My purchases**, with a private download
   link that expires after 5 minutes (a fresh one is made on every click).

Refunds: send the money back from your UPI app, then press **Mark refunded** on the order.

## Security notes

- Full PDFs live in a private storage bucket; only the server creates download links, and only
  for buyers whose order is marked paid.
- Admin pages and every admin action are enforced in the database by an `admin` role
  (`user_roles` table), not just hidden in the screen.
- Each UPI transaction number can be used for one order only.
- Database backups: Lovable Cloud takes daily snapshots (More → Database → Backups). Storage
  files are not part of those snapshots, so keep your own copy of your PDFs.
- Request rate limiting is not built in.

## Not included yet

- **Receipt emails.** Sending email needs a verified email domain. Once you have one, ask
  Lovable to turn on receipt and download-instruction emails.
- **Automatic payment confirmation.** This needs a payment gateway (for example Razorpay,
  which is supported, or Cashfree / PayU / Instamojo via their API keys). Gateways ask for KYC
  documents. Until then, confirmation is manual.

## Running the code elsewhere

```
bun install
cp .env.example .env   # fill in the values
bun run dev            # http://localhost:8080
bun run test           # profit and discount rules
bun run build
```

Database: apply the files in `drizzle/migrations` in order to a Postgres/Supabase project, and
create two private storage buckets named `ebook-public` and `ebook-files`. Then add your own
user id to `user_roles` with the role `admin`.
