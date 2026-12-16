# Lace Atelier

An online store for wigs. Customers browse, add to cart, pay (Airtel Money, MTN Money, Zamtel Money or bank) and get a receipt. A seller posts wigs and confirms payments. A master (admin) account manages roles.

| Part | Folder | Tech | Port |
|---|---|---|---|
| Backend (API) | repo root (`src`, `pom.xml`) | Spring Boot 4, Java 21, JPA, MySQL | 8090 |
| Shop (customers and the seller dashboard) | `wigstore-frontend` | React, Vite | 5173 |
| Master console (admin only) | `wigstore-admin` | React, Vite | 5174 |

## Roles

There are three roles. A new account is always a **customer**. Nobody can choose a role when registering.

| Role | Who | What they can do |
|---|---|---|
| CUSTOMER | everyone who signs up (guests can buy too) | browse, cart, wishlist, pay, see their receipts |
| SELLER | the person who runs the shop | everything above, plus the Seller tab: orders, confirm payments, wigs and photos, all receipts |
| ADMIN (also called the master account) | the owner | everything a seller can do, plus the master console: change roles, block accounts |

"Admin" and "master" are the same account. Seller is a different, smaller role.

## Quick start (Windows, PowerShell)

Three start scripts live in the `scripts` folder. Each one moves into the right folder by itself, so you never type `cd` into a sub-folder or set variables by hand.

**One time only**

1. Install Java 21 or newer, Maven, Node.js 20 or newer, and MySQL 8.
2. Create the database in MySQL:

```sql
CREATE DATABASE wigstore;
```

   The tables are created automatically on the first start.
3. Allow PowerShell to run your own scripts (affects only your user):

```powershell
Set-ExecutionPolicy -Scope CurrentUser RemoteSigned
```

**Every time: one PowerShell window per program**

Always begin each window by going to the repository folder (the one that contains `pom.xml` and `scripts`), then run the script:

```powershell
cd "C:\dev\WIGSTORE PROJECT\wigstore"      # use your own path; quotes are needed if it has spaces
.\scripts\start-backend.ps1      # window 1: start this first
.\scripts\start-shop.ps1         # window 2
.\scripts\start-console.ps1      # window 3: only when you need the master console
```

What each script does:

| Script | What it does | Opens at |
|---|---|---|
| `start-backend.ps1` | Checks MySQL is running and `mvn` exists, asks for your MySQL password (typing is hidden, nothing is saved), makes a random JWT secret, then runs `mvn clean spring-boot:run` | http://localhost:8090 |
| `start-shop.ps1` | Runs `npm install` on the first run, then `npm run dev` in `wigstore-frontend` | http://localhost:5173 |
| `start-console.ps1` | Same, in `wigstore-admin` | http://localhost:5174 |

- Leave each window open. Closing a window stops that program.
- The backend must be running before the shop or the console is used. Success looks like `Started WigstoreApplication`.
- A new JWT secret is made on each run, so people who were logged in earlier must log in again. To keep one, set `$env:JWT_SECRET` (32 or more characters) in that window before running the script. The script also uses `$env:DB_PASSWORD` if it is already set.
- The line `ADMIN_EMAIL / ADMIN_PASSWORD not set, skipping admin account` is normal once an admin exists.

## Starting by hand (without the scripts)

The scripts only do these steps for you.

**Backend** (must be run in the folder that contains `pom.xml`):

```powershell
cd "C:\dev\WIGSTORE PROJECT\wigstore"
$env:DB_PASSWORD="your-mysql-password"
$env:JWT_SECRET="a-long-random-text-at-least-32-characters"
mvn clean spring-boot:run
```

Do not copy a leading `>>`, that is only PowerShell's continuation prompt. The database user is `root` unless you set `DB_USERNAME`. Use `clean` after copying or pulling new files so no stale build is reused. Uploaded wig photos are saved in `uploads` and served at `http://localhost:8090/uploads/...`.

**Shop:** `cd wigstore-frontend`, then `npm install` (first time only) and `npm run dev`.

**Console:** `cd wigstore-admin`, then `npm install` (first time only) and `npm run dev`.

## If something does not start

Each tool only works from the folder that holds its own file.

| Tool | Needs | Run it from |
|---|---|---|
| `mvn` | `pom.xml` | the repository root |
| `npm` | `package.json` | `wigstore-frontend` or `wigstore-admin` |
| `git` | `.git` | anywhere inside the repository |

| Message | Meaning and fix |
|---|---|
| `No plugin found for prefix 'spring-boot'` | `mvn` was run outside the repository root. |
| `not recognized as the name of a cmdlet ... start-shop.ps1` | You are not in the folder that contains `scripts`. `cd` to the repository root first. |
| `Access denied for user` | Wrong MySQL password. |
| `NoClassDefFoundError` | Stale build. Use `mvn clean spring-boot:run`. |
| `Port 8090 was already in use` | An old backend is still running. Close it. |
| Shop loads but shows no wigs and the browser console mentions CORS | Add the front-end address to `app.cors-origins` (section 2) and restart the backend. |

