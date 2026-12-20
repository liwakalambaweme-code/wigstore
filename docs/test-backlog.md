# Lace Atelier: test backlog

Rule: finish building the system first, then run these. Tick a test when it passes; note the date and what you saw if it fails.
Status key: [ ] not run, [x] passed, [!] failed (write what happened).

## Where we are (updated 2026-12-20)
**Claude re-ran everything on 2026-12-20 against the latest code:** 38/38 screen checks and the hostile-customer suite (see section O). Backend Java has never been run by Claude, so every server-side line below still needs you.
**Pushed or ready:** hostile-fixes zip (installed, backend started fine) and the speed/loading zip (not confirmed yet).

## Where we were (2026-12-18)
**Passed by Mbaweme:** A3b, L1, M1, M5.
**Screen part checked by Claude** (in a real browser against a pretend server, 38 checks, all passing): the sign-up rules in the browser, the login messages being shown, the unpaid order bar (logged in and guest), the progress meter at every stage, the delete account screens, and no sideways scrolling on 7 pages at 5 widths in light and dark. These still need you for the real server part.
**Not run yet, in this order:** K1 and K3b (two buyers), A3e (duplicate phone), L5 and L6 (delete rules and the wipe), A4 (new login messages, after installing the login zip), M3 to M4 on the real server, E0a and E0b (kwacha rate), D1 to D5 (a full purchase), G1 and C1 (real phone), J1, B1 to B4, I2.
**Bugs found while testing:** (1) deleting an account lost the "scheduled for deletion" message on the login page (fixed in wigstore-screen-fixes.zip); (2) the progress meter was only half the card width and cut off "Payment received" (fixed in the same zip).

## Removed from this list because they are done (2026-12-20)
Passed by Mbaweme: A3b, L1, M1, M5.
Run by Claude in a real browser and passing: A5, A10, D8, E3, P3.
The "[screen part checked by Claude]" tests below keep only their server part: the screen already works, only the real server's answer still needs you.

## A. Accounts and roles
- [ ] A1 Register a customer with a valid name, phone, email and 8+ character password. Expect: logged in, role CUSTOMER.
- [ ] A2 Register with a 5-character password. Expect: clear error, no account.
- [ ] A3 Register with an email already used. Expect: "An account with this email already exists".
- [ ] A3c Register with a phone number like 12345 or letters. Expect: "Please enter a valid phone number". 097 1234567, +260 971 234 567 and 097-123-4567 are accepted. [screen part checked by Claude 2026-12-18; the server part still needs you]
- [ ] A3d Guest checkout and the "keep me updated" box also refuse an email without a dot ending.
- [ ] A3e Register with a phone number already used by another account (also typed differently, like 0971234567 vs +260 97 1234567). Expect: "An account with this phone number already exists".
- [ ] A3f Name with a number or symbol (John2, Mary_). Expect: "Your name can only have letters". Mary-Ann and O'Brien are accepted. [screen part checked by Claude 2026-12-18; the server part still needs you]
- [ ] A3g Password of 7 characters and of 19 characters. Expect: both refused with "between 8 and 18"; 8 and 18 work. Same on Change password. [screen part checked by Claude 2026-12-18; the server part still needs you]
- [ ] A3h Settings: change your phone to one another account uses. Expect: "Another account already uses this phone number".
- [ ] A4 Log in with an email that has no account. Expect: "No account exists with this email". Log in with a real email and a wrong password. Expect: "Wrong password. Please try again." [screen part checked by Claude 2026-12-18; the server part still needs you]
- [ ] A6 Change password: wrong current password, too-short new password, same-as-old password, mismatched confirmation. Each should show its own error.
- [ ] A7 Change password successfully, log out, log in with the new one; the old one must fail.
- [ ] A8 Make a customer a seller in the master console; they log out and in; the Seller tab appears.
- [ ] A9 Seller opens the master console address and tries to sign in. Expect: refused.

