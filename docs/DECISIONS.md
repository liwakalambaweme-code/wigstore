# Lace Atelier: decisions and why

This is the "why" file. Each entry says what we chose, the reason, what it costs us, and what we might do later. Add a new entry whenever a real choice is made, so future you (or a new teammate) does not have to guess.

Format: **Decision**, **Why**, **Trade-off**, **Later**.

---

## 1. Structure of the code

### 1.1 Layers: model, repository, service, controller
- **Decision:** the backend is split into layers. Models describe the database tables. Repositories hold the queries. Services hold the business rules. Controllers only receive requests and answer. DTO records (in `ApiDtos`) shape what goes over the wire, and `ApiMapper` converts.
- **Why:** each layer has one job, so a bug is easy to find (a wrong price rule lives in a service, never in a controller). It also keeps entities from leaking to the browser, which could expose fields like password hashes.
- **Trade-off:** more files for small features.
- **Later:** the folders `Repository` and `Event` are capitalised on disk while the packages are lowercase. It works, but a careful rename to lowercase would be tidier.

### 1.2 Spring Boot, JPA, MySQL, React
- **Decision:** Spring Boot + JPA/Hibernate + MySQL for the backend, React (Vite) for the shop.
- **Why:** it was the stack chosen for learning, and it is a common stack in industry, which also helps with internships. JPA lets us describe tables as Java classes.
- **Trade-off:** `ddl-auto=update` creates and alters tables automatically, which is convenient now but not safe for a live shop.
- **Later:** before going live, move to proper database migrations (for example Flyway).

### 1.3 Design patterns we used on purpose
- **Observer (events):** placing an order or adding a wig publishes an event, and separate listeners send emails and notify the seller. *Why:* the order code should not know about email. Adding a new reaction later needs no change to the order code.
- **Strategy (payments and exchange rate):** `PaymentProvider` and `RateProvider` are interfaces. *Why:* Airtel, a bank, or a different rate source can be swapped or added without touching the rest.

---

## 2. People and security

### 2.1 Three roles: customer, seller, admin
- **Decision:** CUSTOMER buys. SELLER (the shop owner) manages wigs and confirms payments. ADMIN (the "master" account) manages people and settings.
- **Why:** the seller should be able to run the shop from her phone without being able to change who is an admin.
- **Trade-off:** the first admin has to be created once (see the README).

### 2.2 A separate master console
- **Decision:** the admin tools are a second small app on port 5174, not tabs inside the shop. Its login is kept in `sessionStorage`, and only ADMIN can sign in.
- **Why:** customers never download admin code, and closing the tab signs the admin out. A seller who opens the console address is refused.

### 2.3 Logins: JWT and BCrypt
- **Decision:** passwords are hashed with BCrypt. Logins are signed tokens (JWT, valid 12 hours) that carry the role.
- **Why:** we never store or can recover a real password. A signed token lets the server trust the role without a database lookup on every request.
- **Trade-off:** a role change only applies after the next login (or after 12 hours), which the README mentions.

### 2.3b Login tells you when the email has no account
- **Decision:** logging in with an email that has no account says "No account exists with this email". A real email with the wrong password says "Wrong password".
- **Why:** the shop's customers are ordinary people typing on phones, and a clear message ("you made a typo, or you never signed up") helps them far more than a vague "wrong email or password".
- **Trade-off:** anyone can now find out whether an email has an account by trying it. Sign-up already reveals this ("An account with this email already exists"), so it adds little, but it is a known trade-off that banks and big sites usually avoid.
- **Later:** if abuse appears, limit how many login tries one address can make per minute, or go back to one vague message.

### 2.4 Blocking is checked against the database every time
- **Decision:** `BlockedUserFilter` looks the user up on every request that has a token. A blocked or missing user gets a 403 and the shop signs them out.
- **Why:** with a plain token, a blocked person would keep working for up to 12 hours. The seller needs blocking to take effect at once.
- **Trade-off:** one small database lookup per request. At this shop's size that is fine.
- **Safety rules:** you cannot block yourself or an admin, cannot change your own role, and the last admin cannot be demoted. *Why:* otherwise one slip locks everybody out of the admin tools.