## 1. Create the first admin (the master account)

Until an admin exists, nobody can change roles, so the first admin is created on the backend. Choose **one** of these.

### Option A: a brand-new database

Set two extra variables for the first start only:

```powershell
$env:ADMIN_EMAIL="you@example.com"
$env:ADMIN_PASSWORD="a-strong-password-used-nowhere-else"
.\scripts\start-backend.ps1
```

The script still asks for the MySQL password, and it passes these two variables on to the backend.

The log shows `Admin account created for you@example.com`. After that, stop the backend and start it again in a **new** PowerShell window, without `ADMIN_EMAIL` and `ADMIN_PASSWORD`. They are only used while no account with that email exists, so you never need them again.

### Option B: you already registered an account and want it to be the admin

1. Register on the shop with your own email.
2. In MySQL (Workbench or the command line) run:

```sql
USE wigstore;
SELECT id, name, email, role FROM users;                  -- find your email
UPDATE users SET role = 'ADMIN' WHERE email = 'you@example.com';
SELECT id, name, email, role FROM users;                  -- your role should now say ADMIN
```

3. Log out and log in again. The role is stored inside the login token, so it only changes after a new login.

Never write the admin password in a file that goes to GitHub, and never paste it into a chat.

## 2. Run the master console

Only after you have an admin (section 1):

1. Make sure the backend allows the console's address. In `src/main/resources/application.properties` the line must read:

```
app.cors-origins=http://localhost:3000,http://localhost:5173,http://localhost:5174
```

   Restart the backend after changing it.

2. In a third PowerShell window, from the repository folder run `.\scripts\start-console.ps1` (or by hand: `cd wigstore-admin`, `npm install` the first time, `npm run dev`).

3. Open http://localhost:5174 and sign in with the admin email and password. Any account that is not ADMIN is refused.

## 3. Make someone a seller

1. The person registers a normal account on the shop.
2. You sign in to the master console (http://localhost:5174), search for her name or email, and change her role to **Seller**.
3. She logs out and in again. A **Seller** tab appears in the shop's menu bar.

To remove seller access, change her role back to **Customer**. A login lasts 12 hours, so the old role can keep working until it expires or she logs in again.

## What the seller does

- **Orders:** open the Seller tab. A customer who paid by mobile money or bank shows under "Waiting". Press **Confirm payment received** once the money has arrived. This issues the receipt.
- **Wigs:** add and edit wigs, upload photos from the phone, hide a wig from the shop and show it again.
- **Receipts:** every receipt, newest first.

## Removing a wig

- **Hide** (safe): the wig leaves the shop, and old orders and receipts stay correct. **Show** brings it back.
- **Delete** (permanent): removes the wig, its photo rows and its photo files. It is refused with "Hide it instead" if the wig was ever ordered, because old receipts must keep their items.
- A single photo can be deleted from the wig's Edit form.

## Payments

Airtel Money and bank payment create a pending payment that the seller confirms. MTN Money and Zamtel Money are not connected yet. The page shows a clear message for them. The bank form checks the card fields on the page but never sends them to the server.

## Prices and kwacha

Prices are stored in dollars. A customer can view them in kwacha. The rate comes from the Bank of Zambia's daily rate (through the free Frankfurter service). It is cached for 10 minutes, saved once a day, and re-fetched fresh when a customer pays in kwacha. If the bank cannot be reached, the last saved rate is used, and the master console unlocks a manual rate. The manual rate is refused while the automatic one works.

## Two buyers, one wig

Stock is taken with a single database step ("reduce by N only if N are left"), so two people can never both get the last piece. An order is all or nothing. If there is not enough, the buyer is told how many are left. Unpaid orders keep their wigs reserved until paid or cancelled.

## Blocking, reviews and the activity log

- **Blocking:** the master console can block a customer or seller. A blocked person cannot log in, and an already logged-in one is signed out on their next action. You cannot block yourself or a master account.
- **Reviews:** only someone with a paid order can write one, once per order. The seller can hide a review (never deleted).
- **Activity:** the master console's Activity tab lists problems (rate failures, failed payments, unexpected server errors) with a badge for unseen ones.

## Why it is built this way

See [docs/DECISIONS.md](docs/DECISIONS.md) for every major choice and the reason behind it. Manual test checklist: [test backlog](docs/test-backlog.md).

## Rules for the repository

- The `scripts` folder holds no secrets and is committed.
- Never commit passwords, `JWT_SECRET`, or real `ADMIN_*` values.
- Keep private instructions (such as personal sign-in notes) outside the project folder.
- `node_modules`, `target` and `uploads` are not committed.