## B. Blocking
- [ ] B1 Block a throwaway customer. Expect: "Blocked" tag and Unblock button.
- [ ] B2 Blocked user tries to log in. Expect: "This account has been blocked".
- [ ] B3 Blocked user already logged in on a phone or other browser: next action signs them out (token cancelled).
- [ ] B4 Unblock; they can log in again.
- [ ] B5 Try to block yourself or another master account. Expect: refused with a message.
- [ ] B6 Try to change your own role, or demote the only master. Expect: refused.
- [ ] B7 Block a seller; they can no longer open the Seller dashboard.

## C. Wigs (seller, on her phone)
- [ ] C1 Add a wig with 3 phone photos. Expect: appears in the shop with its cover photo.
- [ ] C2 Add a wig with a photo over 5 MB (original size). Expect: shrunk and accepted.
- [ ] C3 Add a wig with no hair type or a price of 0. Expect: clear error.
- [ ] C4 Edit price and stock; check the shop shows the new values.
- [ ] C5 Make a different photo the cover; delete a photo.
- [ ] C6 Hide a wig: gone from the shop. Show: back.
- [ ] C7 Real Delete (when built): a wig never ordered is removed with its photo files; an ordered wig refuses with "Hide it instead".
- [ ] C7b Delete button: asks "Delete for good?" first; "Keep it" cancels; "Yes, delete" on a never-ordered wig removes it, its photo rows and its files in `uploads`; also gone from any cart or wishlist.
- [ ] C7c Delete on an ordered wig shows "This wig has been ordered before... Hide it instead." and nothing is removed.
- [ ] C8 Filters: the shop already sends colour, price range, density, hair type and length to the server correctly (Claude checked). Still needs you: with real wigs, check the server returns only the matching ones, each alone and combined.

## D. Buying and paying
- [ ] D1 Guest checkout: add to cart, enter details, reach the payment page.
- [ ] D2 Logged-in checkout with the same flow; the order shows in Account.
- [ ] D3 Order more than the stock. Expect: "Not enough stock" error.
- [ ] D4 Stock goes down after an order; goes back up after the order is cancelled.
- [ ] D5 Airtel Money: request sent, shows "Request sent", the seller confirms, the customer's page flips to Success within about 5 seconds.
- [ ] D6 Refresh the payment page while waiting. Expect: no second payment request.
- [ ] D7 Bank option: the expiry (MM/YY) and CVV checks work and are never sent (check the network tab).
- [ ] D9 Receipt number looks like LA-2026-000001, lists the right items and totals, and opens from Account, Your receipts.
- [ ] D10 The seller's Receipts tab shows every receipt.
- [ ] D11 Seller marks an order shipped, then delivered; the customer sees the status.
- [ ] D12 A customer cannot open another person's order or receipt (change the number in the address).
- [ ] D13 A guest cannot see an order without the secret token.

## E. Money and settings
- [ ] E0a Right after the backend starts (no shop visit needed) it fetches the Bank of Zambia rate in the background; [changed 2026-12-20, it used to wait for the first kwacha visitor] Exchange rate tab shows "Bank of Zambia", a time, "Automatic rate is working", and the form is locked.
- [ ] E0b Check the number against the bank's own figure: kwacha per $1 = ZMW per EUR / USD per EUR from https://api.frankfurter.dev/v2/providers/boz/rates.
- [ ] E0c Unplug the internet (or block the address) and press "Check the bank again": it says the automatic rate is not working, shows the last known rate, and unlocks manual entry. Save a rate by hand; shop prices follow it.
- [ ] E0d Reconnect: after about a minute, the next shop visit starts a background fetch and the visit after that shows the bank rate (two page loads, not one, since customers no longer wait for the bank); manual entry locks again.
- [ ] E0e With the bank working, try PUT /api/exchange-rate by hand: refused with "manual rate is not allowed".
- [ ] E0f Shop: switch to kwacha, leave the page open 15+ minutes; the page asks the server for the rate again (network tab, /api/exchange-rate; the bank itself is only visible in the backend log). The first answer after 10 minutes may still be the old rate and the next one the new rate. All prices on one screen use one rate.
- [ ] E0g Payment page in kwacha: shows "Rate for this payment: $1 = K...", the paid amount and the receipt's rate match.
- [ ] E0h Restart the backend with the bank unreachable: it falls back to the last saved rate from the database.
- [ ] E1 (replaced by E0c) manual rate only while the bank fails. Switch Currency to kwacha: prices equal dollars times the rate.
- [ ] E2 Pay in kwacha; the receipt shows the rate used.
- [ ] E4 Settings survive logging out and in.