### 2.5 Secrets only in environment variables
- **Decision:** `DB_PASSWORD` and `JWT_SECRET` come from environment variables. `ADMIN_EMAIL` and `ADMIN_PASSWORD` are only used once, for a brand-new database. `application.properties` is in `.gitignore`.
- **Why:** the GitHub repository is public. A password in it would be public forever, even if deleted later.
- **Start scripts:** `scripts/start-*.ps1` ask for the password (hidden) and create a JWT secret if there is none. *Why:* one command to run, no secrets in files. The secret is new on every run, so logins end when the backend restarts. That is safe, and acceptable for development.
- **Rule before every push:** check `git status` shows no `application.properties`, `uploads/`, `.env` or passwords.

---

## 3. Shop rules

### 3.1 Guest checkout
- **Decision:** a customer can buy without an account. We keep their name, email and phone, and give the order a secret token.
- **Why:** most customers are on phones and many will buy once. Forcing sign-up loses sales.
- **Trade-off:** the order can only be opened with the token, which the browser remembers. A guest who clears their browser data loses access to the page (the seller still has the order).

### 3.2 Price snapshot on every order line
- **Decision:** an order item stores the price at the moment of purchase.
- **Why:** if the seller later changes a price, old receipts must not change. A receipt is a record, not a live view.
- **Related:** money uses `BigDecimal`, never decimals like `double`, to avoid rounding errors.

### 3.3 Photos: uploaded to a folder, shown by URL
- **Decision:** the browser sends photos as multipart files, the backend stores them in `uploads/` and gives back a URL. Big phone photos are shrunk before upload.
- **Why:** the database stays small and fast, and photos are served as plain files. Phone photos are often over 5 MB, so shrinking them makes uploads on mobile data work.
- **Trade-off:** `uploads/` is not in git, so it must be backed up separately and will need real storage when hosted.

### 3.4 Hide versus delete a wig
- **Decision:** **Hide** is the normal way to remove a wig. **Delete** is permanent and refused if the wig was ever ordered.
- **Why:** an order line points at its wig. Deleting an ordered wig broke the database link (MySQL error 1451) and would corrupt old receipts. Hiding keeps history correct. Real delete is only for mistakes (a wig that was never ordered), and then it also removes the photo rows and files, and any cart and wish list entries.

---

## 4. Money

### 4.1 Dollars as the base, kwacha as a view
- **Decision:** all prices are stored in USD. Customers may choose to view them in kwacha.
- **Why:** one source of truth. Converting at display time means a price never needs to be edited when the rate moves.

### 4.2 The kwacha rate: Bank of Zambia daily rate
- **Decision:** the rate comes from the Bank of Zambia's daily figure, through the free Frankfurter service (kwacha per dollar = ZMW per EUR divided by USD per EUR).
- **Why:** it is an official source, free, and needs no key. A truly live (minute by minute) rate needs a paid service, and the bank's own buy and sell rates differ from this mid rate.
- **Honest limit:** it is a daily rate. Do not describe it as live.

### 4.3 The "chalkboard" cache
- **Decision:** the rate is kept in memory, treated as fresh for 10 minutes (retry after 1 minute on failure), with a 30 second pause between forced refreshes. A row is saved once a day with its source and time.
- **Why:** we do not call the bank on every page view, but a customer never sees an old rate for long. The daily row gives history and a fallback.
- **At payment:** `getRateForPayment()` forces a fresh rate, so the amount a customer is asked to pay matches the rate shown on their receipt. The shop refreshes every 15 minutes, and also when the payment page opens in kwacha.

### 4.4 Manual rate only when the bank is failing
- **Decision:** the admin can type a rate only while the automatic source is down. The server retries the bank first, and refuses (409) if it is working.
- **Why:** it stops someone overriding a correct rate by mistake. It still lets the shop keep selling in kwacha during an outage.
- **Fallback order:** bank, then last saved rate, then manual.