## F. Notifications and email
- [ ] F1 A new wig notifies customers who agreed to updates.
- [ ] F2 A new order and a confirmed payment notify the seller.
- [ ] F3 The backend console prints the EMAIL lines (real sending is not built yet).

## G. Phone and design
- [ ] G1 Open the shop on a phone on the same Wi-Fi. Needs: start the shop with `npm run dev -- --host`, and add the phone-visible address (for example http://192.168.1.20:5173) to app.cors-origins, otherwise every request fails on the phone. Check every page at phone width.
- [ ] G2 Buttons: plain text at rest, shadow only when selected. The shop page was checked by Claude on 2026-12-20 (the Short/Medium/Long tabs had outlines; fixed). Still to look at by eye: the master console, the Account page and the seller screens.
- [ ] G3 Slow connection: upload a photo on mobile data and check the error message if it fails.

## H. Safety and housekeeping
- [ ] H1 Restart the backend; everything is still there (data is in MySQL).
- [ ] H2 `git status` shows no `application.properties`, `uploads/` or passwords before every push.
- [ ] H3 Rotate the JWT secret and change the admin password after any accidental exposure.
- [ ] H4 Back up the database (`mysqldump`) before any manual SQL.

## I. Reviews (server)
- [ ] I1 A visitor who has not paid sees "Reviews can be written after you have made a purchase" and no Write button.
- [ ] I2 Guest: buy, seller confirms payment, open Reviews on the same browser: Write a review appears; post one; it shows for everyone (also in a private window).
- [ ] I3 The same purchase cannot review twice: after posting, the form closes and a second attempt is refused.
- [ ] I4 Logged-in customer with a paid order can post; with no paid order cannot.
- [ ] I5 Too short name or text, or over 600 characters: clear error under the button.
- [ ] I6 Seller dashboard, Reviews tab: Hide removes it from the public page; Show brings it back; nothing is deleted.
- [ ] I7 A customer cannot open /api/reviews/manage (403) and a guest with a wrong token cannot post.

## J. Activity log (master console)
- [ ] J1 Stop the internet and press "Check the bank again": a Warning "rate could not be fetched" appears once (not repeated), and the Activity tab shows a badge.
- [ ] J2 Reconnect: an Info "rate is working again" appears.
- [ ] J3 Set a manual rate while the bank is down: an Info line records it.
- [ ] J4 A payment that the provider answers FAILED, or that staff mark failed, appears as Error or Warning.
- [ ] J5 Cause an unexpected server error (for example stop MySQL and open the shop): an Error appears in Activity with the route that failed. (Start MySQL again afterwards.)
- [ ] J6 Mark as seen and Mark everything as seen clear the badge; filters All, Errors, Warnings and Info work.
- [ ] J7 A seller or customer cannot call /api/admin/system-events (403).

## K. Two buyers, one wig (stock guard)
- [ ] K1 Set a wig to stock 1. Open the shop in two browsers (one normal, one private window), put that wig in both carts, get both to the final Place order button, then press it in both as close together as you can. Expect: exactly one order is created; the other shows "Not enough stock for <wig>". Stock ends at 0, never -1.
- [ ] K2 Repeat K1 five times (reset stock to 1 each time). It must never produce two orders.
- [ ] K3 Stock 2, two buyers each want 2: one succeeds, the other is refused with "sold out", stock is 0.
- [ ] K3b Stock 1, someone orders 3: refused with "only 1 left, and you asked for 3. Please lower the quantity", and lowering to 1 works.
- [ ] K4 Stock 3, two buyers want 2 each: one succeeds, stock ends at 1.
- [ ] K5 An order with two wigs where the second is out of stock: the whole order is refused and the first wig's stock is NOT reduced (all or nothing).
- [ ] K6 Cancel a pending order: stock goes up by exactly the ordered quantity, once. Cancelling it again is refused.
- [ ] K7 Hide a wig while someone has it in the cart: checkout says "no longer available".
- [ ] K8 Known limit: a PENDING (unpaid) order keeps its wigs reserved until paid or cancelled. The customer can now cancel it (M3), and the seller can cancel any order to free the stock.

## L. Deleting an account (customers)
Tip: to test the 14 days quickly, run the backend with the environment variable APP_ACCOUNT_DELETION_DAYS set to 0, or back-date the request in MySQL (see the note under L6).
- [ ] L2 Right password: you are logged out and the Log in page says the account is scheduled for deletion, with the date. [screen part checked by Claude 2026-12-18; the server part still needs you]
- [ ] L3 Log in again before the date: the Account page says "Welcome back, your deletion has been cancelled", and your orders, cart and wish list are all still there. [screen part checked by Claude 2026-12-18; the server part still needs you]
- [ ] L4 After a delete request, a second device or browser that was still logged in is signed out on its next action.
- [ ] L5 A customer with an order that is Pending, Paid or Shipped cannot delete ("You still have an order in progress"). After it is delivered or cancelled, deleting works.
- [ ] L6 Wipe after the grace period: request a deletion, then in MySQL run UPDATE users SET deletion_requested_at = NOW() - INTERVAL 15 DAY WHERE email='...'; wait for the hourly job (it also runs 1 minute after the backend starts). Expect: name "Deleted account", email deleted-<id>@deleted.invalid, phone deleted-<id>, cart and wish list empty, no row in subscribers, their review (if any) now says "Former customer", old orders and receipts still open for the seller.
- [ ] L7 The old email and phone number can now be used to create a new account.
- [ ] L8 Logging in with the old email and password after the wipe fails with "No account exists with this email. Check the spelling, or create an account." (the wiped row no longer has that email). [corrected 2026-12-20: it used to say "Wrong email or password"]
- [ ] L9 A seller or master account has no Delete button; calling the endpoint by hand is refused. [screen part checked by Claude 2026-12-18; the server part still needs you]
- [ ] L10 The Activity tab shows "asked to be deleted" and "was wiped" lines (account number only, no names).

## M. Unpaid orders: pay later or cancel
- [ ] M2 Pay now takes you back to the payment page for the same order and amount (and does not make a second order). [screen part checked by Claude 2026-12-18; the server part still needs you]
- [ ] M3 Cancel order asks "Cancel this order?"; Keep it closes the question; Yes, cancel removes the bar, sets the order to Cancelled in Account, and puts the wig stock back (check the stock in the Seller tab). [screen part checked by Claude 2026-12-18; the server part still needs you]
- [ ] M4 Same flow as a guest (not logged in): bar shows, Pay now works, Cancel works. A wrong token cannot cancel (call the guest cancel address by hand). [screen part checked by Claude 2026-12-18; the server part still needs you]
- [ ] M6 After the seller confirms the payment, the bar disappears by itself.
- [ ] M7 Two unpaid orders: cancelling one shows the other.
- [ ] M8 Deleting an account (L5) is possible after the unpaid order is cancelled.
- [ ] M9 The bar fits at phone width and the buttons follow the plain-text style. [screen part checked by Claude 2026-12-18; the server part still needs you]

## N. Order progress meter (Account page)
- [ ] N1 An order that is waiting with no payment started: the line is nearly empty and has no words. [screen part checked by Claude 2026-12-18; the server part still needs you]
- [ ] N2 Start an Airtel or bank payment: the line says "Processing payment". [screen part checked by Claude 2026-12-18; the server part still needs you]
- [ ] N3 The seller presses Confirm payment received: the line fills to the first dot and says only "Payment received". [screen part checked by Claude 2026-12-18; the server part still needs you]
- [ ] N4 The seller presses Mark as shipped: the line fills to the second dot and says "Shipped" with "In transit" under it. [screen part checked by Claude 2026-12-18; the server part still needs you]
- [ ] N5 The seller presses Mark as delivered: the line fills to the last dot and says "Delivered", then "How was it? Write a review" appears (only if you are allowed to review). [screen part checked by Claude 2026-12-18; the server part still needs you]
- [ ] N6 A cancelled order shows "Cancelled" and no line. [screen part checked by Claude 2026-12-18; the server part still needs you]
- [ ] N7 Leave the Account page open while the seller changes the status: within about 30 seconds the line moves by itself.
- [ ] N8 Check on a phone (narrow screen), in light and dark mode: no words cut off at the edges, no sideways scrolling. [screen part checked by Claude 2026-12-18; the server part still needs you]
- [ ] N9 After you write the review, the "Write a review" prompt no longer shows for that order.

## O. "Funny customer" tests (added 2026-12-20)

Claude ran these on the screens with a pretend server (no need to repeat): garbage in saved cart/wishlist/token/pendingOrder; server crashes, dropped connections, HTML or broken JSON instead of data, empty replies, null data, 4 s slow replies on 16 pages as guest and as user; scripts/SQL/emoji/20,000-character text in sign-up, login and checkout; triple-clicking submit; double-clicking Login (one request); script text inside a review shown as plain text; customer opening /seller; absurd cart quantity; blocked account sent to login.
Claude also fuzzed the email/phone/name rules (very long strings run in under 10 ms, no slowdown attack).

Found and fixed (zip `wigstore-hostile-fixes.zip`):
- Negative or overflowing quantity in an order could ADD stock and give a negative total. Now 1 to 1000 per wig, sums checked.
- Double-clicking Pay made several waiting payments for one order. Now the existing one is reused.
- The seller could confirm a payment on a cancelled order (order flipped back to PAID with stock already returned). Now refused.
- A received payment could be marked failed. Now refused.
- No limits on price, name, description, address, notes, length, density, stock. Now limited.
- Phone "+0971234567" slipped past the unique-phone check. Now refused.
- A broken server reply or damaged cart in the browser could blank the whole page. Now handled, with a "Something went wrong" page as the last safety net.

You still need to test on the real server (after installing the zip):
- [ ] O1 Real order with quantity 0, -3 and 5000 (use the browser dev tools or Postman): all refused, stock unchanged.
- [ ] O2 Press "Pay" twice quickly on /pay: only one payment shows in Seller > Waiting.
- [ ] O3 Cancel an order that has a waiting payment (as seller), then try Confirm payment: refused.
- [ ] O4 Create a wig with price 0, price -5, 1000000, empty name, stock -1: each refused with a clear message.
- [ ] O5 Register with phone +0971234567 when 0971234567 exists: refused.
- [ ] O6 By hand only (Postman or curl, not the Wigs screen, which shrinks photos first as C2 expects): upload a .txt renamed to .jpg and a 6 MB file: both refused.
- [ ] O7 Open /seller and /account in two tabs, log out in one, press a button in the other: no crash.
- [ ] O8 Stop the backend while the shop is open and click around: friendly errors, no blank page.

## P. Speed and loading screens (added 2026-12-20)
- [ ] P1 Restart the backend, wait 10 seconds, open the shop: the collection shows in well under a second (not several seconds). If not, F12 > Network and note the slowest request.
- [ ] P2 Open the shop right after a restart with the internet off: pages still open at once using the last saved rate (backend log shows one rate warning, not one per visit).
- [ ] P4 The spinner shows on Reviews and on a receipt while they load (the shop one was checked by Claude).

## Add new tests here as features are built