### 4.5 Payments are confirmed by the seller
- **Decision:** Airtel Money and bank payments create a pending payment. The seller presses "Confirm payment received", which issues the receipt.
- **Why:** there is no real merchant integration yet. Confirming by hand is honest and safe. The `PaymentProvider` strategy means real Airtel/MTN/Zamtel APIs can be added later without redoing the flow.
- **MTN and Zamtel:** shown as not available. A clear message is better than a fake button.
- **Cards:** the bank form checks fields on the page but never sends card details to the server. *Why:* we must not handle card data until we have a proper, secure payment provider.

---

## 5. Two buyers, one wig (stock guard)

- **Problem:** the first version read the stock, checked it, then wrote a new number. Two buyers at the same instant could both pass the check, and the shop would owe two customers one wig.
- **Decision:** the stock is taken by a single database statement: reduce by N only if at least N are left (and the wig is active). It reports whether it worked.
- **Why:** the database handles two such statements one after the other, so the second sees 0 left. No application code can slip in between. This is simpler and harder to get wrong than adding locks.
- **All or nothing:** every order is one transaction. If any line fails, earlier lines are rolled back, so stock is never half-taken.
- **Same order every time:** wigs are processed in id order, so two checkouts cannot wait on each other forever (a deadlock).
- **Restock** on cancel is also a single statement.
- **Refuse, do not partly fill:** if a buyer wants 3 and 1 is left, the order is refused with "only 1 left, and you asked for 3". *Why:* quietly sending fewer than asked would surprise them. The number is read fresh from the database so it is correct. If none is left, they are told it has just sold out.
- **Known limit:** an unpaid order keeps its wigs reserved. The seller can cancel it to release them.
- **Later:** automatically cancel unpaid orders after a set time (for example 30 minutes).

---

## 6. Reviews and the activity log

### 6.1 Reviews
- **Decision:** one review per paid order (paid, shipped or delivered), shown publicly with the name and text (up to 600 characters). The seller can hide a review but never delete it. Guests can review using their order token.
- **Why:** reviews from real buyers only builds trust, and one per order stops spam. Hiding instead of deleting keeps a record and lets the seller change her mind.

### 6.2 Activity log
- **Decision:** important problems are saved as events (info, warning, error) and shown in the master console with an unseen badge. Rate failures are logged once per streak, not on every retry. Old events are pruned after 90 days. Recording an event can never throw an error.
- **Why:** the admin should learn about problems without reading the backend window. Logging the failure once keeps the list readable. "Never throws" matters because a logging problem must not break a payment or an order.

---

## 7. Look and feel

- **Phone first:** the seller and most customers use phones, so layouts use fluid sizes (`clamp()`) and are checked at phone width first.
- **Style:** black and white with a burgundy accent, thin line icons, minimalist and luxurious. Entrances ease out, movement eases in and out.
- **Buttons:** plain text at rest. No outlines and no filled boxes. A box with a shadow appears only while a button is selected (pressed, hovered, keyboard-focused). The main action is burgundy text, secondary is normal colour. Pressing scales to 0.95. *Why:* it keeps the page calm and uses shadow as the single signal for "this is active".
- **Light, dark, system:** customers can follow their phone setting.

---

## 8. How we work

- **Finish building, then test.** The manual checks are in `docs/test-backlog.md` (sections A to K). Tick each when passed. *Why:* testing half-built features wastes time.
- **Ship small zips with exact commands**, and always run `mvn clean` after copying files, to avoid stale builds.
- **Not compiled by the assistant:** some backend features (blocking, delete wig, live rate, reviews, activity log, stock guard) were written without being compiled in the assistant's workspace. They only count as working once they have run on your machine and passed the matching tests.

---

## 9. Sign-up rules and deleting accounts

### 9.1 One shared set of input rules
- **Decision:** `InputRules` holds the rules for email, phone, name and password, and sign-up, checkout, settings and the update list all use it. Names are letters only (spaces, hyphens and apostrophes are allowed between parts, so Mary-Ann and O'Brien work). Passwords are 8 to 18 characters. Emails need a proper ending like .com. Phones need 9 to 15 digits.
- **Why:** the browser's own email check lets `user@gmail` through, and a browser check can be skipped by anyone sending a request by hand. The server is the real gatekeeper, the form is only a courtesy that gives faster feedback.
- **Phone numbers have one standard form** (no spaces, +260 or 260 becomes 0). *Why:* otherwise `097 1234567` and `0971234567` look like two different numbers and the duplicate check would be useless.

### 9.2 One phone number, one account
- **Decision:** the phone column is unique in the database, and the server also checks before saving to give a friendly message.
- **Why:** the seller phones customers, and the same number on two accounts causes mix-ups. The friendly check gives a clear message, and the database rule is the safety net if two sign-ups happen at the same instant.
- **Trade-off:** existing numbers must be tidied and any duplicates fixed before the rule can be added.

### 9.3 Account deletion with a 14 day grace period
- **Decision:** a customer enters their password to ask for deletion. The account is switched off, and logging in again within 14 days cancels it. After 14 days a background job (hourly) wipes the personal details. The days are set by `app.account.deletion-days` (default 14) so it can be tested quickly.
- **Why the password:** a stolen or left-open phone should not be able to erase someone's account.
- **Why a grace period:** people change their minds, and an attacker's deletion can be undone by the real owner logging in.
- **Why we overwrite the row instead of deleting it:** old orders and receipts point at the user, and the seller needs them for her records. Name, email, phone and password are replaced with placeholders (`Deleted account`, `deleted-<id>@deleted.invalid`, `deleted-<id>`, a random password nobody knows). The database does not allow those four columns to be empty, so placeholders are used instead of NULL. Cart, wish list and the updates subscription are removed, and reviews stay but show "Former customer".
- **What stays:** the delivery address and details written on past orders stay with the order, as business records.
- **Not allowed to delete here:** sellers and master accounts (losing them could lock the shop), and customers with an order that is pending, paid or shipped (the seller still has to deliver).
- **Other devices:** while a deletion is pending, a login token on another device stops working on its next request, same as a blocked account.
- **Later:** a stricter legal-style wipe of order addresses after a set number of years, and an email that confirms the deletion request.

### 9.4 Cancelling an unpaid order
- **Decision:** while a customer has an unpaid order, a bar at the top of every page offers **Pay now** (back to the payment page) and **Cancel order**. Logged-in customers use their account, guests use the secret token from checkout.
- **Why:** before this, a customer who left the payment page could neither finish paying nor release the wig, and the stock stayed reserved. It also blocked account deletion.
- **Rule:** a customer can cancel only while the order is unpaid AND no payment is waiting for the seller. *Why:* if a mobile money request or bank payment is already with the shop, money may be on its way, so only the shop should cancel (and refund). The customer is told to contact the shop.
- **Stock:** cancelling puts the wigs back on the shelf in one step (see section 5).
- **Later:** automatically cancel orders left unpaid after a set time.

### 9.5 The order progress meter
- **Decision:** each order on the Account page has a thin line with three dots (Payment received, Shipped, Delivered). The line fills to where the order has got to, and only that stage's words are shown. Before the money is confirmed it says "Processing payment" (once a payment has been sent) or nothing at all. "Shipped" has "In transit" under it. After delivery the customer is invited to write a review, if the server says they are allowed to. A cancelled order shows the word Cancelled and no line.
- **Why:** a customer waiting on a parcel mostly wants one answer: where is it now? One short phrase and a filling line answer that faster than a list of statuses. Showing only the current words keeps it calm and small enough for a phone.
- **How it stays current:** the Account page asks the server again every 30 seconds while it is open, so the line moves after the seller presses her buttons. The meter just displays the order's status. It never changes it.
- **Trade-off:** "In transit" is a promise only the seller's button makes, because we have no courier tracking. It is shown the moment she marks the order as shipped.
- **Later:** a note from the seller on the shipped step (for example the bus or courier), and a push or email when the stage changes.

## 10. Known gaps (honest list)

- Real email sending (emails are printed in the backend console).
- Real Airtel, MTN and Zamtel integrations (need merchant accounts).
- Hosting with HTTPS, uploads storage and database backups.
- Automatic cancel for unpaid orders.
- Database migrations instead of `ddl-auto=update`.
- The long PDF guides (Complete Guide and Overview) were written before blocking, live rate, reviews, the activity log, the start scripts and the stock guard, so those parts are out of date.
