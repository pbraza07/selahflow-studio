# v1.3.281 release handoff — Client-card payment actions at the top of Schedule appointments

Release source: v1.3.281

The Schedule appointment dialog shows the selected booking’s payment status and shares the Clients controls for payment email, Cash or Zelle receipt confirmation, and WhatsApp payment details. Stripe verification and manual receipt correction remain available. No migration.

# v1.3.280 release handoff — Appointment payments from Schedule

Release source: v1.3.280

Owners can select a client in Schedule and choose a payment type. They can confirm Cash or Zelle received for the booked amount, verify Stripe card collection, and correct the type of an existing manual receipt with an audit event. No migration.

# v1.3.279 release handoff — Select scheduled sessions from the availability calendar

Release source: v1.3.279

On the public booking page, tapping a daily, weekly or monthly date tile with one available matching scheduled session now selects that exact session card and uses the existing live availability check to advance to review. Multiple or mixed appointment choices remain explicit. Full, failed or mismatched availability cannot advance the booking. No booking or payment is submitted during selection. No migration.

# v1.3.278 release handoff — Automatic recovery of paid membership renewals

Release source: v1.3.278

The renewal worker checks existing Stripe subscriptions for confirmed renewal invoices when local paid access has ended and restores eligible credits using the same ledger as Stripe webhooks. The owner payment check uses the current subscription invoice when available. Recurring memberships waiting for payment show Renewal payment due in the owner view. Cash and Zelle renewals release credits after the business confirms receipt. One-time packages and paused or canceled enrollments are excluded from automatic recovery. No migration.

# v1.3.277 release handoff — Scheduled sessions and waivers in the Service Catalog

Release source: v1.3.277

Owners can manage scheduled sessions and waiver requirements on each service card. The scheduled-only option limits availability to the service’s configured occurrences. Existing session links open the Service Catalog. Clients reuse the current signed waiver when their member ID and email match. No migration.

# v1.3.276 release handoff — Owner check-in for separately booked visits

Release source: v1.3.276

Owners can check in bookings saved outside membership coverage even when the member has exhausted their allowance. Check-in records attendance without deducting credits or altering payment status. No migration.

# v1.3.275 release handoff — Synchronize session deletion with client history

Release source: v1.3.275

Owners can delete individual bookings directly from the client session history. Schedule and client deletion update history and membership balances using the same appointment transaction. Migration 120 preserves referral records when an appointment is deleted.

# v1.3.274 release handoff — Waiver checkbox in Schedule

Release source: v1.3.274

Owners adding customers to a scheduled session can request a private waiver signing link when the service requires a waiver and no signature is on file. Upcoming bookings with a pending waiver require a signature before check-in or completion. No migration.

# v1.3.273 release handoff — Full membership session history

Release source: v1.3.273

Check Membership Status can expand the last five sessions to the full past session history. The initial list and upcoming sessions remain compact. No migration.

# v1.3.272 release handoff — Customer appointment rescheduling

Release source: v1.3.272

Transactional booking emails include a private rescheduling link. Customers can request a link from upcoming sessions in the membership status lookup. Open bookings can move to a compatible available slot without changing prices or approval status. No migration.

# v1.3.271 release handoff — Remove saved test name from booking

Release source: v1.3.271

The public booking form clears the remembered Testing Testing name from browser storage and excludes it from future remembered names. No migration.

# v1.3.270 release handoff — Public booking availability

Release source: v1.3.270

The booking page lists upcoming scheduled sessions at service selection and previews available days for selected services with an assigned team member. The scheduled-session list uses the same conflict and capacity checks as booking and honors explicit starts between regular booking intervals. No migration.

# v1.3.269 release handoff — Overlapping shared team bookings

Release source: v1.3.269

# v1.3.267 release handoff — Base prices on public membership cards

Release source: v1.3.267

The public membership and package cards show the base catalog price. The payment review still shows the processing fee and total due. No migration.

# v1.3.266 release handoff — Returning client booking identity

Release source: v1.3.266

Public booking reuses the verified client ID and existing registration when the saved first/last-name split differs from the booking form. Existing group-session approval and identity checks still apply. No migration.

# v1.3.265 release handoff — Dismiss non-booking owner alerts

Release source: v1.3.265

Owners can dismiss membership request and card update alerts from the bell. Migration 119 stores dismissal on the source record, while approval and payment records remain available.

# v1.3.264 release handoff — Weekly Schedule and client note history

Release source: v1.3.264

Schedule opens in Weekly view and places the Daily, Weekly and Monthly controls above date navigation. Client cards show separate notes with their Eastern timestamps and confirm individual deletions. Migration 118 preserves previously saved notes and their timestamps.

# v1.3.263 release handoff — Private notes on client cards

Release source: v1.3.263

Owners can save and edit a private note directly from each client card. Migration 117 stores the note and its server-generated last saved timestamp, displayed in Eastern time.

# v1.3.262 release handoff — Keep paid credits during a membership pause

Release source: v1.3.262

Pausing stops recurring collection and keeps the existing credit balance usable through the current paid cycle. Bookings, approvals and attendance honor the frozen cutoff and remaining balance. New periods do not issue credits while paused, even if a delayed payment webhook records a receipt. Migration 116 also sets the cutoff for existing paused memberships.

# v1.3.261 release handoff — Pause and resume memberships

Release source: v1.3.261

Owners can suspend recurring memberships from Clients. A pause stops membership credit access and automatic Stripe collection, including automatic retries on existing invoices. Resume restores billing on its existing schedule and membership access for paid periods. Booking history and previously recorded payments are retained.

# v1.3.260 release handoff — Reconcile older attendance debits

Release source: v1.3.260

The covered-attendance repair accounts for legacy ledger entries that predate stored usage periods. A legacy debit counts when both its posting date and its visit fall in the same membership period.

# v1.3.259 release handoff — Use carried credits before renewal

Release source: v1.3.259

Owners can select the number of unused credits to carry. Carried credits cover eligible bookings in the immediately following membership month before renewal. Pending bookings reserve credits, cancellations release them, and check-in records a single debit for the correct month. Booking details suppress payment and renewal copy when a carryover credit applies. Membership cards show period attendance, and migration 113 records provably missing deductions for membership-covered attended bookings with capacity in the matching period.

# v1.3.258 release handoff — Membership credits and attendance

Release source: v1.3.258

Clients displays all-time attendance separately from plan credits and shows which visits were charged. The balance breakdown uses the recorded credit period and includes no-shows, booking debits and differences from the stored balance. Legacy attendance labels count consistently in client history and reports. Weekly-plan attendance posts to the period covering the visit, including late check-ins and prepaid visits recorded early. Manual visit recording rejects a duplicate debit across enrollments.

# v1.3.257 release handoff — Processing fee in the booking selection summary

Release source: v1.3.257

Public booking service cards show base prices. The selection summary beside Continue to available times shows the selected service price plus any processing fee and the resulting total.

# v1.3.256 release handoff — All-method processing fee

Release source: v1.3.256

Payment setup has a business-specific processing fee toggle and editable rate. When enabled, new customer bookings, point-of-sale service sales, product orders, memberships and packages use the same rate across their available payment methods. Product tax uses the configured tax treatment for each item. Existing quoted bookings and existing Stripe subscriptions retain their previously agreed prices. New Stripe subscriptions use the renewal amount authorized at enrollment.

# v1.3.255 release handoff — Stripe membership billing from Clients

Release source: v1.3.255

Stripe subscriptions in the Clients directory expose masked card details, secure customer update emails, default selection, removal of unused cards, and retry for a verified outstanding subscription invoice. Stripe Checkout setup completion updates the subscription default and creates an owner inbox alert. Migration 112 stores completed setup and read status.

# v1.3.254 release handoff — Delete bookings from Clients

Release source: v1.3.254

Clients → View all appointments now offers deletion for individual appointments and booking requests. The action uses the same confirmation and payment safeguards as Schedule. The Clients list refreshes after deletion.

# v1.3.253 release handoff — Delete Schedule bookings in any status

Release source: v1.3.253

Owners can open and delete an individual appointment or unconfirmed request from Schedule, including declined, cancelled and pending requests. Non-attending requests do not occupy seats. The deletion continues to preserve payment records and blocks removal while a card payment is open.

# v1.3.252 — Past Schedule bookings

Release source: v1.3.252

Owners can add clients directly to past session rosters and choose whether to use an eligible current membership session.

Release source: v1.3.251

# v1.3.248 release handoff — Complete, readable Excel exports

Release source: v1.3.248

Client exports now include profile, membership, imported and custom-answer fields as columns. Dark business themes no longer create white text on white worksheets; the writer corrects OOXML element ordering and ZIP dates. Membership-only clients can export individually. Existing appointment, paid-revenue and financial-status downloads use actual XLSX with nested record columns. A shared owner dashboard action exports business clients, histories, memberships/plans/credits, services/sessions/team/questions/time off, products/orders, bookings, reconciled payments, commissions, waivers and enrollments without UI pagination limits. Owner/business isolation and report reset rules remain intact; credentials and binary images are excluded. Download failures are shown inline. No migration or customer-data changes.

Verified production LIVE November 18, 2026 at 9:54:34 AM Eastern via PR #183: merge a3918744151b9e96acfef42dec43403228022ca7, deploy dep-dbuqrbk9v7es738jj3v0. TypeScript and production build passed. The 820-test local run passed 819 with one release-documentation marker failure; the markers were corrected and all six focused export/continuity checks passed on the final source. Independent openpyxl verification confirmed readable cells, leading zeros, numeric values, filters and ZIP integrity. Database and actual route tests cover membership-only IDs, more than 200 products and tenant isolation. Post-LIVE production health/version, booking/payment shells, protected export APIs and invalid invitation checks passed; the initial rolling-deployment smoke encountered the prior version and was rerun successfully after LIVE. No error-level startup entries in the checked window. No real customer records were changed, and signed-in live workbook/physical Excel UI acceptance was not exercised. Staging commit 382fa63725d03676ed9269ee45d55615a8f33f57 is building in dep-dbuqpuhsrm7s73fn1jlg. GitHub workflow 44317612066 remains in progress; native validation passed. Do not claim staging LIVE or final CI success without rechecking. Documentation-only commits may follow.

# v1.3.247 release handoff — Visible, themed item cards

Release source: v1.3.247

Item views now have visible rounded borders, branded top accents and action buttons, tinted headers, separated detail rows, consistent spacing and subtle shadows. Shared styling covers service/session/team/question/coupon cards, record cards, client summaries, membership plans, products, booking selections/approvals, administrator business rows and detail dialogs. Derived outline colors stay visible when a business deliberately chooses matching border/background colors; saved palette values remain unchanged. Header text remains readable across light and dark themes. No migration, API, pricing, booking or permission changes.

Visual QA used the actual service catalog JSX and application CSS with synthetic data: light/red and dark/gold palettes display clear borders and section dividers; card scrollWidth equals clientWidth in full-width and 390px-container previews. The narrow check is a constrained container, not physical-phone emulation. Two new regressions cover matching border/background colors, unchanged saved palettes, visible accents and readable headers across all 20 built-in palettes. Verified LIVE in production November 17, 2026 at 6:15:09 PM Eastern via PR #182: merge 63568444724d48e36fe01712ef6e0c6a960af57b, deploy dep-dbudv3ijnfac73becjg0. Application tree 452cba3c4a1e1ad8f543b32132506ed66c4291f9. All 816 local tests, TypeScript and final production build passed; GitHub workflow 44195857486 passed web/native validation and all 816 tests. Production health/version, booking/payment shells, protected APIs, invalid invitation handling and derived business outline/card CSS delivery checks passed. Live browser inspection verified public service cards with rounded boundaries, branded top accents, detail dividers and no card overflow. No error-level entries in the checked production startup window. No real customer records changed. Final staging revision 9415d054f0f3f3e6e55a9f0bd74566f9477d1866 is still building in deploy dep-dbudqaq39q4c738g0et0; do not claim this final staging revision LIVE until independently verified. The preceding styling revision passed 816 staging tests. Documentation-only commits may follow the production application commit. Authenticated live owner and physical-device acceptance remain manual checks.

# v1.3.246 release handoff — Compact item cards and modal editors

Release source: v1.3.246

Service catalog and team settings use compact, wrapping summary cards. Creation and editing open native dialogs; existing sessions now open their full editor on demand. Shared modal entry points cover questions, blockouts, products, coupons, service enrollments, team access and percentages, team calendar booking/time off, team profiles/notes/photos and platform business/admin/entitlement forms. Client, booking-status, membership, enrollment and waiver record lists use labeled responsive cards with live View details dialogs. Financial report tables retain their report layout. Existing booking/payment APIs, permissions and tenant isolation are unchanged; no migration or customer-data update.

Settings dialogs explicitly preserve drafts on close; Save business settings commits the existing shared settings draft. Save failures remain in the dialog and busy saves prevent closing. Immediate-save forms retain their existing validation and submission actions. Production v1.3.246 verified LIVE November 17, 2026 at 5:35:05 PM Eastern: merge 6a7a2064e8ec2154a1f5d63227f30b9afbf67c86, deploy dep-dbudcb2jnfac73bdgc9g, PR #181. All 814 local tests, TypeScript, production build and GitHub workflow 44189833474 passed. Live health/protected APIs and final card CSS/modal bundle passed. Staging final revision 1a1baa495904d475c2a7b31d51135f97fc3e441f verified LIVE at 5:57:32 PM Eastern in deploy dep-dbud8e9un74c73ep4vd0; all 814 staging tests, build and live smoke/assets checks passed. Local browser visual QA is unavailable because Chromium socket creation is prohibited in this environment; synthetic React interaction tests cover modal opening, draft preservation, focus return, save failure/busy state and refreshed record details. Physical-device and authenticated live UI acceptance remain manual checks.

# v1.3.245 release handoff — Business-name search discovery

Release source: v1.3.245

Public business search titles now lead with Business name | SelahFlow, and descriptions explicitly connect the business to booking on SelahFlow. Visible page copy and safely serialized Organization/WebPage/WebSite structured data identify the public business profile and platform relationship without invented ratings or private records. Active business sitemap, canonical URLs, public crawling, staging noindex and home-screen shortcut metadata are retained. No migration. Google controls indexing and ranking; this does not guarantee search placement or submit a Search Console request.

Verified LIVE November 15, 2026 via PR #180. Production merge 4a754625a997b673c7bf8cc13af9e18e918170c8, deploy dep-dbt4liqjnfac73cvbl00 LIVE 7:16:00 PM Eastern. Staging commit 57339a29ceee23c9f2d56d807a9cb1c1416ec5b3, deploy dep-dbt4g4e1egvs73fd3mpg LIVE 7:17:33 PM Eastern. Identical application tree 70e1deff9b82916eba646a8382497b523253759a. All 811 local and staging tests passed, TypeScript and production builds passed, and GitHub workflow 43778017024 web/native validation passed. Both live environments passed Googlebot-user-agent HTML title/description, canonical, parsed JSON-LD identity, robots and sitemap checks; staging remains noindex and excludes business sitemap entries. Health/version, booking/payment shells, protected APIs and Safari/Chrome home-screen metadata also passed. An initial production health check encountered the old version during rolling deployment; the post-LIVE rerun passed. No error-level entries in checked startup windows. No real customer records changed. Search Console submission, actual Google indexing/ranking and physical phone installation were not verified. Documentation-only commits may follow these application commits.

# v1.3.244 release handoff — Business home-screen shortcuts

Release source: v1.3.244

Public business pages declare a business-specific manifest and Apple home-screen title. Each public shortcut has its own identity and launches the saved business URL rather than the platform homepage. Owner dashboard manifests retain their separate identity and launch route. Public manifest names and colors follow the business. Existing saved shortcuts may need removal and re-adding from the business page. No migration or customer-data change.

Verified LIVE November 15, 2026 via PR #179. Production merge 316793b7e732874f1d4db0fb4582c01e6ba6a280, deploy dep-dbt34f7f3r2c73f1i500 LIVE 5:31:07 PM Eastern. Staging commit 10e48e692e09a217813f67229b39b96a3e0a0795, deploy dep-dbt30soae00c739h7k9g LIVE 5:37:09 PM Eastern. Identical application tree b5ad6126213a6b564038b72e5dd37fa339b1d797. All 810 local and staging tests passed, as did TypeScript, production builds and GitHub workflow 43768855245 web/native validation. Both live environments passed health/version, booking/payment shells and protected API checks. Safari and Chrome user-agent HTTP checks verified exactly one public business manifest link, Arcila Training Apple title, /arcillatrng launch URL and identity, separate /studio/arcillatrng owner launch, unchanged platform homepage shortcut and unknown-business 404. No error-level entries in checked startup windows. Physical iOS/Android installation remains a manual acceptance check; remove the old home-screen shortcut and re-add from the business page. No customer records changed. Documentation-only commits may follow these application commits.

# v1.3.243 release handoff — Past booking waiver follow-up

Release source: v1.3.243

Owners may record ended visits without a signed waiver, including atomic membership-credit attendance. Such bookings retain Waiver pending and queue a private, expiring email signing link after saving. Clients sign the current business waiver using their actual signing date; birth-date, guardian and current-document checks remain enforced. Public, future and team booking waiver requirements remain unchanged. Migration 102 adds scoped hashed invitations and the durable waiver email event; signing is idempotent and does not alter attendance or credits.

Verified LIVE November 13, 2026 via PR #178. Production merge eda443b0ec71147655f34e1e68544bd531c2ce4e, deploy dep-dbrk3bu7bikc73f5kpag LIVE 12:00:27 PM Eastern. Staging commit 98a61d256b9bb6b37c33416d59aa7dd8f4598338, deploy dep-dbrjuebrjlhs73bgogs0 LIVE 12:03:32 PM Eastern. Identical application tree 91b44f37e1a284c0fc5e41bd4b786c3c5839cd77. All 807 local and staging tests passed, as did TypeScript, production builds and GitHub workflow 43466307628 web/native validation. Migration 102 applied in both environments. Both live health/version, booking/payment shells, protected owner APIs, waiver page noindex/no-referrer and invalid-link/cross-origin no-store checks passed. Synthetic tests cover owner-only deferral, durable email processing, link isolation/expiry, identity and guardian validation, duplicate signatures and unchanged credits. No error-level startup entries in checked windows. No real customer booking, email or signature was submitted for testing; live provider delivery and authenticated visual/manual completion remain untested. Existing identities missing birth date require owner correction before signing, without blocking the past booking. Refresh owner pages before retrying. Documentation-only commits may follow these application commits.

# v1.3.242 release handoff — Member answer recovery and owner booking credits

Release source: v1.3.242

Returning-client lookup now carries unambiguous matching answers between separately configured booking and membership questions, including Parent / Parent Name. Current field types and select options remain validated; intentional clears and checkbox consent remain separate. Owner booking summaries and footer reflect eligible membership coverage, selected service/session rules and the past-credit checkbox. Future owner bookings now use server-verified membership pricing; past bookings retain the atomic owner override and exactly-once attendance deduction. Lifetime plan names do not bypass credit limits or covered-service settings. No migration or client-record rewrite.

Verified LIVE November 13, 2026 via PR #177. Production merge 407fc2a27b58f942a11e9a8608de57356c1c8dc4, deploy dep-dbrjm4u7bikc73f4slp0 LIVE 11:32:21 AM Eastern. Staging commit 8e162b5923d26bfb8506ee15f8430a024f517b3b, deploy dep-dbrjh156e07s73btlslg LIVE 11:34:25 AM Eastern. Identical application tree 5bbf2c7512dbc63487f152149833a24b832ef013. Local, GitHub workflow 43461474379 and staging passed all 801 tests; TypeScript and production builds passed, and GitHub native validation passed. Both live health/version, booking/payment shells, protected APIs and invalid invitation checks passed. Production read-only lookup verified that the reported member now receives all four matching booking answers and valid metadata for a zero-price covered-service quote. Tests exercised the actual owner dialog, public/owner booking handler and database credit ledger, including exactly-once past deductions and future coverage without an immediate debit. No real booking, attendance or credit change was submitted for testing; authenticated visual/manual booking completion was not exercised. No error-level entries appeared in checked post-startup windows. Refresh the owner page and reload the client ID before retrying. Documentation-only commits may follow these application commits.

# v1.3.241 release handoff — 24-hour check-in and no-show grace

Release source: v1.3.241

Client check-in now opens 24 elapsed hours before scheduled start and closes 24 hours after start. Lookup includes matching appointments across local calendar-day boundaries and displays their dates. The same server window controls both button availability and check-in authorization. Automatic No-show marking now waits 24 hours from scheduled start, checked every 30 seconds. Existing owner corrections, tenant isolation, idempotent membership deductions and manually recorded attendance remain intact. No migration or retrospective attendance rewrite. The dashboard shortcut, medium business logo and normal tablet sleep changes from v1.3.240 are retained.

Verified LIVE November 12, 2026 via PR #176. Production merge 4b05fc25437a3c23e4f9697f21a8a32a42b78a86, deploy dep-dbqv7uff3r2c73aeuh4g LIVE 12:16:37 PM Eastern. Staging commit 0963518025097a86b4d61bb13fd5ce425c423edc, deploy dep-dbqv41oae00c73bcthg0 LIVE 12:21:02 PM Eastern. Identical application tree ef424238bdcfcc13f9014c33dc9a7540f92996fe. Local and staging 796/796 tests, TypeScript and production build passed; GitHub workflow 43265849397 passed web/native validation with 796 tests. Both live environments passed health/version, booking/payment shells, protected owner/device authorization and deployed 24-hour client instructions; both worker logs confirm the 24-hour grace period with no error-level entries in checked startup windows. Initial staging asset check ran before rollout completed and was rerun against the LIVE release. Public browser inspection confirms the business logo and absence of the screen-wake control; authenticated client actions and physical tablet sleep timing were not manually exercised. No real client attendance, membership credits or consent changed for testing. Existing recorded No-shows remain owner-correctable. Refresh older owner/tablet pages and repeat client lookup to load the new window. Documentation-only commits may follow these application commits.

# v1.3.240 release handoff — Check-in access, logo and normal tablet sleep

Release source: v1.3.240

Owner dashboard header and sidebar now expose an Open check-in page button for the current business. The tablet header displays the business logo at medium size (144 × 104, 112 × 84 on small screens) without cropping, with a name-only fallback when no logo loads. Removed the Keep screen on button, wake-lock requests, fullscreen requests and awake-status message. The tablet follows its normal device screen timeout; existing client privacy reset and attendance rules remain unchanged. No migration.

Verified LIVE November 12, 2026 via PR #175. Production merge e7a0e93efae7050fdcb68e11702e79e8a383606c, deploy dep-dbquvs2jnfac73ddrtb0 LIVE 11:59:22 AM Eastern. Staging commit aac101267a7db885b473ff4672095dc182a47726, deploy dep-dbquse67bikc738cm980 LIVE 12:04:58 PM Eastern. Application tree e48f36bb92a3bb19c44364ebf0575f604d40a608. Local 793/793 tests, TypeScript and build passed; GitHub workflow 43262941277 passed web/native validation. Production health/version, logo delivery, absence of wake/fullscreen requests and owner authentication passed; browser screenshot confirmed medium business logo and no Keep screen on control. Physical tablet sleep timing follows device settings; signed-in owner visual acceptance was not exercised. Refresh already-open pages to unload previous screen-wake behavior. The subsequent v1.3.241 request changes attendance timing while retaining these UI changes.

# v1.3.239 release handoff — Reception tablet check-in

Release source: v1.3.239

Adds /check-in/{businessSlug}, a business-themed large-button reception page. Owners pair the tablet and are signed out; scoped HttpOnly device access can be revoked in Calendar → Tablet check-in & automatic attendance. Clients find today's appointments using normalized email, phone or Member ID. Check-in uses the owner attendance transaction and exactly-once membership ledger, including ordinary nonmembership attendance. Member ID status shows used/remaining credits and upcoming/history with service types. Booking, active products and membership options link to existing branded flows. Current business waiver can be signed again; the new signature replaces current consent while retaining superseded evidence. Existing verified identity/DOB and legal-review requirements apply.

Migration 101 adds scoped devices/grants, automatic attendance audit, waiver supersession and business no-show controls. Automatic no-show is enabled after rollout for sessions starting after activation, with a five-minute grace period from scheduled START and a 30-second worker interval. Owner attendance corrections remain available; eligibility failures require owner review. Midnight/catch-up sessions are handled without marking pre-activation history. Check-in opens 30 minutes before start; late clients see staff. Idle tablet resets at 90 seconds; shared-device booking notifications and remembered identities are disabled. Screen wake/fullscreen uses supported browser capabilities; configure the tablet's own kiosk/display controls for unattended use.

Verified LIVE in production and staging on November 12, 2026 via PR #174. Production merge 4a89c5d0527bf7b9d172fd8d70b342b96c15f9d8, deploy dep-dbqug0h5efls73fg4t3g LIVE 16:25:44 UTC. Staging commit 16dc6155367d9b467d5834b4178b327d765a86dd, deploy dep-dbquc9mk1f9s73fcmkpg LIVE 16:31:29 UTC. Identical application tree 3e99d55fbcd3ac890486b350637f95bc5c37b6fa. GitHub workflow 43256681576 passed web/native validation and 793/793 tests; staging also passed 793/793 tests, TypeScript and production build. Local full suite passed 792/792 before the additional inactivity test, which passed in the final 4/4 UI run; targeted database tests and final build passed. Actual owner/client routes were additionally exercised with synthetic PGlite data for pairing, owner sign-out, cookie flags, tenant isolation, CSRF, appointment denial and revocation. Both live environments passed health/version, booking/payment shells, kiosk business identity/action bundle/theme CSS, noindex/no-store, owner/device authentication, unknown-device and CSRF checks. Migration 101 and the 30-second automatic-attendance worker startup were confirmed in both logs; no error-level startup entries in checked windows. No real clients, attendance, consent or purchases were submitted for QA. Physical-tablet fullscreen/wake behavior and signed-in visual acceptance remain manual checks; local browser screenshot automation is restricted. Documentation-only commits follow the live application commits.

# v1.3.238 release handoff — Product address setup and branded shop navigation

Release source: v1.3.238

Product pickup and billing addresses accept country names/codes and U.S. state names/codes, normalizing United States / Florida to US / FL before Stripe registration checks. Country dropdowns prevent invalid free-text country submission. Checkout setup errors appear inside setup, separate from catalog saves. Business navigation shows Buy products on desktop/mobile only after an active product catalog is confirmed for that business. Shop navigation, cards, buttons, inputs and notices inherit business colors/fonts with readable contrast. Existing tax/consent/commission checks remain required; no live business authorization or tax registration is submitted for QA. No migration.

Verified LIVE in production and staging on November 12, 2026 via PR #173. Production merge cfdc13b2ead503126f228cab5492de02f961c958, deploy dep-dbqtv9p42hec73fepofg LIVE 15:49:49 UTC. Staging commit 3c2c9b7908d4019f20c9bba6c4eef9aea1e97dc2, deploy dep-dbqtqct6e07s73fvp7ng LIVE 15:51:45 UTC. Identical application tree 3ca5211fe6396f52286807bdefe16ad018f1eb56. Local and staging passed 783/783 tests, TypeScript and production builds; GitHub workflow 43249774733 passed web/native validation. Both environments passed health/version, booking/payment shell, protected-owner and invalid-invitation checks; no error-level startup entries in checked windows. Production shop returned HTTP 200 and delivered the new navigation/country controls and theme CSS. Existing public product listing remains present; pickup checkout setup still awaits owner verification and authorization. No actual tax setup, agreement, charge or customer mutation was submitted for QA. Signed-in visual acceptance remains unverified because browser screenshots are blocked by sandbox restrictions. Documentation-only commits follow the live application commits.

# v1.3.237 release handoff — Clients inside bookable sessions

Release source: v1.3.237

Owner daily, weekly and monthly calendars place linked clients inside the matching bookable session, with independently clickable client details and session roster actions. Daily attendees scroll within the session instead of occupying separate overlap columns. Matching requires session occurrence ID, date, staff and start time; unmatched appointments remain visible. Existing capacity, payment and attendance rules are unchanged. No migration or customer record changes.

Verified LIVE in staging and production on November 12, 2026 via PR #172. Staging commit a1c236a9056144674a760d7ffb234456c909794a, deploy dep-dbqtehgn74is739enmg0 LIVE 15:26:42 UTC. Production merge 2b9300899213d2712ff2f98f81262e54975c2da2, deploy dep-dbqtlfh5efls73fekjj0 LIVE 15:28:48 UTC. Identical application tree a100fae7fa21a8c9d958fb4582529e301a04869a. Staging passed 779/779 tests, TypeScript and build. GitHub workflow 43245194659 passed web and native checks. Both environments passed live health/version, booking/payment shells, protected-owner APIs and invalid-invitation checks; no error-level entries in checked startup windows. No customer records changed. Browser screenshot validation was blocked by local sandbox restrictions; signed-in visual acceptance remains unverified. User approved publication/deployment after the initial approval block. Documentation-only commits follow the live application commits.

# v1.3.236 release handoff — Product catalog and client-linked commerce

Release source: v1.3.236

Service catalog now includes products with prices, descriptions, compressed WebP pictures and archive/restore. Services and active products share the package catalog allowance, enforced under the existing owner schedule lock including individual overrides. Public business pages show a product carousel and link to pickup checkout. A client supplies first/last name plus email, phone or Member / Client ID; matching stays business-scoped and ambiguous identities are rejected. Product purchases do not consume membership sessions.

Owners explicitly accept separate product commission/cash collection authorization and confirm business tax responsibility and pickup address. Stripe Tax settings and active local registrations must be verified before checkout opens. Owners choose product tax categories; no tax registrations or legal consent are fabricated. Checkout uses Stripe Tax performance locations and native tax reporting; cash/Zelle tax transactions are recorded only after owner receipt confirmation. First paid product order per client/business carries exactly 10% of product subtotal, excluding tax and with no minimum; subsequent product orders have no commission. Product fees are independent of booking/membership fees. Cash/Zelle fees join existing monthly statements after verified billing authorization. Prices, tax, identities and fees are server-owned; payment notifications are signed and idempotent. Products/order snapshots and client purchase history are retained.

Migration 100 adds product catalog, checkout settings and product orders, and extends the existing commission category. Feature branch feature/product-catalog. Local full regression passed 778/778 tests; final targeted commerce, deletion/retention and webhook setup checks passed 19/19. TypeScript and production build passed. Verified LIVE in staging and production as v1.3.236 on November 12, 2026 via PR #171. Final staging passed 778/778 tests; GitHub web/native checks and both live endpoint/security smoke suites passed. The additional Stripe asynchronous failure webhook event remains outstanding after the update request was canceled; asynchronous success is already enabled. Later release handoffs above identify the current production version. No real purchases, cash receipts, tax registrations or business authorizations have been submitted for QA. See docs/v1.3.236-verification.md.

# v1.3.235 release handoff — Gmail connection monitoring and recovery

Release source: v1.3.235

The shared Gmail sender now verifies authorization in the background every five minutes. Temporary token-service failures use persisted exponential backoff (one to 15 minutes), recover automatically and pause outgoing messages without consuming delivery attempts. Refresh-token rotation is encrypted. Invalid grants or missing sending permission require fresh Google consent; client configuration errors remain distinct and recover after repair. Existing legacy reconnect flags receive one verification. Primary administrator settings show live check/retry timestamps and persistent outage alerts, refresh every minute and offer a protected Check connection now action. Explicit disconnect stops recovery. No inbox access, fallback sender, test message or customer-data changes.

Migration 099 adds private connection-health fields and incident IDs. Workers serialize refresh/reconnect/disconnect with the existing transaction advisory lock. Privacy-safe health heartbeats support an independent conditional notification channel; deployment alone does not create ChatGPT automations or grant device notification permission. Authorization health is not proof of message delivery. Existing ambiguous-send protections and staging recipient restrictions remain.

Verified LIVE in staging and production via PR #170 on November 11, 2026 UTC. Both local and staging suites passed 771/771 tests; TypeScript, production builds, GitHub application/native checks, live endpoint checks and protected Gmail API checks passed. Production authorization heartbeats are healthy with automatic refresh verified. Staging separately reports needs_reconnect and requires Google approval. An independent hourly ChatGPT condition watch was enabled for production. See docs/v1.3.235-verification.md.

# v1.3.234 release handoff — Calendar overlaps and waiver policy terms

Release source: v1.3.234

Daily schedules show every non-canceled booking at its actual start time, including published-session attendees, simultaneous bookings and appointments outside normal hours. Overlaps use separate readable columns with horizontal scrolling; rosters and booking details remain independently selectable. Week/month lists also include all attendees, and bookings for removed team members remain visible.

Updated legacy and category waiver previews begin with numbered recurring-membership billing/cancellation and 24-hour notice/no-show deduction clauses. Participation version 3 requires fresh consent after a new completed legal review is recorded. Previously reviewed versions 1/2 and unmodified category documents retain their exact text, hashes and signatures until explicit activation. No legal review was fabricated or carried forward. No automatic cancellation-notice engine, provider billing change, migration or real client modification.

Verified LIVE in staging and production as v1.3.234 via PR #169 on November 10, 2026 UTC. Local and staging regression passed 764/764 tests; TypeScript, production builds, GitHub web/native validation and live read-only endpoint checks passed. Revised waiver terms require a new completed legal review before activation. Browser restrictions prevented visual/signed-in owner acceptance. See docs/v1.3.234-verification.md and docs/v1.3.234-waiver-amendments.md.

# v1.3.233 release handoff — Past booking membership deduction

Release source: v1.3.233

Owner past booking details default to Use 1 membership session when a Membership / Client ID is entered. The owner can uncheck it for a record-only visit. Saving applies the existing audited current-balance override and records Checked in in the same transaction as the appointment and slot locks. Invalid, exhausted, reserved or ineligible credits roll back the booking. Public/team overrides are rejected; existing attendance and ledger guards prevent duplicate debits. The success view shows the deduction and remaining balance with no separate payment due. Existing visits can use Membership/Packages → Apply to past visit. No migration or bulk historical rewrite.

Verified LIVE in staging and production as v1.3.233 via PR #168. Local and staging suites passed 759/759 tests; TypeScript, production build, GitHub application/native checks and live read-only endpoint checks passed. No real client record changed. The owner browser session did not persist, so the reported existing visit still requires Apply to past visit from a signed-in owner session. See docs/v1.3.233-verification.md.

# v1.3.232 release handoff — Owner booking client ID prefill

Release source: v1.3.232

Owner booking details now accept an optional Membership / Client ID, including past bookings. The existing tenant-scoped lookup restores saved contact information, birth date and valid registration answers. Lookup changes clear previous details; cancellation guards prevent stale responses from populating another client. Confirmation waits for a successful lookup when an ID is supplied; Clear ID restores manual entry. Name/email stay tied to the loaded identity. The server validates explicit IDs against the owner's roster and matching client identity, then retains the ID on the booking; matching names alone cannot override an explicit selection. Existing capacity, waiver, attendance and credit rules remain. No migration. Save errors use the dialog's error callback.

Verified live on staging and production as v1.3.232 via PR #167. Local and staging passed 758/758 tests; TypeScript, production build, GitHub validation and live read-only checks passed. No actual customer booking created for QA. See docs/v1.3.232-verification.md.

# v1.3.231 release handoff — Past booking continuation

Release source: v1.3.231

The owner booking wizard no longer silently requires a five-character reason above the time list. Past booking notes are optional on the details step; submission records an automatic owner audit reason with any supplied note. Choosing a time advances to client details. Continue explains when a time still needs selection, valid selections survive availability refresh, past-mode changes refresh availability and late responses cannot clear an advancing selection. Save errors appear inside the dialog, and steps scroll/focus into view. Existing server owner-only, ended-time, capacity, service and waiver checks remain. No migration.

Verified live on staging and production as v1.3.231 via PR #166. Local and staging passed 753/753 tests. TypeScript, production build, GitHub validation and live read-only checks passed. No real booking submitted for QA. See docs/v1.3.231-verification.md.

# v1.3.230 release handoff — Past booking creation and free membership deletion

Release source: v1.3.230

Owners can explicitly create past session templates and record ordinary past appointments with an audit reason. Owner availability includes ended time slots; public/team overrides remain rejected. Existing capacity, conflicts, service and waiver validation remains.

Migration 098 fixes deletion of memberships and clients with retained $0 Stripe receipts. The old constraint required a membership link even after deletion detached that link, rolling back removal. Zero-total detached receipts are now retained without losing provider replay protection; negative receipts and zero-total booking receipts remain rejected. Both deletion APIs explain the legacy constraint failure clearly. Synthetic tests reproduce the failure before migration and successful deletion afterward. No real client was deleted for QA. Verified live on staging and production as v1.3.230 on 2026-11-06 UTC via PR #165. Local and staging suites passed 750/750 tests; TypeScript, production build, GitHub validation/native checks and read-only live checks passed. Migration 098 applied in both dedicated databases. No real client was deleted for QA. See docs/v1.3.230-verification.md.

# v1.3.229 release handoff — Owner past-session overrides

Release source: v1.3.229

Owners can add a client to a published session that already ended using an explicit past-session checkbox and reason in the calendar roster. Public and team booking cannot use this override; capacity, conflicts, service and waiver rules remain enforced. Membership/Packages now offers Apply to past visit, debiting one current unreserved session for a matching past visit, including before activation or outside the weekly schedule. Existing attendance is retained; unrecorded confirmed/scheduled visits become Checked in or No-show as selected. Audit records include the owner, reason, visit date and current credit period. Duplicate deductions, other tenants, mismatched identities, paid/open-checkout bookings, exhausted credits and ineligible services are rejected. No migration or historical data rewrite.

Verified live on staging and production as v1.3.229 on 2026-11-06 UTC via PR #164. Local and staging suites passed 749/749 tests. GitHub application/native checks, TypeScript, production build and live read-only route checks passed. No real booking or credit change was used for QA. See docs/v1.3.229-verification.md.

# v1.3.228 release handoff — In-app member deletion

Release source: v1.3.228

Delete member now opens an in-app confirmation identifying the selected enrollment. Canceled memberships with used credits can use the same flow. Typed confirmation is normalized, repeated submissions are blocked, errors stay inside the dialog through background refresh, and successful deletion removes the row before refresh. Existing provider identity checks, cancellation, booking retention and accounting retention are unchanged. Regression coverage exercises canceled free membership deletion with used sessions without a new provider mutation.

Verified live on staging and production as v1.3.228 on 2026-11-06 UTC via PR #163. Local and staging suites passed 743/743 tests; GitHub application and native checks, TypeScript, build and live route checks passed. No real member was deleted for testing. See docs/v1.3.228-verification.md.

# v1.3.227 release handoff — Readable membership badges

Release source: v1.3.227

Shared membership badges separate the plan name, unbroken client ID and status into compact lines while preserving business colors, icons and shapes. Enrollment identity columns retain a readable width and scroll horizontally instead of squeezing names and IDs into vertical text. Enrollment dates use labeled rows; history is a single disclosure without a duplicate client name or badge. No business rules or member records change.

Verified live on staging and production as v1.3.227 on 2026-11-06 UTC via PR #162. All 742 tests passed; TypeScript, production build, GitHub validation/native checks and read-only live route checks passed. Staging and production database preflights passed. See docs/v1.3.227-verification.md for deployment evidence and visual QA limits.

# v1.3.226 release handoff — Guided client actions

Release source: v1.3.226

Client offer selection advances to details/payment; time selection advances to booking review. Scheduled-session selection waits for verified availability and shows focused recovery feedback on failure. Back restores selections and entered details. Multi-service selection remains available with a sticky next-action bar. Step transitions, results, payment-return feedback and errors receive focus and scroll into view with reduced-motion support. Membership progress reflects its two actual steps, and active offers provide Book a session. No booking, registration or payment is submitted by a selection alone. Existing consent, waiver, availability, approval and payment checks are preserved.

Verified LIVE November 5, 2026 UTC via PR #161. Final source 9e77cf73328bc21df227e7d9e50480d3d817bb1c and production merge 2359f9f93f963b1eabe7eac2bf80e41cb1995fde share tree 06152ffc8cc1c93f1dae98e72bda6e787bb73a7f. Local and staging suites passed 742/742 tests; GitHub workflow 42129574435 passed web/native checks, TypeScript and builds. Staging dep-dbmh2195efls73d6d08g became LIVE at 23:41:52Z; production dep-dbmh97c9v7es738scuqg at 23:45:17Z. Both health endpoints report 1.3.226; live read-only route/access checks passed. Dedicated database preflights passed with schema CREATE true and zero unowned tables. No error-level entries appeared in the checked final startup window. Staging browser checks verified service selection, Continue focus, no-availability guidance, direct offer-to-details navigation and Back with the retained offer. No booking, purchase, consent acceptance or real customer changes were submitted for QA. Physical-device, real-provider checkout and signed-in owner acceptance were not performed. Main and staging branches are synchronized; documentation-only commits may follow the live application commits. See docs/v1.3.226-verification.md.

# v1.3.225 release handoff — Package validity and client visibility

Release source: v1.3.225

Owners can create one-time packages with a fixed total session count, no weekly cap, and optional validity of 1–3650 days from verified payment; no-expiry packages and existing recurring/weekly memberships remain available. Validity is snapshotted at enrollment; existing paid packages retain their terms when an offer changes. Expiry blocks new covered bookings and credit use without resetting the balance. Additive migration 097 preserves current plans and enrollments.

Hide from clients checkboxes are available for membership/package offers and services. Hidden offers are excluded from public discovery and new public enrollment; hidden services and their sessions are excluded from public booking, business and team catalogs. Server checks reject forged selections. Owner management, existing bookings, members, and verified private membership invitations remain available. Existing visibility defaults are unchanged.

Verified LIVE November 5, 2026 UTC via PR #160. Final source 46d3645aedf593fbaab7f29999cbf645044aa35e and production merge 62c14a7c2cd27b286c165e28b7297ceb18dd880b share tree cfc05d73259e1bb5d969e914971080f954cfb83e. Final local and staging suites passed all 736 tests; GitHub workflow 42113940005 passed web and native checks, TypeScript and builds. Staging dep-dbmfcv9dj70s73c03gcg became LIVE at 21:54:46Z; production dep-dbmfmn3bc2fs73b56k70 at 21:57:28Z. Migration 097 applied in both dedicated databases; preflights passed with schema CREATE true and zero unowned tables. Both health endpoints report 1.3.225 and read-only live smoke checks passed. No error-level entries appeared in the checked final startup window. Main and staging are synchronized; documentation-only commits may follow the application commits. Authenticated hosted editing and real provider purchases were not exercised. No real customer purchase, hiding, or enrollment change was used for QA. See docs/v1.3.225-verification.md.

# v1.3.224 release handoff — Owner membership deletion

Release source: v1.3.224

The owner Delete member confirmation explicitly cancels the linked Stripe subscription immediately, expires unpaid checkout links and removes the enrollment. The server requires the typed DELETE confirmation. Verified completed zero-total checkouts can be deleted even when an earlier webhook failed before saving the subscription ID. Provider account, tenant, checkout, customer and subscription identities are checked before cancellation; pending paid or processing checkouts still require payment reconciliation. Cancellation requests do not create refunds, prorations or final invoices. Existing bookings and required accounting records are retained. Failed provider verification preserves the local enrollment; retries after external cancellation and local rollback are supported. No migration or real member deletion was performed for QA.

Verified LIVE November 5, 2026 UTC via PR #159. Release source aab5e74ebe159b8bbee97ee880da8c77bf8b3bf6 and production merge 0e8672fb7e3dfb65c1a4502bf2a1330dc0e3da89 share tree fb014020751de0aed3b8044907b740522768ebcd. Local regression suite passed 731/731 plus all 3 additional cancellation tests; TypeScript and production build passed. GitHub workflow 42102117734 passed web/native checks; Render staging passed all 734 tests. Staging dep-dbme906c6qcc73ej8ad0 became LIVE at 20:31:34Z; production dep-dbmeff8u01pc73e17dgg at 20:33:44Z. Both health endpoints report 1.3.224, live smoke checks passed, dedicated database preflights passed and no error-level entries appeared in the checked startup windows. Anonymous deletion requests returned 401 and foreign-origin requests 403 in both environments, using a synthetic ID. Main and staging branches are synchronized; documentation-only commits may follow the live application commits. Actual hosted owner deletion and real Stripe cancellation were not exercised; no real member was removed for QA. See docs/v1.3.224-verification.md.

# v1.3.223 release handoff — Free lifetime coupons and activation recovery

Release source: v1.3.223

Implemented: numeric 1/2/3 weekly session choices; free lifetime coupon preset; zero-total package fulfillment and membership renewals; owner Check payment / activation verifies the saved Stripe checkout/invoice using GET calls without creating a charge. Free activations queue an explicit $0 client email and an alert for opted-in owner devices, once per verified receipt. Existing session limits, identity checks, tenant isolation, credits and paid transactions are preserved. Migrations 095/096 allow verified zero-total membership/package receipts and activation alerts; no historical alert backfill.

Production diagnosis November 5, 2026: Before this release, Render was LIVE on v1.3.222 / e5d8724e36a37f3738f81136ad66824627e030bc. Logs at 19:23:00Z and 19:23:14Z show membership webhook failure on stripe_payment_receipts_amount_cents_check, explaining the blocked free activation. The affected live enrollment has not been changed.

Final local validation passed: 728/728 tests, TypeScript and production build. Tests cover free package and membership recovery, zero invoices, renewal, used-credit preservation, replay, wrong tenant/account/identity rejection, queued client emails, owner-device alerts and the actual owner verification button. Synthetic provider/database fixtures only; no real customer charge, email or device alert was used for QA. Verified LIVE November 5, 2026 UTC via PR #158. Release source 05c66b1b9aede7c25991be2a94f5e68920508692 and production merge 7b0b8f5c7e86acde3d404a8a23ec6b60a08a2289 share tree 6373f4849b4b93ee139e1f03e1f727bc2ff543c9. GitHub workflow 42097295878 passed web and native checks. Render staging passed all 728 tests and became LIVE at 20:00:49Z (dep-dbmdqotg1s2s73ami4lg); production became LIVE at 20:04:58Z (dep-dbme20tg1s2s73bstv9g). Migrations 095/096 applied successfully in both dedicated databases. Both live health endpoints report 1.3.223; booking/payment shells, protected owner APIs and invalid-invitation checks passed. Main and staging source branches are synchronized; documentation-only commits may follow the live application commits.

The affected individual membership and actual email/device delivery remain unverified. Automatic approval review rejected a private member-status lookup as requiring separate authorization; it was not retried. The owner can refresh Memberships/Packages and select Check payment / activation to reconcile the saved Stripe transaction without a new charge. See docs/v1.3.223-verification.md.

# v1.3.222 release handoff — Per-member weekly session override

Release source: v1.3.222

Owners can use Override weekly session limit for an individual member in Memberships/Packages. The setting defaults to off and applies only to that member. Enabling it bypasses the weekly session count while preserving paid membership dates, remaining membership-month credits, eligible services, booking capacity and approval rules. Turning it off restores the plan's weekly cap without deleting existing bookings or usage.

The owner-only, tenant-scoped change is validated on the server and serialized with booking changes. Additive migration 094 preserves existing members and payment/usage records. The checkbox saves per member and includes English, Spanish and Portuguese copy.

Verified LIVE November 5, 2026 UTC via PR #157. Release source a9e7df5733ae04945c4db2554f74d3c371abf3c4 and production merge e5d8724e36a37f3738f81136ad66824627e030bc share tree ae06b596d5a952d230a17edfccd1eacfa4ceddef. Local, GitHub workflows 42085056097/42085125121 and Render staging passed all 724 tests, TypeScript and production builds; native checks passed. Staging dep-dbmcnb15efls73c6gc9g became LIVE at 18:45:36Z; production dep-dbmcu2psrm7s73etrm4g at 18:48:25Z. Both health endpoints report 1.3.222; public booking/payment shells and protected API checks passed. The override POST rejects anonymous requests with 401 and foreign origins with 403 in both environments. Migration 094 applied in both dedicated databases, preflights reported schema CREATE true and zero unowned tables, and no error-level startup entries were returned. Browser inspection used actual rendered components with synthetic members, including Portuguese phone layout. No real member override, booking, payment or outgoing message was changed for QA; authenticated hosted owner editing was not manually exercised. See docs/v1.3.222-verification.md. Main and staging source branches are synchronized; documentation-only [skip render] commits may follow the LIVE application commits.

# v1.3.221 release handoff — Daily pending-payment email reminders

Release source: v1.3.221

One consolidated email per business/client/Eastern calendar day reminds clients of eligible unpaid sessions, initial memberships/packages and current outstanding Stripe membership invoices. The daily scan runs after 9:00 AM Eastern and waits at least 24 hours after the payment request/known due event. Each business can pause reminders under Settings → Notifications; enabled by default for existing and future businesses. Existing onsite choices, payment eligibility, approval, membership and commission rules remain in force.

Reminder eligibility is refreshed before delivery. Paid, covered, free, cancelled, declined, removed-service and no-show session quotes are excluded; actual recurring invoice balances are verified read-only with Stripe. Private access links refresh without incrementing manual payment-request counters. Daily uniqueness, atomic claims and provider outcome tracking prevent same-day duplicate sends; uncertain outcomes are not retried that day, and expired prior-day queues are not replayed. Additive migrations 092/093 retain existing data. Staging reminders use allowlist-only delivery protection even for copied historical client records.

Verified LIVE November 5, 2026 UTC via PR #156. Release source ef7684fbf48bfe0ff7f1a6f4364640ba0bcadb71 and production merge e32804b5d7cf9f04c68b79ae56aef546eef460a1 share tree 772c5f2fd5f62ede8c20ed4dde154cbf77ae658e. Local, both GitHub workflows (42036621463 and 42036684314) and Render staging passed all 713 tests, TypeScript and production builds; native checks passed. Staging dep-dbm8atmc6qcc7389ecc0 became LIVE at 13:45:41Z; production dep-dbm8hhks728c73fh5bs0 at 13:48:56Z. Both health endpoints report 1.3.221; live booking/payment shells, protected APIs and invalid private invitations passed read-only checks. Both dedicated database preflights passed with schema CREATE true and zero unowned tables, migrations 092/093 applied, and reminder workers logged their after-09:00 Eastern schedule. No error-level entries appeared in the checked startup windows. Production Gmail reports configured and no reconnection required; a normal payment-link email was submitted at 13:00 UTC. Staging's separate Gmail test connection needs reconnection, so real-provider inbox delivery was not tested. No real customer message or charge was used for QA. See docs/v1.3.221-verification.md. Main and staging source branches are synchronized; documentation-only [skip render] commits may follow the LIVE application commits.

# v1.3.220 release handoff — Booking notifications, mobile bell and Google review emails

Release source: v1.3.220

The client booking form now shows Enable session notifications before a booking is submitted, on all booking steps. Explicit opt-in prepares this device, then the successful booking privately registers its subscription before any checkout redirect. Failed or refused notification setup does not undo a booking; the confirmation keeps retry controls. Acceptance alerts retain the existing secure booking/payment destination and server-side eligibility checks. iPhone/iPad guidance explains Home Screen installation. Opt-in is per booking and device, with English, Spanish and Portuguese copy.

Owner notification controls stay together in the toolbar. The mobile bell is below the menu/backdrop, and the inactive content has an isolated stacking context so controls cannot overlap the menu logo. No database migration or booking/payment/business-rule changes.

Automated client emails include a separate Write a review button using the current business’s saved Google Place ID or exact Google review link. Shared Gmail/Resend HTML and plain text delivery cover booking/approval/payment, membership/package, and registration emails without replacing payment actions. Missing or invalid listing identities omit the review link; owner/staff alerts do not request client reviews.

Verified LIVE November 5, 2026 UTC via PR #155. Release source 4a65e31545545e8495831fa83e0830a7cf394a3d and production merge 188ed44ef6a5da72d4b4b523bab5fbe38b23dc4d share tree 9a7bc7fd0835a89eb72aa6982af80e39ae239749. Local, GitHub workflow 41961091189 and Render staging passed all 700 tests, TypeScript and production builds; native checks passed. Staging dep-dblvch1srm7s73eiimt0 became LIVE at 03:34:18Z; production dep-dblvj43bc2fs73aj64u0 at 03:37:36Z. Both health endpoints report 1.3.220. Live booking/payment shells, push configuration, private booking access and foreign-origin rejection checks passed. Hosted browser checks confirmed the booking opt-in panel and blocked-permission guidance in English and Portuguese; component previews covered mobile menu stacking, responsive controls and email payment/review buttons. All three currently listed businesses have usable exact review destinations. Dedicated database preflights reported schema CREATE true and zero unowned tables; no error-level entries appeared in checked startup windows. No real client message, booking, payment or device subscription was used for QA. Physical-device delivery, real-provider inbox receipt and authenticated hosted owner approval were not tested. See docs/v1.3.220-verification.md. Main and staging source branches are synchronized; documentation-only [skip render] commits may follow the LIVE application commits.

# v1.3.219 release handoff — Device payment alerts and financial layouts

Release source: v1.3.219

Owner dashboard adds a device-notification control beside the bell. Existing device opt-in is reused for session requests and new completed session, membership and service-package payment alerts. Payment alerts are queued from authoritative recorded payment events and isolated by business and opted-in owner device; historical payments are not replayed. Client booking alerts open the private booking status page, which offers the existing payment action after acceptance and rechecks payment eligibility. Booking device subscriptions support separate opt-in/out per device.

Financial stage summaries and revenue summaries use aligned tables, with readable amounts, scrollable transaction details and separate activity cards. Shared metric styles prevent numbers and words from being compressed into narrow columns. Existing booking, payment, membership, commission and access rules remain in effect. Additive migrations 090/091 support payment delivery and multiple booking devices.

Verified LIVE November 5, 2026 UTC via PR #154. Final source 9cfa846c34363c73b8b86c3067723884c53766f4 and production merge a96694a8945ee534b7626e4b0359733df292d7ba share application tree 8c082239c1e13372b92a17cf9d230835d6dd8e28. Final GitHub workflow 41954175295 and Render staging passed all 695 tests, TypeScript and production builds; native checks passed. Final staging dep-dblue6qs2dac7397qv5g LIVE at 02:38:36Z; production dep-dbluokfb9u1s7387nkq0 LIVE at 02:41:06Z. Both health endpoints report 1.3.219, push configuration is ready, and booking/payment shells, protected APIs, invalid invitations and foreign-origin rejection passed. Migrations 090/091 applied to dedicated staging/production databases with schema CREATE true and zero unowned tables. Browser checks verified financial layouts at desktop/tablet/phone widths, long Portuguese text and large amounts, plus final deployed client-page spacing and shared menu sizing. The staging-only test origin fixture was corrected before release; subsequent visual checks corrected page-margin specificity and mobile menu compression. See docs/v1.3.219-verification.md. No real customer payment or outgoing message was used for QA; physical-device receipt and authenticated hosted acceptance remain untested. Main and staging source branches are synchronized; documentation-only skip commits may follow the LIVE application commits.

# v1.3.218 release handoff — Responsive owner workspace and shared layouts

Release source: v1.3.218

Shared layout improvements cover translated text, narrow screens, scrollable tables, modal sizing, focus indicators and owner navigation. Direct Bookable sessions, Team management and Payment setup destinations open the existing settings panels; all original destinations and unsaved-settings protection remain. Dashboard metrics open related lists, schedule or date-filtered reports. Pending requests precede quick actions. Owner booking, appointment details and session roster receive focus containment and restoration. Settings failures retain drafts and show a persistent inline error. No API, authorization, database, payment, commission, booking or email rule changes. Verified LIVE in staging and production.

Verified LIVE November 4, 2026 UTC via PR #153. Final source `b98e73cf150d1643471a7d580095a0bdaf84f0a0` and production merge `99c8bb0bfa24801f0e3a41481c736bcdf9ac5a0f` share tested tree `98511ba9fdc06f27c7ed1b65effbca8a0931aec7`. Staging `dep-dblq3adg8ees73fqfij0` LIVE 21:41:01Z; production `dep-dblqd7vb9u1s73dnbqpg` LIVE 21:43:42Z. Both health endpoints report 1.3.218. Exact final source passed all 681 local tests, TypeScript and production build; GitHub CI run `41915964182` passed web/native checks; final Render staging passed 681 tests with zero failures and its build. Public booking/payment shells, protected API HTTP 401 checks and invalid-invitation/no-store checks passed in both environments. No error-level entries returned in the checked final startup windows. Browser checks cover actual owner, team, admin and customer components with synthetic records, long text, 40-row tables, empty states, translated layouts, phone/tablet/desktop widths, focus handling and retained form drafts. Hosted public pages loaded without observed application-origin console errors. No real records, charges, messages or business settings were changed for QA. Authenticated hosted private-role acceptance, physical devices, actual browser zoom and live provider transactions were not exercised. See `docs/v1.3.218-verification.md` for scope and limits. Documentation-only [skip render] commits may follow the LIVE application SHA.

# v1.3.217 release handoff — App-wide interface languages

Release source: v1.3.217

Shared root navigation adds US English, Spain Spanish and Brazil Portuguese flag controls at the top right on every app page. Language persists on the visitor device and across tabs. Same-origin, on-demand static catalogs cover more than 6,000 interface strings per language, including forms, owner/team/admin navigation, dynamic status messages and dialogs. Translations are prepared offline with Argos-compatible models, with curated interface/financial vocabulary and protected numbers, brands and interpolation slots. No page text, client record or private dashboard content is sent to an external translation service. Only display text and accessible labels change; input/option values, URLs, IDs, financial records and API authorization remain canonical. Saved custom business content without an interface-catalog match, PDFs, outgoing emails, native apps and external provider pages retain their original language. English source remains the canonical text. No migration, provider account or environment change. Automated interaction tests include actual React reconciliation, dynamic nodes, protected/editable text, controlled forms and restoration. Verified LIVE in staging and production.

Verified LIVE November 4, 2026 UTC via PR #152, merge 3ce415090f439fdb01110a7ffd874bfda85bbec8. Final source e7b4d58f6c58687b46c0cd87ca9ec5ae87d6433b and the production merge share application tree 9a5a726d722953282202ec9544590670746cfc93. GitHub workflow 41900825121 and final staging passed all 676 tests, TypeScript and production builds; native checks passed. Staging dep-dblop0mk1f9s73enfh20 LIVE 20:03:38Z; production dep-dblovts9v7es73bos7m0 LIVE 20:07:33Z. Both public health endpoints verified 1.3.217. Exact deployed Spanish and Portuguese catalog bytes match the tested files (6,217 entries each). Public browser checks verified flag placement, Spanish and Portuguese translations, page navigation/reload persistence, form labels, polished public copy and English restoration; no application-origin browser errors were observed. Read-only public booking/payment shells, protected APIs and invalid-invitation/no-store checks passed. No error-level entries returned in the checked final startup windows. Local TypeScript/build and focused interaction checks passed, including NODE_ENV=production. Earlier full local checks exposed two markup-only expectations; those were corrected. Earlier staging attempts exposed React act helpers being absent under production NODE_ENV; tests now select the test runtime before importing React. Final CI and staging runs have zero failures. No real customer records, outgoing messages, charges or business-setting changes were created for QA. Signed-in private-workspace and physical-device visual acceptance were not performed; shared interactions are covered by actual React/DOM fixture tests. Translation packs were machine-prepared and curated for principal terms/public copy; every sentence has not received human language review. Unknown custom content, PDFs, transactional emails, native apps and external provider pages retain their original language.

# v1.3.216 release handoff — Recurring memberships and one-time service packages

Release source: v1.3.216

The shared Membership/Packages tab offers a payment-type selector when creating an offer. Memberships retain recurring billing; service packages charge once for a fixed total session allowance with no automatic renewal or monthly reset. Package credits remain until used. Owner forms, customer checkout, invitations and receipts explain the selected payment terms. Existing offers remain memberships.

Migration 089 adds plan/enrollment billing types, snapshots enrollment terms and prevents converting enrolled offers between payment types. Package checkout uses a one-time payment, does not save recurring authorization or create a subscription, and activates credits only after verified payment or existing manual-payment confirmation. Repeated payment events remain idempotent; full refunds deactivate package access. Existing first-time commission and tenant-isolation policies remain in force. No real customer transactions are created for QA. Verified LIVE November 4, 2026 UTC via PR #151, merge 6fe3039a827df17f957b02c54291652547f8a7ef. Final source ec97c831c33757ea28daa1a97804998058d141ab and merge share application tree 484de7c67eb8ff4b2ea80996f83640d36cf89485. Final local, GitHub and staging suites passed all 668 tests; TypeScript/build passed, and GitHub workflow 41749512258 passed native checks. Initial local/hosted runs exposed outdated test fixtures, link labels and release markers; corrected runs passed. Staging dep-dbl81g5hnmic73e4ao3g LIVE 01:06:28Z; production dep-dbl8afk9v7es73cdv030 LIVE 01:08:53Z. Migration 089 applied in both dedicated databases with schema CREATE true and zero unowned tables. Both public health endpoints verified 1.3.216; booking/payment shells, protected APIs, invalid invitations and foreign-origin rejection passed. Existing public offers retain membership billing. No error-level entries returned in checked startup windows. Signed-in browser, physical-device and real-provider payment acceptance were not performed; isolated payment fixtures cover commissions on/off, duplicate events, refunds and credit exhaustion. No real customer charges, emails or enrollments were created for QA.

# v1.3.215 release handoff — Membership sessions column order

Release source: v1.3.215

Member enrollments now orders columns Customer / Member ID, Sessions used, Payment status / actions, Plan. Complete cells and sorting values move together, preserving all actions and counters. Payment-control spacing follows column three. Applies to all businesses; presentation only, no migration or data changes. Local validation passed: 666 tests, TypeScript, production build, and AST comparison confirming only header/data cell reorder. User approved publishing and deployment. Hosted staging and production verification pending.

# v1.3.214 release handoff — New session editor modal

Release source: v1.3.214

Create session immediately opens the new numbered draft in a native modal with all existing session fields and Save business settings. Closing retains the draft, saving retains existing validation and persists all pending settings, and failed saves keep the editor open with an error. Native modal focus/inert behavior and scroll restoration avoid scrolling to the last session. Shared owner flow applies to all businesses; plan limits and publishing rules unchanged. No migration or business-data changes. Validation and deployment pending.

# v1.3.213 release handoff — Membership payment column order

Release source: v1.3.213

Member enrollments now orders columns Customer / Member ID, Payment status / actions, Plan, Sessions used. Both headers and complete row cells move together, retaining sorting, payment controls, counters and renewal form behavior. Shared owner component applies to all businesses. Presentation only; no migration, business-setting, membership or payment changes. Verified LIVE November 3, 2026 via PR #148, merge 0b42419b8380acd61bed15fb40c29eabfd4df3dc. Source a70984a34936e2df6eef6767369f90716480b305 and merge share tree 021adb57e2f04ba58dfd6bfaf25e30a191f4b1b9. Staging dep-dbl3ll3l550s73eeho00 LIVE 20:02:00Z; production dep-dbl3sn7b9u1s73ehn83g LIVE 20:06:36Z. GitHub workflow 41706876103 and staging passed all 661 tests, TypeScript and builds; native checks passed. Local TypeScript/build and two continuity tests passed; AST comparison verified complete header and row cell contents only reordered. Both environments serve health version 1.3.213 and compiled membership column order and column-two CSS were verified. Public booking/payment shells and protected API smoke passed (anonymous GET/POST 401, foreign-origin POST 403, no-store). No error-level entries returned in checked startup windows. No live customer data, emails, charges or business settings changed for QA. Signed-in browser visual and physical-device acceptance were not performed.

# v1.3.212 release handoff — Shared private service slots

Release source: v1.3.212

Service catalog has an explicit same-time team-sharing option. Same service, start and duration can share one team member up to the existing business-wide service slot limit. Availability and atomic confirmation use the same policy; different services, staggered starts, scheduled groups, buffers and blocked time remain protected. Existing exclusive slot records remain intact and compatible records are recognized. Cancellation reopens capacity and no-show attendance corrections recheck capacity. Pending approvals reserve no seat. Migration 088 enables only Arcila Training (arcillatrng) Private Session, preserving its current six-slot limit and all other business settings; other businesses default off and can opt in deliberately. No payment, commission or credit rule changes. Verified LIVE November 3, 2026 via PR #147, merge b76fd8221e6bd5c91e3cd9120ad5252328fc6732. Final source 3b424f4093c52be52fd9f4d076280d8d4b63e8cb and application tree cebe175fa4a59d00a5d619054eb179fe0aa3d389 match the production merge. Staging dep-dbl335qtnucc73fsh5a0 became LIVE at 19:26:42Z; production dep-dbl3bo2vcj2c73a80c20 became LIVE at 19:30:43Z. GitHub workflow 41700743406 and corrected staging passed all 661 tests, TypeScript/build; GitHub native checks passed. Local full run initially passed 660/661 with one documentation-marker failure, corrected and separately verified; final six focused/continuity checks and local typecheck/build passed. Initial staging dep-dbl2vjuk1f9s73ec23ug stopped on that same documentation-only failure before deployment. Final full GitHub/staging runs have zero failures.

Migration 088 applied in both dedicated databases, with schema CREATE true and zero unowned tables. Staging's older Arcila catalog limit is one; the migration intentionally preserved it while enabling the policy flag. Production's current limit remains six, with only Private Session opted in. Read-only production availability verifies November 5 at 9:00 AM now open with 5/6 remaining (previously hidden), while staggered 9:30 AM remains blocked; November 4 and 6 also returned correct capacity. Both actual public health endpoints serve 1.3.212. Public booking/payment shells and protected API smoke passed, including owner membership GET/POST 401 and foreign-origin POST 403 with no-store. No error-level entries returned in checked final startup windows. No real customer booking, email or payment was created for QA. The requested Arcila policy activation is the only business-setting change; existing slot locks, bookings, payments and other tenant settings are preserved. Signed-in owner visual and physical-device acceptance were not performed.

# v1.3.211 release handoff — Membership payment request counters

Memberships shows Payment requests and Emails submitted beneath each member’s payment actions. Counts derive from retained business-scoped invitation records, including existing history. Payment requests counts owner-queued invitations, including failed/not-configured requests; Emails submitted counts confirmed provider acceptance, not inbox delivery. Latest invitation status remains visible. Zero is shown before the first request. Automatic delivery attempts do not increase counts. Stable request IDs survive uncertain browser retries and deduplicate the same send without creating another invitation. New explicit sends after a confirmed response remain separate requests. No schema migration, payment or membership-credit change. Optional staging Stripe preparation has a 30-second process timeout so a sandbox preparation stall cannot block web startup; required migration/snapshot failures remain blocking. Source v1.3.211. Verified LIVE November 3, 2026 via PR #146, merge 96cba5cd07117c2094b083adedacae185d69c183. Final staging dep-dbl1im59fdbs73ck8bug is LIVE on source 1f898f14df3a9024cfcb80880031fcacec50c499; production dep-dbl1pjks728c739br1f0 is LIVE on that merge. Their application trees match e2cefbe5d849a9f35528f5782eb743c591b1ee57. All 657 corrected-source GitHub and staging tests passed, with TypeScript/build and native checks (workflow 41684321705). Fourteen focused membership/counter tests, startup timeout regression and version continuity tests passed locally; local TypeScript/build passed. Full local-suite success is not claimed. Both environments passed public versioned 1.3.211 smoke and membership API anonymous POST rejection (401/private no-store) and foreign-origin POST rejection (403); anonymous membership GET also rejected with 401. Dedicated database preflights reported schema CREATE true and zero unowned tables; no error-level entries returned in checked final startup windows. Initial staging deployment reported live while its public endpoint remained on 1.3.210 during stalled sandbox preparation. Corrected final startup reached Next.js and public health confirmed 1.3.211. No schema migration, real customer payment, outgoing message or saved business setting was changed for QA. Signed-in owner visual, physical-device and real-provider email acceptance were not performed. QA uses synthetic database/component fixtures and protected-route smoke; no real customer email or charge is used for QA.

# v1.3.210 release handoff — Email appointment payment links

Owner appointment actions now include Email payment link beside Pay on Site, shared by the calendar table, appointment details and roster. A review dialog shows the saved client email and amount before the owner explicitly sends. The action queues one branded transactional email containing the private payment page; it does not send SMS, create a Stripe checkout, charge a card or mark the booking paid. Existing client booking messages show provider delivery status. Complete Stripe onboarding is required. Sending explicitly permits online payment for that appointment, including an onsite-only/team-created appointment, without changing catalog settings or removing an existing onsite option. Existing first-time commissions, waivers, pricing and payment verification apply when the client pays.

Owner-only, business-scoped server checks reject stale recipient/amount, unapproved, cancelled, already paid, covered/free bookings and open phone card collections. Stable request IDs avoid duplicate queueing after timeouts. Unknown/processing email outcomes require checking delivery before another request; submitted emails have a one-minute resend cooldown. Valid private links are reused and expired links renewed. The worker suppresses stale requests after recorded cash/card payment, coverage, cancellation, recipient or amount changes. No schema migration. Source v1.3.210. Verified LIVE November 3, 2026 via PR #145, merge eb709bc993ae1ed46760504b91f8f69efe0850ae. Final staging dep-dbl03o43a9gc73fc5p8g is LIVE on source 6dec113e33fb1209005c5d517bee8d8b59d68429; production dep-dbl0ehks728c7399br60 is LIVE on that merge. Their application trees match 30def35c16e6807a3f08e439cf0b141c3846a24e. All 653 local, GitHub and final staging tests passed, with TypeScript/build and GitHub native checks (workflow 41667376504). Seven focused email database/component/API tests passed separately, including exhausted-retry recovery. Production build/startup passed. Both environments passed versioned 1.3.210 live smoke and payment-email anonymous POST rejection (401/private no-store) and foreign-origin POST rejection (403). Dedicated database preflights reported schema CREATE true and zero unowned tables; no error-level startup entries returned in checked windows. No schema migration or real customer, financial transaction, outgoing email/SMS or saved business setting was changed for QA. Signed-in owner visual, physical-device and real-provider email acceptance were not performed. QA uses synthetic database/component fixtures and protected-route smoke; no real customer email or charge is authorized for QA. Signed-in visual, physical-device and real-provider email acceptance are not claimed.

# v1.3.209 release handoff — Email and phone evidence for first-time commissions

Adds business-scoped normalized email OR phone as corroborating first-time commission evidence, alongside the existing verified Client ID/identity, normalized full name and nonconflicting known birth dates. US/international phone formatting and email case/space differences are normalized conservatively; provider-specific email aliases are not guessed. Different names sharing family contacts and conflicting known birth dates remain separate. Ambiguous same-name/contact records with multiple known birthdays require identity clarification before a new first-time payment. This is matching evidence, not email/SMS ownership verification or automatic profile merging.

Additive migration 087 creates salted-hash contact evidence, commission-only identity links and indexed retained-source lookups. Linked eligibility survives subsequent contact edits and deletion of the original source, without storing readable contacts in the added financial evidence. Existing retained profiles/booking identities/membership records support historical checks; contact information deleted before this feature cannot be reconstructed. Sorted contact/identity locks and active-claim checks protect competing alternative IDs across online, onsite and cash flows. Booking and membership eligibility remain independent; returning/pre-activation client exclusions, cash consent, administrator switches, existing quoted/collected fees, provider settlement and refunds stay unchanged. No retrospective charges or automatic customer merges. Source v1.3.209. Verified LIVE November 3, 2026 via PR #144, merge da20cb2ebe48f2b88f42c118ae1dac6f7eedc4c4. Staging dep-dbks3vui0phs73b5amvg is LIVE on final source 1de98efe43cb361fd17a39af24270e5751d9dbdc; production dep-dbksa6ss728c7392gdcg is LIVE on that merge. Their application trees match f32374d494244a135cd26eda5284539b68ef3cf3. All 646 local, GitHub and staging tests passed, along with TypeScript/build and GitHub native checks (workflow 41625835240). Nine new contact-evidence tests passed; the existing first-time commission tests passed separately as well. Production build/startup passed. Migration 087 applied in both dedicated databases; preflights reported schema CREATE true and zero unowned tables. Both environments passed versioned 1.3.209 live smoke, private commission/billing anonymous GET rejection (401/no-store), and foreign-origin POST rejection (403). No error-level startup entries returned in checked windows. Matching, alias persistence, ambiguity and provider interactions were verified with isolated fixtures, not live customer charges. Signed-in owner visual, physical-device and real-provider transaction acceptance were not performed. No real customer, financial transaction, outgoing message or saved business setting was changed for QA.

# v1.3.208 release handoff — Owner-reviewed team cancellation requests

Team calendar lets signed-in members request cancellation of an assigned open appointment with a reason. Requests leave customer records, appointments, reserved capacity, payments and credits unchanged. Owner Overview/Calendar has a dedicated cancellation inbox with Approve/Decline, decision history and shared notification-bell alerts. Team members see pending/approved/declined status. Only owner authorization can decide; team sessions cannot approve or delete customers.

Additive migration 086 stores business-scoped requests and decision audit. Duplicate pending requests and repeated approvals are idempotent. Approval rechecks the appointment snapshot, rejects changed/closed appointments and unreconciled open Checkout/Terminal attempts, then uses the existing atomic cancellation workflow to release slots and retain history. No automatic refund or used-membership-credit reversal; owner confirmation explains this. Decline preserves the appointment. Source v1.3.208. Verified LIVE November 2, 2026 (Eastern) via PR #143, merge 04caed08a3c407a15c6c1ad11f133a8c5b29ecf4. Staging dep-dbkkfic9v7es73ejt1j0 is LIVE on source 8369cfad29f797bd8c4e5872f8dff04fc8a69c50; production dep-dbkklf3bc2fs73fvvvbg is LIVE on that merge. Their application trees match b86da92666df60c3812a544da0305b82f4e4f14b. All 637 local, GitHub and staging tests passed, with TypeScript/build and GitHub native checks (workflow 41566774110). A separate final 12-test cancellation/deletion run passed. Production build and startup passed. Migration 086 applied in both dedicated databases; preflights reported schema CREATE true and zero unowned tables. Both environments passed versioned 1.3.208 live smoke checks, anonymous cancellation GET rejection (401/private no-store) and cross-origin POST rejection (403). No error-level startup entries returned in checked windows. UI behavior and real-session permissions were verified with isolated database/component fixtures; signed-in live owner/team visual and physical-device acceptance were not performed. No live appointment, customer, payment, outgoing message or business setting was changed for QA. Permanent owner client deletion also removes associated cancellation-request details. No customer, financial or settings data is changed for QA.

# v1.3.207 release handoff — Financial report date presets and custom calendars

Financial reports now includes Today, This week (Sunday–Saturday), This month, rolling Past 6 months, Year to date and All time, plus a Custom date range dropdown with native From/Through calendars, validation and Apply/Cancel. Shows exact inclusive period boundaries in Eastern time. Presets use the current Eastern date, independent of calendar navigation. Month subtraction clamps to the target month’s final day.

One date predicate filters paid sales/memberships, appointments, projections, detail dialogs, exports and the submitted/approved/pending/paid pipeline consistently. Appointments use scheduled dates; paid records use payment dates as before. Regular paid-revenue export follows the chosen period; the pre-reset backup still exports every available paid record and reset remains explicitly all dates. No migration or financial record changes. Verified LIVE November 2, 2026 through PR #142, merge 655460537b5b26f63c88c81b8feea26bfc729dcb. Staging dep-dbkgagk9v7es73c0k3n0 is LIVE on final source 305bd50f15a437c8097b8d3baef6860f1b85b3f7; production dep-dbkgg9eq1p3s73blbjkg is LIVE on that merge. Their application trees match ebcf935f4304151242c75b6ae1715aa389572e36. All 629 local, GitHub and staging tests passed, along with TypeScript/build and GitHub native checks (workflow 41531587441). Production build and startup passed. Both environments passed versioned 1.3.207 health/booking/payment-shell/protected-API/invalid-invitation smoke checks and served the report calendar stylesheet. Owner and platform commission routes rejected anonymous reads with 401/private no-store. Dedicated database startup preflights reported schema CREATE true and zero unowned tables. No error-level startup logs returned in checked windows. No migration, real financial record, charge, outgoing message or saved business setting was changed for QA. Signed-in owner visual acceptance and physical-device checks were not performed.

# v1.3.206 release handoff — Service commission accounting by business and team

Adds a dedicated Platform administration → Commission tracking section and owner reporting under Settings → Team logins & workspace fees → Transactions & balances. Read-only reports show service receipts, first-time platform fees collected net of fee refunds, cash commission liabilities, pending quotes and explicit zero/no-fee transactions, grouped by business and team member with 100-row pagination and complete date-range totals. Owner reports derive business scope from authentication; platform financial reports require primary administrator authorization. No commission is activated, collected or repeated by viewing reports.

Additive migration 085 creates durable paid-service accounting snapshots for bookings and unlinked cash service receipts, preserving business/owner, primary team assignment, original service amount, payment reference and commission claim link across reassignment and source deletion. Linked cash is recorded once through its booking. Reconstructs only retained receipts; missing assignment/amount/payment time is explicitly labeled. Retained commission claims with missing sources remain visible in an owner/unassigned bucket. Service snapshots exclude client names/contact/identity tokens. Existing first-time eligibility, administrator switches, minimum/cap, cash consent, refunds and provider reconciliation stay unchanged; no retrospective fees are generated.

The team service ledger allocates the actual recorded SelahFlow fee across service lines once, conserves cents and shows the saved owner share less that business cost. Member remainder and saved percentage bases are unchanged. Original service values and saved owner splits are shown; customer refunds and Stripe processing costs are excluded from displayed split arithmetic. Fee refunds reconcile dynamically. Verified LIVE November 2, 2026 through PR #141, merge 555949aafd533d275a6404cd31bca0fa1a2772fe. Staging dep-dbkfr1psrm7s738bfbpg is LIVE on final source 4c283a88ccb4e1d073fe1611c7489c11c1c487e5; production dep-dbkg71ivcj2c738t9otg is LIVE on that merge. GitHub workflow 41526732611 and staging passed the complete suite, TypeScript/build and GitHub native checks. Local isolated accounting tests passed; overlapping local full-suite processes terminated before completion, so full local success is not claimed. Migration 085 applied successfully in both dedicated databases with schema CREATE true and zero unowned tables. Both environments passed versioned health 1.3.206 and standard booking/payment/protected-API smoke checks. Staging owner and platform commission report routes rejected anonymous reads with 401/private no-store. No real charge or outgoing message was created for QA; signed-in real-receipt acceptance was not exercised.

# v1.3.205 release handoff — Organized team access, fees and earnings

Settings → Team logins & workspace fees now contains three ordered sections: Logins & workspace fees; Service percentages; Transactions & balances. Removes the separate top-level percentage category. Access/session permissions and recurring workspace pricing stay together per member, followed by percentage configuration and a dedicated financial ledger view. The full-width workspace uses responsive section buttons, clearer headings and wider member cards. Existing rates, receipts, subscriptions, permissions and financial APIs are unchanged; no migration or business-data changes. Verified LIVE November 2, 2026 via PR #140, merge fe196ac219b403214a9905a73c159d29baa6acfa. Staging dep-dbkfdb5g1s2s73fbfklg is LIVE on source a2496780d68d8917a4a1b650f743ad36864e88b7; production dep-dbkfkknavr4c73b3ne20 is LIVE on that merge. Application trees match fb9c5a874bd4daf73fd930703b0a3151acf70fa0. All 614 local, GitHub and staging tests, TypeScript and builds passed; GitHub native checks passed in workflow 41522286441. Both environments passed versioned live smoke checks and staging served organized team navigation CSS. No error-level entries returned in checked startup windows. No migration or live business/payment changes for QA. Signed-in owner visual and physical-device acceptance were not performed.

# v1.3.204 release handoff — Team service percentages and transaction buckets

Settings → Team service percentages sets each saved member’s default owner share (0–100%, default 0%) and per-service overrides. Migration 084 records one line per newly executed booking service at Checked in/Completed, using primary booking staff and saved discounted price, excluding tax/tips. Membership-covered/free bookings have a zero base. Saved payment lines allocate multi-service totals; legacy unitemized bookings explicitly use equal allocation with exact-cent conservation. Snapshots retain staff, service, price and percentage across policy edits, reassignment and source deletion. Cancellation/no-show voids the entry; corrections reuse the original snapshot. No historical backfill. Non-calendar day/week/month/year enrollments and unlinked retail/cash sales are outside this appointment ledger.

Owner-only dated buckets show service value, owner share, received and outstanding/credit, with individual transaction/payment details and former members retained. Record payment received is an explicit manual receipt with reference and audit, not an automatic debit or transfer; it is idempotent and tenant-scoped. Voiding an already settled entry exposes a member credit. No employee/customer card is charged by migration, policy editing or ledger accrual. Workspace subscriptions and platform commissions remain separate. Verified LIVE November 2, 2026. PR #139 merged as 2bcba557be45e7ff9c3a956fa394554d477b06d3. Staging deploy dep-dbkf0difngtc73f3m2fg is LIVE on final feature source feea41c252cc8d3999f5fa7f870704ca87cbd587; production dep-dbkf6e8ae00c7380tb4g is LIVE on that merge. Their application files are identical; the merge also preserves the concurrent v1.3.203 documentation handoff. Local validation passed 611 full-suite tests plus one separately run rendered-UI interaction test (612 total). Final GitHub workflow 41518085725 passed all 612 tests, TypeScript, production build and native source/prebuild/export checks (web 125526691870; native 125526692042). Staging passed its own 612 tests, typecheck and build; production build passed.

Migration 084 applied in staging at 20:30:25Z and production at 20:33:41Z. Both actual database preflights confirmed the dedicated environment database/user, schema CREATE true and zero unowned tables. Both live environments passed versioned health 1.3.204, public booking/payment shells, protected owner APIs and invalid-invitation/no-store checks. The new owner percentage API rejects anonymous reads/writes (401) and foreign-origin writes (403), with private no-store responses. New settings CSS is live. Production Google verification and populated sitemap, and staging empty sitemap, remain verified. No error-level startup entries returned in the checked windows. Browser visual acceptance was unavailable locally because Chromium is absent; rendered React interactions passed. Signed-in owner visual acceptance and actual team payment receipt were not exercised live. No real payment, client record, business setting or outgoing message was changed for QA. Documentation-only skip-render commits may follow the deployed application SHAs without a rebuild.

# v1.3.203 release handoff — Team-created sessions and optional workspace subscriptions

Team workspace → My calendar → Create a bookable session publishes sessions under the signed-in member’s assigned services. Saved sessions appear in the owner calendar/public booking, count once per template/series toward the business package allowance and use normal client approval, capacity, waiver, payment and membership attendance rules. Session creation itself never consumes client credits. Transactions recheck account access, permissions, package overrides, scheduling conflicts and time off. Team-created sessions advance a revision so stale owner settings cannot erase them.

Business settings → Team logins & workspace fees → each saved login controls session creation and free/paid workspace access. Existing accounts stay free; session creation defaults on. Optional weekly/monthly/yearly USD fees are charged directly to the business’s existing verified Stripe account after the team member explicitly authorizes recurring Checkout. No subscription is started by changing an owner setting or deploying the migration. Paid access follows verified online invoices; pending/failed payments, renewal, cancellation, refunds/disputes/fraud holds and retries are reconciled. Employee billing uses its own ledger, separate from customer memberships and first-customer commissions. Disabling a login or removing a team member stops future renewals; archiving a business requires resolving workspace contracts first. Changing its email stops old billing and requires fresh consent. Switching to free stops future charges without refunding prior payments. Stripe tax is not automatically enabled by this feature.

Additive migration 083 adds default-free workspace policy, payment references and audit tables; preserves existing records. Verified LIVE in production and staging on November 2, 2026. PR #138 merged as 979d6de21669975fd6b87d89d984a81d4b006a5a. Production dep-dbkeij2vcj2c73bpg050 reached LIVE at 2:51:21 p.m. EST; final staging dep-dbkef50duchc73b450rg reached LIVE at 2:53:32 p.m. EST on final feature source 1bbc5b386b0e96a5b7e26c5a71fed5979b7a6441. Their application/source tree is identical: e4cac3836c30df961b40f8f7a77aa48b5e498e27. All 606 final local and GitHub tests, TypeScript, production build and native source/prebuild/export checks passed (workflow 41512356187; web 125507142455; native 125507142767). Staging passed its own 606 tests, typecheck and build. An older public-booking test harness omitted the newly imported real removal helper; it was corrected and the final suite passed. Obsolete staging builds were canceled in the existing authenticated Render dashboard because the connector has no cancel operation.

Migration 083 applied successfully in staging at 2:33:41 p.m. EST and production at 2:51:18 p.m. EST. Both live environments passed versioned health 1.3.203, public booking/payment shells, protected API and invalid-invitation/no-store smoke checks. New team/owner billing and session routes reject anonymous and foreign-origin writes; private reads use no-store/noindex, and the Connect webhook rejects unsigned input. Shared control CSS and rendered free/unpaid/active-paid, owner-price and session controls were verified. No error-level entries returned in the checked startup windows. Actual signed-in owner/team visual, physical-device and live employee Checkout/recurring-charge acceptance were not performed; isolated database/API/provider-stub and rendered-component checks cover those paths.

The existing SelahFlow LLC production Connect endpoint we_1UTjvl3btxSEZmvTRMc6CG0l remains enabled at the same URL/API version. Its original ten events are preserved; charge.dispute.created and radar.early_fraud_warning.created were added and verified (12 total). No employee/customer subscription, charge, consent, booking or outgoing message was generated for QA. Existing accounts remain free until an owner configures a price and the employee authorizes recurring payment. Automatic tax is not enabled. A separate authorized v1.3.204 rollout subsequently advanced staging to feea41c252cc8d3999f5fa7f870704ca87cbd587; preserve that work and verify its latest deploy separately rather than resetting staging to v1.3.203. No real employee/customer charge, subscription, consent, booking or outgoing message is created for QA. Live signed-in/physical-device acceptance is not claimed.

# v1.3.202 release handoff — Membership badges below client names

Client directory cards, client profiles, calendar appointment tables, membership member rows and membership history now place the badge on its own line directly beneath the client name, before contact details. One shared responsive layout preserves badge design, status, ID and wrapping for long names. Plan/type previews are unchanged. Applies across businesses; no data or payment changes.

Verified LIVE November 2, 2026. PR #137 merged as a8817e799832fe78ca879672ec3edee255645ef4; production deploy dep-dbkaqafavr4c73d03f70 and staging dep-dbkao2utlv9c73fbo05g are LIVE at v1.3.202. Staging deployed final feature source d2b45723ac9fbfef5ee82754fe8bd8edd6a4e817; its tree 692551f36c921f3346d7867bcc8a155345f1179f is identical to the production merge. Final local and GitHub workflow 41471355325 (web 125365457788; native 125365458267) passed all 597 tests, TypeScript and build; staging passed its own 597 tests, TypeScript and build. Native checks cover source/prebuild/exports, not a signed phone installation. An initial README release-marker test failure was corrected before final validation.

Both live environments pass versioned health, public booking/payment shells, protected API and invalid-invitation/no-store checks. Live CSS verifies the shared vertical name/badge layout with left alignment and wrapping. Search metadata, verification tag, canonical links, production sitemap/robots and staging noindex/empty sitemap remain verified. No error-level entries returned in the checked startup windows. Signed-in visual workspace/physical-phone acceptance is not claimed: the QA browser reaches sign-in. No actual customer booking, approval, consent, payment, email or business record is created or changed for QA. No migration, environment, hosting-plan or financial changes. Staging autoDeploy stays off; documentation-only [skip render] commits may follow without a rebuild.

# v1.3.201 release handoff — Public search discovery and accurate booking-software keywords

Replaces the unsupported AI-receptionist search headline with accurate online booking, appointment scheduling, class booking, client/team and membership management content. Public platform pages get unique titles, descriptions, production canonical URLs and sharing metadata; the existing Google Search Console verification tag is preserved. The concise benefits table stays intact, with additional server-rendered topic explanations in expandable help sections. Public active business landing pages receive descriptions from their own public business fields and location, without customer/registration data. Organization, WebSite and WebApplication structured data identify SelahFlow and the Selah Flow name variant without invented ratings or awards.

Publishes dynamic /sitemap.xml and /robots.txt. Sitemap entries follow the marketplace’s existing active-business publication rule and include public platform pages; reserved/private routes and malformed slugs are excluded. Staging returns an empty sitemap and disallows crawling, preserving its global noindex. Private/account/payment routes get noindex response headers; authentication and all booking/payment paths are unchanged. This is website preparation for discovery, not a claim of Google indexing or ranking. No Search Console sitemap submission or account action is claimed. No migration or business record edits are needed.

Verified before the v1.3.202 rollout: PR #135 merged as b0ebb66ee0ac55bb26632d8727e37896301c8fb7. Production dep-dbkahsvavr4c73cvlfkg and staging dep-dbkaic5g1s2s739q0bc0 both reached LIVE at v1.3.201. Final local/GitHub workflow 41468194398 passed 597 tests, TypeScript, production build and native checks. Live public titles, descriptions, canonical links, Google verification, structured data and the unchanged 57 benefits checkboxes passed; production sitemap contained 10 public URLs and staging sitemap contained none. Versioned health, public booking/payment and protected-API smoke checks passed in both environments. No Google account action or Search Console submission is claimed. These changes remain present in v1.3.202. No real client registration, booking, approval, signature, card authorization, charge or outgoing message is created for QA.

# v1.3.200 verified LIVE in production and staging — Assigned team and owner approvals

PR #132 merged as 46e6306bafe61fcf830cc2eff2458f1d82d195b5. Production deploy dep-dbj9fp2vcj2c73epk0bg is LIVE (October 31, 2026, 9:39:19 p.m. EDT). Final feature source 661d805f3fb3b299e3ba158b0eb6c83e7ada318f / tree 270a628d3f83e5f4749ad54ef52f415668ffcc34 passed all 592 local and GitHub tests, TypeScript, production build and native checks (workflow 41261491362; web 124715500379; native 124715500583). Native checks validate source/prebuild/exports, not a signed phone installation.

Staging became active again during this task, so its existing source was safely fast-forwarded without changing hosting plans, environment variables or billing settings. Its first build exposed a test-only origin fallback mismatch: the fixture ignored RENDER_EXTERNAL_URL when APP_URL was unset. PR #133 fixes only that fixture, preserving the application security check and version; merge 6dac1030c4dfa64d3891120780f8d025953a3c59. All 592 final-head tests, TypeScript, build and native checks passed again on 166689880c48e5538be5be58e345e810b3a135b1 (workflow 41262704837; web 124719048832; native 124719048658), including a focused local check with APP_URL unset. Staging deploy dep-dbj9lj0473hc739phm8g is LIVE October 31 at 10:00:36 p.m. EDT on that source; its own full 592 tests, typecheck and build passed. Deployed production/staging application files are identical; their source difference is the test fixture. v1.3.200 requires no migration. Staging also caught up with the previously approved additive migrations 081 and 082, applied at 10:00:19 p.m. EDT; no business was enrolled or retrospectively charged.

Both environments passed versioned health 1.3.200, public booking/payment shells, protected API and invalid-invitation/no-store smoke checks. Owner/team review reads and approval/edit writes reject anonymous/foreign-origin requests, and invalid review tokens are rejected. No error-level entries were returned in the checked final startup windows. Signed-in owner/team physical/browser acceptance and real client approval, edits, payment or email delivery were not exercised live; isolated database/API and rendered-component checks cover those paths. No actual customer request, legal record, consent, charge or outgoing message was created or changed for QA.

Every active signed-in team workspace can approve, decline or correct pending bookings assigned to that primary team member, independently of notification routing. Owners retain every pending request. Workspace → Bookings & approvals and the owner's approval inbox share the same decision; the first decision wins, with current assignment, team access and reviewed details rechecked inside the calendar transaction. Service-level Require approval, capacity, waivers, saved quotes, membership eligibility, audit and verified-payment requirements remain enforced. Legacy delegated bearer links keep their existing scope and revocation rules.

This verification supersedes v1.3.200 pending notes and earlier staging billing-suspension notes below. Staging autoDeploy remains off. Documentation-only commits may follow the deployed app SHAs without a rebuild.

# v1.3.200 release handoff — Assigned team and owner booking approvals

Every signed-in team member can review pending bookings assigned to their own staff ID in Workspace → Bookings & approvals, even when approval notifications are disabled or routed elsewhere. Owners retain every pending request on their dashboard. Service-level Require approval continues to decide which new bookings need review; existing confirmed appointments are preserved. Settings now distinguish notification routing from approval permissions. Legacy bearer review links keep their explicitly delegated scope and current-setting/revocation checks.

Workspace GET, approve/decline and customer-detail editing are scoped to the authenticated team account, active business and current primary booking assignment. Account disable/password rotation, tenant/peer isolation, saved prices, waivers, capacity and payment-after-approval protections remain enforced. Calendar approval revalidates pending status, assignment and the reviewed snapshot inside the transaction, with current team access checked and locked; the first owner/team decision wins. Declines conditionally recheck staff/account authorization. Original submission/edit audit and reviewer identity remain retained. No migration or business setting change is required.

Local/GitHub validation and production rollout pending. No real client request is created, edited, approved or declined, and no payment or outgoing message is generated for QA. Staging remains suspended by Render billing and is not changed.

# v1.3.199 verified LIVE — Onsite cash and owner-selected commission collection dates

PR #131 merged as fb7258bc4a67cd9581ea2d4cdfce31ae470f6bd8. Production deploy dep-dbj8psp5efls73dpqcf0 is LIVE at 2026-11-01T00:52:57.618793Z. Migration 082_cash_collection_schedule.sql applied at 00:52:42.761152487Z. Final source 35a299fa00b3c4f72ee8f65a9ad30d547eee245e / tree 86d653a1a621b6b772d69aae8c0b10652f56ed13 passed all 589 GitHub tests, TypeScript, production build and native checks (workflow 41257952730; web 124705033817; native 124705033715). Local full regression passed 587 tests before the final two standalone UI tests; the final 12-test rendering/interaction group, affected cash/API tests, TypeScript and production build passed. Initial fixture identity and old component-harness failures were corrected before final checks.

Production versioned smoke passed for health 1.3.199, public booking/payment shells, protected APIs and invalid-invitation/no-store behavior. New team cash GET and owner commission GET reject anonymous access with 401/no-store. Team booking/membership cash, owner appointment/membership cash and owner schedule POSTs reject anonymous requests with 401 and foreign origins with 403. Migration succeeded and no error-level startup entries were returned in the checked rollout window. Signed-in owner/team visual acceptance, real cash confirmation, owner card/date authorization, invoice/card collection and physical-device acceptance were not exercised. No real customer/payment/consent or outgoing message was created for QA.

Owner controls: appointment → Pay on Site → Pay cash; Memberships → pending offline member → Pay cash. Team controls: My clients → select an assigned visit → onsite cash payment / pending offline membership for that client. Payment setup shows the separate service/membership cash commission balances and itemized statements. Automatic collection requires the actual owner's signed card-storage/billing authorization and verified card. Collection-date changes require a separate explicit owner agreement; month end means after the calendar month closes, or day 1–31 of the following month (shorter months clamp). Prepared statements/retries retain their schedule. No business was enrolled or retrospectively charged by the migration.

Staging is confirmed suspended by Render billing, autoDeploy off; it was not resumed or claimed updated. This verification supersedes pending v1.3.199 notes below. Documentation-only commits may follow the deployed application SHA without rebuilding.

# v1.3.199 release handoff — Confirm onsite cash and select commission collection date

Owners can confirm cash from Pay on Site and pending offline memberships; team members can confirm received cash for assigned appointments and initial offline memberships of their assigned clients. Saved amounts, business/assignment scope, approval/waiver checks and paid/active-card safeguards are enforced on the server. Confirmers are retained in payment events. Cash recording atomically adds any eligible first-service or first-membership commission to the existing separate ledger; repeats, renewals and membership-covered bookings retain existing exclusions. No card is charged when recording cash.

Payment setup shows recent unbilled cash items and itemized monthly statements, with a Pay outstanding balance action on failed/open invoices. After signing the existing card authorization and verifying a billing card, the actual owner can separately agree to month-end collection (from the first day after the month closes) or day 1–31 of the following month; shorter months clamp to the last day. New statements freeze their collection date; existing prepared statements and retries retain their schedule. Schedule changes have a durable owner authorization snapshot. Calendar periods and due dates use America/New_York. Migration 082 is additive and preserves existing first-of-next-month collection; no existing business is enrolled or charged by migration.

Local/GitHub validation and production rollout pending. No real payment, owner consent, client record or outgoing message is created for QA. Staging remains suspended by Render billing and is not changed.

# v1.3.198 verified LIVE — Onsite payment actions

PR #130 merged as 02940bc0d2b1f6c42f66b169fcc70b25f7c48ec9. Production deploy dep-dbj8dprm8hqs73fifskg is LIVE (2026-11-01T00:27:10.739512Z). Final source 0440db826878dc726c11c5d26c5e98d425832398 passed all 582 tests, TypeScript, production build and native checks (workflow 41256129550; web 124699561446; native 124699561262). Local full tests/type/build also passed. The final test-only Web Push fixture pads an ECDH scalar to its required 32-byte width to remove a random fixture failure; production push validation is unchanged. No migration.

Production versioned smoke checks passed for health (1.3.198), public booking/payment shells, protected APIs and invalid-invitation/no-store behavior. Onsite API anonymous GET and check/checkout/cancel writes reject with 401; foreign-origin checkout rejects with 403. Live /onsite/setup browser verification confirms the browser-card instructions and signed-app prerequisites. No startup errors were returned in the checked deploy window. Anonymous owner-page bundle probing redirects to login by design; signed-in owner UI, actual card collection, physical-phone installation and NFC acceptance were not exercised. No real customer checkout, charge, record, consent or outgoing message was created for QA.

Owners now use Pay on Site → Pay by card in browser for secure Stripe Checkout. Check payment shows busy feedback, a checked time and actionable Checkout/Terminal/cash status. The native app link is explicitly limited to a signed installed phone app; native distribution/device activation remains pending. Staging remains suspended by Render billing and was not changed. This verification supersedes pending v1.3.198 notes below. Documentation-only commits may follow the deployed application SHA without rebuilding.

# v1.3.198 release handoff — Working onsite payment actions and browser card checkout

Fixes the no-action onsite modal: Open SelahFlow Pay was an installed-phone-only URL while the native app has not been distributed; Check payment reported not_started without explaining that no collection existed. Owners can now choose Pay by card in browser to open secure Stripe Checkout for the saved approved appointment, including onsite-only services. The client completes card-not-present checkout; browser NFC / Tap to Pay is not claimed. Native phone launching remains available under explicit installed-app requirements, with desktop/failure guidance. No native signing, distribution or device activation is performed.

The shared Checkout core retains authoritative owner/tenant scope, saved amount, service payment policy, approval/waiver checks, first-customer commissions, open-checkout reuse, processing-payment exclusion and verified receipts. The public entry point still requires a private token and cannot accept an injected owner flag. Browser collection requires an authenticated owner and valid origin. Check payment now checks both Checkout and Terminal, recognizes previously recorded cash, displays progress and a checked time, and reports actionable unpaid/processing/expired states. Only verified unpaid checkout expiry allows subsequent cash settlement; cancelled Terminal and current financial history stay retained. No card charge is created merely by Check payment.

Focused database/API/component tests pass. Full local validation, final GitHub checks and production rollout are pending. No migration is needed; the v1.3.197 monthly cash commission features are preserved. Staging remains suspended by Render billing. No real customer checkout, payment, client record or outgoing message is generated for QA. Physical-phone installation and NFC acceptance remain separate prerequisites.

Release source: v1.3.211.

# v1.3.197 verified LIVE in production — Monthly cash commission billing and concise benefits

PR #128 delivered monthly cash commission billing (merge b2e61092757be5d22d9fdd51be4920fdf524de07); PR #129 finalized description wrapping and recovery after interrupted local verification writes (merge 33d7d4c5ca5a66be927cd9327941a56308ce1524). Production deploy dep-dbj7mhdg1s2s73fn3jq0 is LIVE at 2026-10-31T23:37:14.741321Z. All 572 final-head tests, TypeScript, production build and native checks passed on a48dcbf8ed62c2ff7003d9b7e75844e75cf7c589 (web 124689354673, native 124689354503). Local targeted billing, real membership route, fault-injection, benefits rendering, type and build checks also passed. Migration 081 applied on production at 23:21:41.453975668Z during v1.3.196; v1.3.197 adds no migration.

Production versioned health, public booking/payment shells, protected owner APIs and invalid-invitation/no-store checks passed. The commission billing endpoint rejects anonymous reads (401/no-store) and foreign-origin setup writes (403). Business benefits and pricing each render 19 expandable benefits and 57 inclusion checkboxes. Live desktop browser verified payment-benefit expansion, green checkboxes and corrected wrapping: at a 1363px viewport, the document is 1348px wide; the description is 650px wide with scrollWidth 650px and 88px height. An initial native-summary locator mismatch was resolved with the visible text control. Physical-phone and signed-in owner billing visual acceptance were not exercised. No error-level startup entries or cash commission worker warnings were returned in the checked final startup window.

Billing is implemented and opt-in, not automatically enabled for existing businesses. Owners must use Business settings → Payment setup → Monthly cash commission billing (or /settings/commissions), read/sign the explicit card-storage and monthly collection authorization, and complete Stripe setup; existing administrator commission conditions still control eligibility. Automatic Stripe reminders/retry emails depend on Stripe settings. No real card authorization, provider invoice collection, charge, owner consent, customer booking or outgoing email was created for QA; live financial collection is not claimed tested. Test-provider and database fixtures cover the financial flow, failed balances, once-per-identity/type rules, tenant isolation and recovery. Cash recording must identify the client; linked appointment settlement also checks the booking identity/amount. No retrospective cash-record sweep is performed.

Staging remains suspended by Render billing and was not resumed, reconfigured or claimed updated. Production verification supersedes earlier v1.3.196/v1.3.197 pending notes below. Documentation-only commits may follow the deployed application SHA without a rebuild.

# v1.3.197 release handoff — Benefits explanation wrapping

Corrects the global table nowrap rule so expanded benefit explanations wrap within the benefit column instead of clipping across plan columns. Includes the monthly cash billing and comparison-table features from v1.3.196. Also makes Stripe verification recover safely from an interrupted local card-activation or paid-statement write. Fee calculations, schema, prices and limits are unchanged. Local build, final GitHub checks and live visual acceptance are pending; v1.3.196 is deployed in production and migration 081 applied successfully. The previous live check caught this clipping before final handoff. Staging remains suspended by Render billing. No real owner authorization, invoice or payment is created for QA.

Release source: v1.3.197.

# v1.3.196 release handoff — Monthly cash commission billing and concise benefit tables

Release source: v1.3.196.

Adds opt-in monthly automatic billing for eligible cash booking and manually confirmed offline initial membership commissions. Preserves the existing 10% or $5 minimum fee, first-booking / first-membership separation, legacy-client exclusions, and administrator activation. The owner must sign a separate versioned authorization and verify a billing card in Stripe Checkout; merchant connection or package subscription is never treated as cash-billing consent. Support administrators cannot sign for owners. No business is automatically enrolled or retrospectively charged.

A durable monthly ledger and invoices provide itemized owner statements, payment-failure status and a Pay outstanding balance link to the same verified Stripe invoice. Calendar months use America/New_York; a five-minute worker catches up after downtime. Invoice totals, ownership and provider payment states are verified; idempotent provider keys and frozen statements protect retry paths. Balances below $0.50 carry forward. Stripe invoice automatic collection/retries apply after finalization. Cash service sales under enabled conditions require a verified client ID; appointment payments also support linked booking settlement; retail and taxes are excluded. Offline initial membership payments accrue before credits activate; renewals do not create another commission. Accounting survives operational client deletion.

Business benefits and pricing now use a concise comparison table with read-only inclusion checkboxes, real plan limits and individual expandable explanations, including payment integration across bookings, services and memberships. Existing package prices and limits are unchanged.

Migration 081 is additive and opt-in; existing card commissions retain their collection method. Local validation, final GitHub checks and production rollout are in progress. Staging runtime deployment remains blocked by Render billing suspension. Real card authorization, charges and outgoing invoices are not generated for QA; these require an actual owner agreement. Billing UI: Business settings → Payment setup, or /settings/commissions. Platform invoice events reuse /api/platform-billing/webhook and STRIPE_PLATFORM_WEBHOOK_SECRET; worker polling also reconciles saved setup sessions and invoices. Automatic Stripe reminder/retry email settings remain controlled in Stripe.

## Release source: v1.3.195 — Concise booking client ID instructions

Deployment verification pending. The booking client ID box uses two short instructions and omits ID-generation details.

## Release source: v1.3.194 — Clickable marketplace business logos

Verified LIVE on staging and production. Marketplace logos open their business landing pages, including image fallbacks. All 560 tests, TypeScript, builds, GitHub checks, live endpoint checks and actual staging/production logo clicks passed. See AGENTS.md for deployment evidence and testing limits.

## Release source: v1.3.193 — Marketplace-backed customer category buttons

Verified LIVE on staging and production. All 560 local/staging tests, TypeScript, builds, GitHub checks, category API checks and public browser verification passed. See AGENTS.md for exact deployment evidence and testing limits. Customer category buttons show only categories represented by current marketplace businesses.

## Release source: v1.3.192 — Membership offers before Google reviews

Verified LIVE on staging and production. All 558 local/staging tests, TypeScript, builds, GitHub checks, live endpoint checks and public membership ordering inspection passed. See AGENTS.md for exact deployment evidence and third-party/phone testing limits. Customer membership offers and registration always precede the business Google gallery/reviews on desktop and phones.

## Release source: v1.3.191 — Organized platform administrator workspace

Verified LIVE on staging and production. All 558 local/staging tests, TypeScript, final builds, GitHub and live endpoint checks passed. See AGENTS.md for deployment evidence and authenticated-browser limits. Clear sections, task-focused overview, desktop sidebar and phone section selector preserve all existing administrator tools and permissions.

## Release source: v1.3.190 — Package payment fix, team sharing and workspace approvals

Verified LIVE on staging and production. All 553 final local/staging tests, TypeScript, builds, GitHub and endpoint checks passed; see AGENTS.md for exact evidence and live-testing limits. Package checkout explicitly uses standard Stripe Billing to avoid the account-default Managed Payments tax-code error. Public profiles gain a top Share page button; private workspaces gain an in-page booking review panel under the welcome area. Reviewer permissions remain controlled by the business owner.

## Release source: v1.3.189 — Account choices and modern business agreements

Verified LIVE on staging and production. Google/Google Workspace or email/password → business details → read and sign agreement → separate Make payment. Selected package price/benefits are displayed; paid access still requires verified payment and primary approval. All 549 tests, TypeScript, builds, GitHub checks and live endpoint checks passed. See AGENTS.md for deployment evidence and real-account/payment testing limitations.

## Release source: v1.3.188 — Owner usability and responsive layout

Verified LIVE on staging and production. All 538 final local and staging tests, TypeScript, builds, GitHub checks and live endpoint checks passed. See AGENTS.md for exact deployment evidence and browser-testing limitations.

## Release source: v1.3.187 — Owner session-full checkbox

Deployment verification pending.

## Release source: v1.3.186 — verification pending

Paid business onboarding now enforces signed agreement → Stripe-hosted package payment → primary approval → functional business page and owner dashboard. Free onboarding requires the signed agreement and approval without a card. Provider-verified paid invoices, not redirect URLs, control paid readiness.

Assigned team members also receive a private workspace bell confirmation for each appointment on their own calendar, with client/service/date/time details and per-member read state.

## Release source: v1.3.185 — verified LIVE

Team profile name URLs and circular crop controls, team onsite-only confirmations, ten-year recurrence, header sharing, signed registration agreements and Stripe package subscriptions. All 527 final local, GitHub and staging tests passed. Production deployment dep-dbiesjnavr4c73blpq3g is LIVE; see AGENTS.md for verified deployment details and remaining native distribution/legal/tax setup limits.

## Release source: v1.3.184

Clients without a birth date receive initials plus a business-specific sequence starting at 1001. Birth-date-based and existing IDs remain supported; booking, membership and owner client creation share the allocator.

## Release source: v1.3.178

Business settings → Important URLs provides current business navigation links with Open and Copy controls.

## Release source: v1.3.177

Email-only team sign-in, temporary password 123456 with mandatory replacement, and owner-branded team pages.

## Release source: v1.3.176 — Team member workspaces

Owners create separate team logins in Settings → Team logins. Team members manage their own profile, private client photos/notes, appointment calendar and time off; shared pages offer public profiles and booking availability. Package limits and administrator overrides still govern the saved staff roster. See AGENTS.md for deployment verification and testing limits.

# v1.3.175 release handoff — Service description and location discovery

Registration requires a public service description (1–600 characters), editable through Business details or Branding and synchronized with the canonical businesses.description used in Discover. Search matches business name and service-description words case/accent-insensitively. Migration 070 fills only empty legacy descriptions from existing business story/industry, and adds an isolated Google location cache. City matching uses verified Google city, owner-entered city and city parsed from full owner addresses; address display prefers verified Google details. The background location worker refreshes selected Place IDs daily, checks every five minutes, expires Google-derived addresses after 30 days, and falls back to owner data if Google is unavailable. It never guesses locations from business names or runs a provider lookup per search. No booking, payment or signature data changes. All 470 tests, typecheck, build and final GitHub validation 40901084624 passed. PR #107 merged as eda071ea172a2b56687da5ff0fbd900a07c8924a. Final staging 0dce445c4d3aadc9fcf80a8106967015899ce8e8 / dep-dbhm9tjbc2fs73es42dg and production dep-dbhme6h5efls7392h25g verified LIVE. Migration 070 applied in both environments. Staging was verified before production promotion. Live registration DOM requires the 600-character description; server rejection checks created no real account. Production keyword/city searches, unknown-city exclusion and saved-address compatibility passed. Arcila matches Google's Lutz city and its owner-saved Wesley Chapel city. Production refreshed two selected Google locations; staging has no server-side Places key and uses owner-location fallback. Capstone's legacy street-in-city value is preserved as an address but is not treated as a city; profiles without valid city data still need owner completion. Both environments passed health/version and commission protection smoke checks; no error-level entries in checked rollout windows. Physical-device and private owner-browser saves were not performed. Screenshot: docs/screenshots/services-location-form-v1.3.175.jpg. No real customer booking, charge, signature or outgoing test message was created.



# v1.3.174 release handoff — Soft business-logo presentation

Business logos use consistent light neutral gradient panels, rounded image edges, subtle borders/shadows and balanced spacing. Discovery categories appear below the logo panel so all businesses have the same brand area. Shared header, business home and owner brand preview use matching treatments. Original uploaded assets, colors, transparency and full logo proportions are preserved; no blend modes, recoloring or background removal. All 465 local and staging tests, typecheck, builds and GitHub validation 40890153507 passed. PR #106 merged as 9a2eafa6a56e953063c1d0bf3141e5b1979aaae3. Production dep-dbhldvks728c73d9d3rg and staging dep-dbhlbcgu01pc73bkgri0 verified LIVE. Live browser verified the carousel panels and shared business header/home frames, preserved Arcila image proportions and 12px image corners; the branding preview is covered by typecheck/build and existing source regression checks. Both environments passed health/version and commission protection smoke checks. No error-level entries in checked rollout windows. No physical-phone or private owner-browser acceptance was performed. Screenshot: docs/screenshots/soft-logos-v1.3.174.jpg.

# v1.3.173 release handoff — Discover business carousel

Discover search results use a horizontal native-scroll carousel with mobile next-card peeking, snap points, previous/next controls, keyboard arrows, position feedback and reduced-motion support. Search, URL history, business branding, Google photos/reviews, booking and directions links remain intact. No automatic rotation, data or payment changes. Verified v1.3.173 LIVE in production (PRs #104/#105, final 0d3f89d2af2a9c456a522a97f6f82cc0255a8137, dep-dbhl0eh5efls738vud4g) and staging (81ea3c524df1ec5c31cc3433baa572acd4e482a4, dep-dbhl0bon74is73eatvs0). All 465 tests, typecheck and build passed. GitHub 40884711640 passed; final 40886352623 passed on retry after the known intermittent push-key fixture failure, which also passed in isolation. Browser verified carousel start/end boundaries, horizontal movement, no page overflow, one-result/empty-result/clear searches and retained booking links; staging controls verified. Physical-phone swiping was not tested. No data/payment/provider changes.



# v1.3.172 release handoff — Payment setup and Helcim activation requests

Business settings → Payment setup replaces the Stripe-only category. Owners can save an isolated Stripe/Helcim setup preference, review dated U.S. fees/pros/cons with official-source links, open Helcim’s website, and record an activation request visible to the primary platform administrator. Existing Stripe connection/help and administrator-only commission controls remain available. Migration 068 adds preferences; migration 069 preserves archive/restore and explicit permanent-business-purge compatibility. Neither migration reroutes checkout, changes merchant connections, deletes a business or migrates subscriptions.

PARTIAL IMPLEMENTATION: Helcim payment collection is NOT implemented or activated. Preference/request and verified active provider are explicitly distinguished. Remaining work: Helcim partner setup, confirmation of exact 10%/$5 first-purchase commission collection, native booking checkout, recurring billing, provider-verified reconciliation, refunds and end-to-end sandbox acceptance. Do not advertise Helcim as a working checkout provider.

Verified LIVE after the user authorized publication and deployment: PR #103 merged as e3d214541c944569d76efda0e2997559f1213125. Production deployment dep-dbhk117avr4c739un8tg LIVE October 29, 2026 at 12:50:00.150978Z (8:50 a.m. EDT). Final staging commit 4bab58416247ca7ae8360165f7e3bda06b6213ca, deployment dep-dbhjs8v1f1fs73dssl10 LIVE at 12:47:24.621005Z. Both deployed source trees are f1d49d115a40ae16f1d695bb07012c41f4c00455. The first staging revision was superseded by the final cleanup-compatible revision.

All 464 final local and Render staging tests, TypeScript and production builds passed. Final-head GitHub validation 40874838687 also passed. Tests cover tenant isolation, archive/restore/purge compatibility, actual provider API authentication/origin/size/field validation, comparison rendering and pending-versus-active status. Production applied migrations 068–069; final staging applied 069 after its earlier revision applied 068. Startup preflights confirmed the dedicated database/role, schema CREATE and zero unowned tables. No error-level entries appeared in the checked final startup windows. Both environments passed read-only health/version, booking/payment shells, protected owner APIs, invalid-invitation/no-store and commission safeguards. The new provider API rejects anonymous GET/POST with 401 and foreign-origin POST with 403, retaining private no-store responses.

No real business preference, customer booking, charge, credentials or outgoing test message was created for QA. Private authenticated owner-browser and physical-device acceptance were not performed; browser verification reached the sign-in wall. Retired service untouched. Documentation-only [skip render] commits may follow running application SHAs.

# v1.3.171 release handoff — Neutral Google cards

Shared compact and full Places UI Kit cards force the supported light color scheme with a neutral off-white surface, readable dark text, muted green links/buttons and subtle borders. Applies across business pages and expanded reviews, including devices preferring dark mode. Google content, attribution, photos, review links and loading behavior are preserved. No provider configuration, data or payment changes. All 460 tests, typecheck, production build and GitHub validation 40862283277 passed. PR #102 merged as 33775ed70c3fe6ebf4e88f70326d0c1b7111dc2e. Production dep-dbhiignb9u1s739tibi0 and staging dep-dbhifkifngtc73boie20 verified LIVE. Live browser verified compact/full card backgrounds rgb(247,248,246), forced light scheme, photos, attribution and expanded reviews. Both environments passed health/version and commission protection smoke checks. Screenshot: docs/screenshots/google-neutral-v1.3.171.jpg. Physical iPhone dark-mode acceptance was not performed.

# v1.3.170 release handoff — Administrator-only commissions and $5 minimum

Only the primary platform administrator can toggle booking or membership commissions. Owners can review activity, accept revised terms, and expire unpaid checkouts; owner API rejects activation fields with 403. New first-purchase commissions use max(10%, $5), capped at eligible payment basis minus one cent. Free purchases remain exempt. Booking and membership eligibility remain independent, renewals remain exempt, and existing checkout quotes/refunds retain their stored fees. Revised v2 terms require owner acceptance before new fees can be collected; existing activation flags are retained. No business is activated automatically.

All 460 tests, typecheck, build and GitHub validation passed. PR #101 merged as 846fc9cfc58e82a6dd8f38dfc575d8e94f68c560. Production dep-dbha12ks728c73crtou0 and staging dep-dbh9ua9iimcc73e8ul10 verified LIVE; commission disclosure/authentication/origin smoke checks passed without real payments. No real payments or customer data changed for verification.

# v1.3.169 release handoff — Administrator waiver activation

Platform administrators manage template selection, legal-review records and activation through Platform Admin → business directory → Open owner workspace for support → Settings → Service catalog → Participation waivers. Ordinary owners cannot change category templates or either legal-review record. The settings transaction rechecks the actual authenticated account role against the persisted settings; forged browser flags and stale owner submissions do not grant approval authority. Existing signed records remain intact. Source implementation; deployment pending.

# v1.3.168 release handoff — Industry-specific waiver generation

PR #99 implements opt-in category waivers across businesses. Owners select a category (suggested from their registered industry), add business and service terms, preview the complete document and record a completed legal review before saving activation. The document explicitly lists all waiver-required services; it is a business-wide scope, not a separate signature per booking. Medical, veterinary and other specialized/unknown industries default to general and require their own tailored review.

Category consent is bound to business/client identity, template version, category and SHA-256 of legal content. Service names, descriptions, scope and custom terms affect the fingerprint; palette-only changes do not. Optional media permission starts unchecked. Existing legacy documents, signatures and their compatibility rules remain unchanged until explicit activation. Migrations 066–067 retain signed content revisions while preserving legacy per-version uniqueness. No actual business template or legal review is activated by deployment.

Verified LIVE in production: PR #99 merged as af2e874d7a85e5026b40f533f6a11ae0ae6fa05c; deployment dep-dbh7bqvb9u1s73an0f0g LIVE 2026-10-28T22:25:18.032863Z (October 28, 6:25 p.m. EDT). Final staging commit 9c8d90f75e3064e8d6e89226f760eb4de068e99e, deployment dep-dbh74m6o6a2s738bq6tg LIVE 22:23:10.048889Z. Both share source tree 68dbe523ab69a8ec4c8cb8f59c4a65c1b26e50ae. Production applied migrations 066 and 067; staging applied 067 after its earlier queued revision. Both startup logs confirm database readiness; checked final startup windows contain no error-level entries.

All 458 local and Render staging tests passed; TypeScript and production builds passed. Final-head GitHub validation jobs 123130592196 and 123130558170 passed. Actual booking-handler tests cover category signing and status, stale review rejection, retained legacy evidence and fresh consent after content changes. Rendered UI coverage checks owner/client wording and optional unchecked media consent. Initial validation found two outdated test harness/assertion dependencies, corrected before final checks. Both live environments passed health/version, booking/payment shells, protected owner API and invalid-invitation/no-store checks.

No actual business template or legal review was activated. No legal review has been performed by this implementation. Physical-phone and authenticated owner-browser acceptance were not performed. No real customer signature, booking, charge or outgoing message was created for QA. The retired service was untouched. Documentation-only [skip render] commits may follow the running application SHA.

# v1.3.167 release handoff — Deduplicate business introductions

All tenant business landing pages render their introduction through shared businessIntroLines. Matching tagline and business-model/description text appears once, comparing case, whitespace and Unicode compatibility forms. Distinct wording remains visible in its original form. A tagline-only business displays it once; empty introductions retain the generic fallback. Description precedence and saved business records remain unchanged. Discovery, booking and membership surfaces were reviewed for the same repeated-field pattern; they do not render this pair twice.

Production verified LIVE: PR #98, merge fa81b0bd1506fd22131f5ab22d3dea7acb43a643, deployment dep-dbh4kjh5efls73ar1d70 at 2026-10-28T19:19:32.312924Z (October 28, 3:19 p.m. EDT). Staging commit 57e5424fdacca5e10ad38f1b3bb9a79d7180f141, deployment dep-dbh4i4flk1mc73f0ihd0 LIVE 2026-10-28T19:20:04.264674Z (October 28, 3:20 p.m. EDT). Identical application tree f1f80dde49ffd2561a0b0a7ec96e6095bba1839e. Both startup logs confirm database readiness and Next ready; no error-level entries appeared in the checked rollout windows.

All 454 local tests, typecheck and production build passed. GitHub validation 40752124356/job 123041306266 passed tests/typecheck/build/assets. Regression coverage renders the actual tenant landing page for two businesses and checks duplicate versus distinct text, case/spacing, tagline-only profiles, description fallback and empty content. Both live environments passed health/version, booking/payment shells, protected-owner API and invalid-invitation/no-store smoke checks. Read-only live workflow 40752124337/job 123046035893 passed after rollout, including assistant/status and commission safeguards; its initial attempt preceded deployment.

Browser acceptance reproduced the old duplicate on production Capstone, then verified exactly one landscaping introduction after deployment. Production Arcila likewise displays one fitness introduction. Staging Capstone also displays the introduction once. Distinct descriptions remain covered by rendered fixture tests without changing real business settings. Physical-phone and private authenticated owner-browser acceptance were not performed for this display-only change.

No database migration or authentication, payment, email or customer-data changes. No real booking, charge, outgoing email or settings mutation was made for QA. The retired service was untouched. Documentation-only [skip render] commits may follow the running application SHA.


# v1.3.166 release handoff — Business-neutral language and clearer navigation

Shared platform wording uses business, client, service, team member and booking in place of salon/studio/player/coach assumptions. Generic fallback catalogs and sign-up default to a neutral business category; industry-selected catalog examples and all saved business branding, service names and custom question/page wording remain intact. Client ID is explained as the same identifier used for memberships; booking status does not imply that a membership is required. Shared errors, membership forms, page-editor previews, payment guidance and preparation-time labels are updated.

Public desktop/mobile navigation shares the same destinations, with Find a business and Client help distinct from Business sign in, business information and SelahFlow business plans. Business pages distinguish Business home, Book a service, Memberships and Booking & membership status, with separate owner access and business discovery. Status navigation returns to the status panel even from later booking steps. Owner navigation has four task groups and clearer labels while preserving all 12 internal destinations, search aliases and unsaved-change protections. Edit services opens the correct catalog settings, and the profile shortcut stays within the current owner/support workspace. A booking-status page without a selected booking has a recoverable empty state instead of indefinite loading.

Production verified LIVE: PR #97, merge a26bc669c6cba3435367c63059ed342feb9734b7, deploy dep-dbh4d3a9lscs738389c0 at 2026-10-28T19:03:20.9709Z (October 28, 3:03 p.m. EDT). Staging c6e99289944e1824f6e6384759f6392c480f78c4, deploy dep-dbh3a8sipgvc73dlkc60 LIVE 2026-10-28T17:55:05.041689Z (October 28, 1:55 p.m. EDT). Identical application tree 920c30d5f78985382fc806865864e9de6b15aed9. Startup logs show database readiness and Next ready; checked error-level startup windows contain no entries. No new database migration.

All 452 local tests, typecheck and production build passed. GitHub validation 40739007514/job 122995188902 passed tests/typecheck/build/assets. Read-only live workflow 40739007459/job 123037037517 passed after rollout; its initial attempt preceded deployment. Both environments passed health/version, booking/payment shells, invalid-invitation/no-store, anonymous support entry 401/private-no-store, foreign-origin support entry 403, owner APIs 401 and anonymous workspace login redirect.

Public browser acceptance: staging discovery displayed the shared menu and tenant service links. Both staging and production progressed safely from service selection to time selection and returned through Booking & membership status to the expanded client-ID checker. Production repeated that recovery while already on the status URL. Production business landing retained branding/catalog content and displayed the new business navigation. Production client booking details without a selected booking displayed No booking selected and a discovery recovery link; Client help opened the booking-help anchor. No personal client data was entered or booking submitted.

Authenticated private owner-browser and actual physical-phone acceptance remain unverified because the available browser requires administrator sign-in. React-rendered and workspace regression tests cover menu parity, preserved owner destinations/search aliases, custom overrides and status distinctions; this does not prove universal usability. No provider/authentication changes, real customer mutation, booking, payment or outgoing email for QA. Saved business content and business-specific client PDFs remain intact. The retired service was untouched. Language/navigation audit: docs/BUSINESS_LANGUAGE_NAVIGATION_AUDIT.md. Documentation-only [skip render] commits may follow the running application SHA.


# v1.3.165 release handoff — Proxied workspace access and unlimited support

Fixes valid owner and administrator support workspace requests being rejected when the browser uses the public HTTPS app URL but the server receives an internal proxy URL. Workspace referrer validation uses the existing trustedOrigin configuration (APP_URL / RENDER_EXTERNAL_URL), retaining exact business scope, stale-tab rejection and trusted-origin write checks. A regression first reproduced the previous AUTH_REQUIRED failure with an internal localhost request, then passed for ordinary-owner and support GET/POST requests. The actual requireOwner helper was also tested with an internal 0.0.0.0 request URL and public workspace referrer.

Removes the separate one-hour support timer. A selected business remains available while the administrator's normal login is valid, until explicit exit, switch, logout, role revocation or business deactivation. Migration 065 changes legacy support expiry defaults/existing values to infinity, retaining the column for compatibility with the previous running instance. New selections are unlimited; the resolver no longer uses old support timestamps as an access cutoff. Normal login expiry and password requirements remain enforced. Directory and workspace wording state no separate support limit. This does not create an indefinitely authenticated login.

Production verified LIVE: PR #96, merge 5179b02aeadc6f9b897228c505e0a34cb4973c31, deploy dep-dbh2sdp7lnhs738h55tg at 2026-10-28T17:19:29.102573Z (October 28, 1:19 p.m. EDT), application tree 9da83044f78da6df1d59e9d1cd3836498aa0315b.

Staging verified LIVE: e77279d56dbcd1a4100a45f39c1f37393669ae86, deploy dep-dbh2pivf3r2c73eo3p70 at 2026-10-28T17:19:41.292803Z (October 28, 1:19 p.m. EDT), same application tree 9da83044f78da6df1d59e9d1cd3836498aa0315b. Both startup logs confirm migration 065 applied and database initialization ready; no error-level entries appeared in the checked startup windows.

All 447 local tests, seven focused support tests, typecheck and production build passed. GitHub validation 40733342180/job 122975214589 passed tests/typecheck/build/assets. Render staging also passed all 447 tests with zero failures, typecheck and build. New coverage includes the reproduced proxy mismatch, ordinary-owner and support access, exact tenant scope/foreign-origin rejection, actual authentication helper, existing timed selection migration and unchanged login expiry. Existing support role revocation, logout, account identity, tenant switching, audit and purge-compatibility checks remain.

Both final live environments passed health/version, anonymous support entry 401/private-no-store, foreign-origin support entry 403, protected owner API 401, anonymous workspace redirect, booking/payment shells and invalid-invitation/no-store checks. Read-only workflow 40733342303/job 122980086019 passed after rollout, including deployment endpoints, public assistant/status checks and commission safeguards. Its initial attempt ran before expected v1.3.165 was available.

Authenticated private UI acceptance remains unverified: the available browser was at the administrator sign-in page. Build, real helper and PGlite regression evidence does not claim actual private browser/iPhone acceptance. No real customer record, booking, membership, signature, charge, outgoing email, owner password, login lifetime or provider credentials/configuration changed for QA. The retired service was untouched. Documentation-only [skip render] commits may follow the running application SHA.


# v1.3.164 release handoff — Administrator owner-workspace support

Platform Admin → All registered businesses → select an active business → Open owner workspace for support. The administrator uses their own login, independently of the owner's password or forced password change. The selected business's normal workspace and existing permissions/entitlements apply. A banner identifies support mode, its real edits and one-hour expiry, with Exit support. The directory also provides End any active support session. One business is selected per login/browser; stale workspace tabs are rejected after a switch or exit.

Server-side support selections are bound to the actual administrator login/session hash, with role rechecks and active-business/expiry validation. Platform/account endpoints keep the original administrator identity. Same-origin workspace context is required for scoped API requests, and writes require the existing trusted origin. Normal owners cannot select support; role revocation, logout, login expiry and support timeout prevent its use. Ordinary owner and support signed-waiver viewing remain available. Owner Google OAuth is excluded; device notification controls are hidden during support to avoid enrolling the administrator as the owner.

Additive migrations 063 and 064 store selections and audit entry, explicit exit and authorized workspace request attempts using original actor/business IDs, timestamp, method and path, without request bodies, credentials or customer details. A deliberate business purge clears its support selections; opaque audit attribution survives business/account deletion. Existing purge authorization, archival prerequisite, payment checks and explicit confirmations remain intact. No actual business/account purge was performed for QA.

Production verified LIVE: initial PR #94 merged as 2dbbdbb88dbf92dd0e53271593706f98d3debd04; final compatibility PR #95 merged as 8b378cc2bc480475611e983532ed932058abd775. Final deployment dep-dbh132h42hec739ger80 LIVE 2026-10-28T15:17:14.916184Z (October 28, 11:17 a.m. EDT), application tree b67daeefa1c02383cd91c9ddcec7d1180e15e360. Production startup logs confirm both migrations applied across the two rollouts and database initialization ready. Final production security and read-only booking/payment-shell/invitation checks passed; no error-level entries appeared in the checked final startup window.

Staging verified LIVE: 2ca2aa2434e6a5c5dc610596aebd779aa3597484, deployment dep-dbh116bvvlss73bbab6g at 2026-10-28T15:22:11.863007Z (October 28, 11:22 a.m. EDT), identical application tree b67daeefa1c02383cd91c9ddcec7d1180e15e360. Render staging passed all 445 tests, typecheck and build; startup logs confirm migration 064 and database initialization ready. No error-level entries appeared in the checked final startup window. Final staging security checks reject anonymous support entry with 401 and foreign origins with 403, preserve private/no-store responses and protected owner endpoints, and redirect anonymous workspace visits to login. Staging booking/payment-shell and invalid-invitation smoke also passed. Earlier staging revisions completed before the final queued compatibility build.

All 445 final local tests passed, including five focused support tests using PGlite and the actual requireOwner integration. Typecheck and production build passed. Coverage includes independent passwords, ordinary-owner denial, original account/admin identity, tenant switching, stale tabs after exit, foreign origins, expiry/revocation, inactive businesses, ordinary/support waiver viewing and purge/audit compatibility. GitHub final validation 40713406893/job 122904511532 passed tests/typecheck/build/assets; original feature validation 40711496093/job 122897689894 also passed. An intermediate additional local run encountered an existing randomized Web Push fixture failure; isolated recheck and the final complete suite passed without changing provider code/configuration.

Read-only live workflow 40711496008/job 122908471591 passed deployment endpoints, public assistant/status checks and commission safeguards after production rollout. Its initial attempt ran before the expected deployment was ready; final staging compatibility rollout is verified separately below.

Authenticated private support UI acceptance remains unverified because the available browser required administrator sign-in. Entry/banner/exit wiring and authentication behavior were covered by build and regression checks; no actual phone-device acceptance is claimed. No real client record, booking, membership change, signature, charge, outgoing email, owner password or provider credential/configuration was changed for QA. The retired service was untouched. Documentation-only [skip render] commits may follow the running application SHA.


# v1.3.163 release handoff — Bottom View all Google reviews control

Full Google review panels now have an explicit View all Google reviews footer button immediately below the Google-rendered content. UI Kit uses the loaded widget's documented place.googleMapsLinks.reviewsURI after gmp-load, validated as an HTTPS Google URL, without extra provider requests. Missing/invalid links retain the exact-Place-ID Maps fallback. Direct Places mode also has the bottom control. Complete history opens on Google Maps; the public widget's inline selection is not represented as all reviews. Google attribution and display toggles remain intact. No Pro widgets, provider configuration, schema, customer, booking, payment or email changes.

Verified LIVE in canonical production: PR #93, merge a3a2b762809429510f387e2e0845ae0b106c56de, deployment dep-dbh0294s728c739c3m00 at 2026-10-28T14:07:17.717682Z (October 28, 10:07 a.m. EDT). Staging ed3b2f654c93e5dcb6c9782fa11504ffa19485d0, deployment dep-dbh02559fdbs73d6u3g0 LIVE 14:13:45.182745Z. Identical application tree cb1b1d8a7db1c614297dc610efbeacd20ad0177f.

All 440 local tests, typecheck and production build passed. GitHub validation 40702486954/job 122865704896 and Render staging also passed all 440 tests, typecheck and build. Regression checks verify full-panel footer presence, compact/disabled-review omission, exact-ID fallback, native gmp-load direct reviews URL capture and malicious/non-HTTPS/credential-bearing URL rejection. No extra server/provider lookup is introduced for native review links.

Actual production browser verified the new bottom control on Capstone's landing page immediately after Google's review panel and attribution, before the final booking CTA. After Google's gmp-load, the button href became its supplied direct Reviews URL. Clicking opened Capstone Pavers LLC on Google Maps with Reviews selected and 34 reviews shown at the checked time. This is access to all reviews on Google Maps, not inline pagination of the entire history. The public widget still shows Google's selection. Loading complete history inside SelahFlow would require a different authorized integration such as Business Profile reviews access; this release does not claim to implement that.

Both environments passed read-only health/version, booking/payment shells, protected owner endpoints and invalid invitation/no-store smoke. No error-level production startup entries appeared in the checked window. Final staging error check and live workflow: no staging error-level entries in the checked startup window; live workflow 40702486581/job 122870773135 passed after rollout. The initial live workflow attempt ran before the expected staging version was available. No customer/business records, listing selection, consent, signature, payment, email or provider credentials were changed for QA. No physical iPhone acceptance was performed. The legacy service remains untouched.


# v1.3.162 release handoff — Card reviews and centered photo gallery

Discovery cards provide View all Google reviews and a lazy Read Google reviews here disclosure. UI Kit mode uses native Google reviews on expansion; direct Places mode requests review text only after expansion and uses Google's reviewsUri when supplied. Complete review history opens on Google Maps; Places API only supplies a selection. Google review/photo display settings and tenant isolation remain respected.

Business landing pages center the gallery between Services & prices and the final booking CTA. Native Essentials media enables Google's photo lightbox viewer; existing direct Places carousel supports previous/next, keyboard arrows and touch swipes. No Advanced/Pro widgets, scraping, persistent Google content cache, provider credentials, schema or booking/payment/email changes.

Verified LIVE in canonical production: PR #92, merge 414ee38a15932ebd6ca912a7a53302aa2c888f6e, deployment dep-dbgvnq29lscs7396lkn0 at 2026-10-28T13:44:51.354693Z (October 28, 9:44 a.m. EDT). Staging 0152e5d7eb923753fe6a87452c00eae93d851972, deployment dep-dbgvncl9el5s73dkrvrg LIVE 13:49:40.480698Z. Identical application tree c4a9f4a4ef2c923b73bca3d408c415dd373ee0db.

All 440 local tests, typecheck and final production rebuild passed. Focused review tests cover expansion-only loading, selection versus complete-history link, UI Kit branch avoiding direct server review lookup, preserved author/source and safe native/direct links. Native widget configuration verifies the media lightbox and shared Essentials library. Manual execution of actual direct-carousel handlers verifies keyboard next/previous, wraparound, horizontal swipe and vertical-scroll preservation. GitHub validation 40698871936/job 122852914495 and Render staging passed all 440 tests, typecheck and build.

Actual production browser verified the landing gallery between Services & prices and final booking CTA, centered in page content, with 900-pixel Google component width at the checked desktop viewport. Opening a photo starts Google's in-page viewer; next changes the displayed image and close restores the landing page. Discovery Read Google reviews here expands native reviews in a bounded scrollable panel. View all Google reviews opened the exact Arcila Training Google Maps profile; its Reviews tab exposes the complete eight-review history at the checked time. Complete history is on Google Maps, not claimed as all reviews returned inline. Legacy direct Places may supply up to five review texts and uses Google's direct reviewsUri when available.

UI Kit mode was observed active for Arcila Training and Capstone before this release, superseding earlier pending-key snapshots. No credential/configuration changes were made for this task. Native UI Kit photo/review rendering was live tested; direct Places carousel interactions were tested with fixtures. No physical iPhone acceptance or changes to actual Google listing selections, customer data, bookings, consent, signatures, payments or outgoing email were performed. Legacy service remains untouched. Both environment read-only health/version, booking/payment shells, protected owner endpoints and invalid invitation/no-store smoke passed. Production startup error-log check returned no entries in the checked window. Final live workflow: 40698871984/job 122857130672 passed after rollout; its initial attempt had run before the expected staging version was available. Staging startup error-log check also returned no entries.


# v1.3.161 release handoff — PDF Back to app button

The published Arcila Training client guide includes a visible, clickable Back to app button in the footer of every one of its 20 pages. Each points to https://selahflow.onrender.com/arcillatrng. Original guide text, original link annotations and bookmarks are preserved. Help and assistant instruction links continue using the same business-specific PDF. No provider, schema, booking, membership, payment or email changes.

Verified LIVE in canonical production: PR #91, merge f4d6f4dcf310f3965ccc566c68f48acc342a4246, deployment dep-dbgu5tajnfac739nqmr0 at 2026-10-28T11:58:14.635294Z (October 28, 7:58 a.m. EDT). Staging e701e9553ecf22bb0c587ba1279e48c576b9a0e3, deployment dep-dbgu5fmk1f9s73963f6g LIVE 2026-10-28T12:03:38.344458Z. Identical application tree 2f3a12397e51e4d1f0b088bb408d0eb26251b2c5.

All 439 local tests, final typecheck and production build passed; GitHub validation 40683727495/job 122800667034 also passed tests/typecheck/build/asset measurements. An initial local typecheck overlapped the Next build's generated-file replacement; the sequential rerun after the build passed. Do not run these two checks concurrently against the same .next directory.

PDF validation confirms exactly one Back to app label and canonical business URI annotation on each of 20 pages, with original page text, original annotation counts plus one button per page, and bookmarks preserved. All 20 page footers were rendered and visually inspected, with full-page checks on pages 1, 8 and 20. Final PDF SHA-256 829fa16cfe481087c3c5d3c595f48e9a20dab17123d98e3c34bd92b352e454d7; 1,452,016 bytes. Production serves these exact bytes. Actual Chrome PDF viewer click on page 1 returned to https://selahflow.onrender.com/arcillatrng. No physical iPhone acceptance is claimed. Future business guides should include the same navigation pattern pointed to their own business page, never another tenant's guide/URL.

Production read-only health/version, booking/payment shells, protected owner APIs and invalid invitation/no-store smoke passed; no error-level startup entries in the checked window. Final staging verification: all 439 tests, typecheck/build, live endpoint smoke and exact PDF byte checks passed; no error-level startup entries in the checked window. Live workflow 40683727568/job 122804160932 passed after rollout; its initial attempt had run before staging was ready. No customer data, booking, consent, signature, payment, email or provider setting was changed for QA. Old service was not resumed. Google UI Kit provider activation remains separate and pending its dedicated browser key.


# v1.3.160 release handoff — Booking warning placement and larger discovery logos

Booking review errors, including exhausted membership weekly allowance, appear once below the Request booking footer. Earlier-step errors remain next to their step. Existing alert accessibility and booking validation remain. Discovery business logos now use responsive 120–180-pixel-wide, 3:2 contain frames, with matching intrinsic dimensions and preserved SelahFlow fallback. Industry labels wrap beside the larger logo. Applies across all businesses. No migration, provider configuration, membership rules, payment or email changes.

Verified LIVE in canonical production: PR #89 merged as 0c6a9c6a04c0db7d5460de6180b71250f78d5584, then PR #90 containment correction merged as 44848aa6f73d169f838ff3bbf85df4b4ec1a9b89. Final production deploy dep-dbgtm1ks728c7398ft7g LIVE 2026-10-28T11:24:38.743291Z (October 28, 7:24 a.m. EDT). Final staging 45ab9d37236dcf77cdd666bffda1a5ce52f2f7c9, deploy dep-dbgtl97lk1mc739f3cjg LIVE 2026-10-28T11:28:56.44084Z. Identical final application tree 2253ba15b5674c5e9c7750e03130a2e5af4c245b.

All 439 local tests, typecheck and production build passed. Focused logo checks and a production rebuild passed after the CSS containment correction. Final GitHub validation 40679285843/job 122785546655 passed all tests, typecheck, build and asset measurements; initial validation 40678041142/job 122781354793 also passed. Actual booking JSX rendered with mocked client state verifies exactly one sample allowance warning below Request booking on review, with earlier-step warnings retained above their fields.

Live production browser measured all four discovery logo images/frames at 159.36 by 106.23 pixels at the checked desktop viewport, compared with the earlier 50-pixel square images. All images loaded, use contain sizing and fit entirely within the frames, including both SelahFlow fallbacks. Initial visual verification caught square fallback clipping; PR #90 corrects this. Actual service/time/review navigation passed without client data entry, consent, submission or payment. No real membership allowance rejection or physical iPhone acceptance was performed; warning placement is verified with the actual JSX render and source guards. Responsive width rules are 120–180 pixels. No customer/business records, provider credentials, emails or charges were changed for QA. Legacy service was not resumed.

Both initial deployments passed health/version, booking/payment shells, protected owner APIs and invalid invitation/no-store checks. Live workflow 40678041029/job 122784873460 passed after both initial rollouts; its initial attempt had run before the expected version was available. Final production startup error-log check returned no entries in the checked window. Final staging verification: final live endpoint smoke and deployed CSS checks passed; final Render staging passed all 439 tests/typecheck/build; no error-level startup entries in the checked window. Final production endpoint smoke also passed. Google UI Kit provider activation remains separate and pending its dedicated browser key.


# v1.3.159 release handoff — Administrator Google listings and Places UI Kit Essentials

Primary platform administrators can search public Google listings by name/city, including service-area businesses, verify the match and save/remove the listing and review/photo display options. No owner Google connection or manual Finder ID is required. Google must still return a valid public listing ID; unavailable listings cannot be fabricated. Existing owner OAuth tokens remain untouched.

A dedicated GOOGLE_PLACES_UI_KIT_BROWSER_KEY opts the public gallery into Google-rendered Essentials Place Details/Compact components, lazy loaded on visibility without a map or Advanced/Pro components. Only this intentionally public browser key can reach the client; existing server keys remain private. Without the dedicated key, the existing Places display continues. Widget failures show a Google Maps link rather than extra paid fallback requests. Provider enablement and a website-restricted browser key are required before UI Kit can be live verified. No migration or payment/email changes.

Verified LIVE in canonical production: PR #88, merge 6dec3d86cdf271be98113a9043d6376afb431920, deploy dep-dbgli4p5efls73ap7fq0 at 2026-10-28T02:10:09.369129Z. Final staging a15883e11cb46fe89646bbfebb55e3647d5e4127, deploy dep-dbglh8ncv52s739u7rb0 LIVE 02:14:39.670048Z. Identical application tree 9bac4aaddb59182fa1efae1bc39d81945b45ac40. Local, GitHub validation 40618973012/job 122588053329 and Render staging passed all 439 tests, typecheck and build. The initial local run identified a test-harness import issue; the corrected final suite passed. Superseded initial staging deployment dep-dbglgmgae00c73cq3b6g was canceled to run the corrected revision.

Production read-only checks passed health/version, primary-admin endpoint anonymous 401/private no-store, same-origin anonymous POST 401 and foreign-origin POST 403, safe Google public projection, discovery, booking, membership and PDF responses. Existing production Places display remains active with five reviews and ten photos for Arcila Training. No error-level entries appeared in the checked startup windows. No actual Google listing selection, booking/customer mutation, charge or outgoing email was performed for QA. Retired service was not resumed.

UI Kit activation remains PENDING: GOOGLE_PLACES_UI_KIT_BROWSER_KEY is absent, and Google Cloud API/key setup must be completed using docs/GOOGLE_PLACES_UI_KIT_SETUP.md. Existing server-key Places display continues until then. Actual authenticated admin UI selection and real Google UI Kit rendering have not been verified. New admin authorization, provider search/exact-match validation, tenant isolation, OAuth preservation, audit/removal, public credential separation and standard Essentials widget behavior passed synthetic/provider regression tests. Final live workflow initially ran before staging was ready and was rerun after both deployments became live. Staging read-only endpoint checks also passed. Final live workflow 40618973028/job 122590757527 passed deployment, assistant, synthetic status and commission checks after both rollouts.

# v1.3.158 release handoff — Compact help button

The floating client guide is a 44-pixel question-mark circle centered above the SelahFlow assistant. Accessible PDF labels and the assistant instructions link remain. Transparent wrapper areas pass clicks through, and the owner workspace hides both floating controls while the mobile menu or booking modal is open. Existing guide availability remains business-specific. No migration/provider/payment changes.

Verified LIVE in canonical production: PR #87, merge 573233393d1c85ce17e1938af20401a6f1777412, deploy dep-dbgk1cm7bikc73dkabl0 at 2026-10-28T00:26:02.297537Z (October 27, 8:26 p.m. EDT). Staging a1b0b7fbb06a10a53113bb7ba5de25a0c55bc730, deploy dep-dbgk0jg8v5cc73ft6llg LIVE 00:29:58.902617Z. Identical application tree 2a3bbe39a5be0e4bd71dd8c40c542ce8f4283e91. Local, GitHub validation 40608362159/job 122553450540 and Render staging passed all 434 tests, typecheck and build.

Actual production browser checks verify visible help text is only ?, 44x44 dimensions, circular shape, exact horizontal center alignment with the assistant, 12-pixel gap, wrapper pointer-events none and link pointer-events auto. The help link opens the existing PDF in a new tab; assistant open hides it and retains Booking instructions (PDF), close restores it. Public home, booking and membership navigation/control presence passed. Actual assistant SSR confirms native hidden/inert suppression; owner menu/modal wiring and mobile styles are checked in source/regression tests. No authenticated owner menu interaction or physical iPhone acceptance was performed.

Live health/version, discovery/logo delivery, booking/membership shells and protected owner endpoint checks passed; no error-level startup entries were found in checked deployment windows. The initial live workflow ran before staging was ready and correctly reported the expected version unavailable; it was rerun after both environments were live. No real booking, customer/logo update, charge, email, provider credentials or customer records were changed for QA. Old service remains retired; no service configuration changes were made.

# v1.3.157 release handoff — Discovery business logos

Discovery cards use saved Branding logos and the official SelahFlow symbol for missing/failed images. Versioned image URLs follow logo updates; full images fit within the 50-pixel card frame. Shared by every business. No migrations, provider/environment changes or customer mutations.

Verified LIVE in canonical production (PR #86, merge 1cf3ddfa8524247d7e37581b8ce86524891fa442, deploy dep-dbgg5m0kv17s73ale5pg at 2026-10-27T20:02:54.239076Z) and staging (66b5bd2dee1848f3bc5dd654f1cff8ba28a3f5e8, deploy dep-dbgg3qb4338s73cc48bg at 20:04:32.386296Z). Identical application tree 03135cec8898ec764c196dda72f3100be47cb0d8. Local and GitHub validation 40573565119/job 122433876167 passed all 433 tests, typecheck and build; Render staging also passed all 433 tests/typecheck/build. Initial local run found only the source-release documentation label mismatch, corrected before final validation. Superseded staging build dep-dbgg2tetlv9c73a6qb8g was canceled to run the corrected revision.

Production public browser verification confirms Arcila Training and Capstone logos, SelahFlow placeholders for Shekinah and Car Shine, all images loaded with contain sizing and correct business-scoped/versioned URLs. Live API checks verify logo metadata/bytes, placeholders, discovery, booking and membership shells and protected owner API; no error-level startup entries in checked deployment windows. Actual image-error/replacement/removal behavior is covered with synthetic regression tests. No actual logo/business/customer record was changed for QA. No phone-device acceptance or real payment/email-delivery test is claimed. Old service remains suspended with auto-deploy off. Google provider activation remains separate; this release does not change its configuration.

# v1.3.156 release handoff — Google business connection, reviews and photos

Adds tenant-scoped Google Business Profile OAuth under Branding → Google reviews & photos. Owners connect their own account, refresh managed locations, select the exact Google Place ID, control public reviews/photos and disconnect. Dedicated OAuth client configuration keeps platform Gmail authorization separate; encrypted tokens bind to business/purpose, state binds owner/business/session with PKCE and expiry. API actions only read Google data; publication settings affect SelahFlow.

Public Google Places displays exact-listing ratings/review counts, up to five original reviews with reviewer/source attribution, and up to ten photos. Discovery cards lazy-load rating/photo summaries; business, booking and membership pages share the complete display. No persistent Google review/photo cache. Legacy listing-link photo behavior remains, but reviews require explicit Place ID selection. New additive migration 062 stores only connection/publication configuration. Existing booking, payment, email and customer data are preserved. Old Render service remains suspended with auto-deploy off.

External setup remains required: Google Places API (New) and server key with billing, a dedicated Google Business OAuth client with business.manage scope, approved Business Profile API access, and Account Management / Business Information APIs. Production callback https://selahflow.onrender.com/api/business/google/callback; staging callback https://selahflow-staging.onrender.com/api/business/google/callback. Google Cloud Console remains unavailable to this browser; real owner authorization and real Google content are not yet verified. See docs/GOOGLE_BUSINESS_SETUP.md.

Verified LIVE in staging and canonical production. Staging commit fb5af672cca849b91d931354432aa8a1fc0174f9, deployment dep-dbgf6ic3tckc73dvbpn0 LIVE 2026-10-27T19:02:56.183112Z. PR #85 merged as fe612a805d236a137d0de030c41fd958909c8738; canonical deployment dep-dbgfb53ncjis73c3v2j0 LIVE 19:05:55.541627Z. Both use application tree bf0ad1f640a6ff1dccd9f08582df98692acc2029. Earlier superseded staging deployment dep-dbgf5hnb9u1s73c65ph0 was canceled before cutover.

Local and GitHub validation 40564206531/job 122400981911 passed all 431 tests, typecheck and builds; final Render staging also passed all 431 tests/typecheck/build. Live workflow 40564206564 rerun/job 122407510756 passed deployment, business assistant, ID-only synthetic status and commission read-only checks. Its initial attempt ran before deployment and reported the expected staging version not ready. Both environments passed new Google endpoint anonymous 401, foreign-origin 403, failed OAuth callback safe redirect/no-store, active-business safe public projection, photo index rejection, Google privacy disclosure and official logo asset checks. No actual business connection/display selection or customer data was changed for QA.

Migration 062 applied successfully in both environments. Startup preflights verified dedicated database/role, schema CREATE true and zero unowned tables. Canonical Gmail readiness remains configured/setupComplete true, needsReconnect false, authorization stored_connection_not_live_verified. No error-level entries in the checked canonical startup window. Retired service remains suspended with auto-deploy off.

Activation remains blocked by external setup: production Render key inventory confirms no Google Places server key or dedicated Google Business OAuth client credentials. Google Cloud Console is inaccessible in this browser. No real owner OAuth consent, Google location publication or live Google review/photo retrieval was verified; public content remains absent until the platform credentials/APIs and each owner's listing selection are configured. Booking/payment functionality degrades independently of Google. No actual charge or outgoing test email was created.

# v1.3.155 release handoff — legacy URL reference cleanup

User authorized retirement on October 27, 2026 after confirming the new Google callback and working integrations. Canonical production is https://selahflow.onrender.com (srv-dbgbiu0n74is73cglveg); staging is unchanged. Legacy service retirement is pending explicit approval after automatic approval review blocked the retirement controls. The old service remains running with its existing deployment setting. No database, customer record or credentials are deleted. Previously sent links remain available while the legacy service is retained. Historical URL examples in documentation now use the canonical address; historical deployment IDs remain evidence, not current deployment instructions.

Database preflight permissions are unchanged so the retained legacy service can continue starting safely. Staging rejects every non-staging Render hostname rather than naming the retired host. Sharing fixtures use the canonical origin. Stripe webhook already targets canonical production. Google callback configuration is user-confirmed, not directly inspected.

Verified LIVE: staging dep-dbgdbgui0phs73c6n7rg (c66e66a93022cf16aea5a0eba171871ddd6af407), 2026-10-27T16:57:13.235903Z; canonical production dep-dbgdg5mq1p3s739vhms0, 16:59:55.507930Z, application merge 100356229165dce3624ac17c91b80dbd0471601d. Both share source tree 3c14fd7f5b30a8b888cf3a731f47cba6bce7e95b. Legacy service also automatically deployed the compatible release as dep-dbgdg5uq1p3s739vhn60 at 17:00:05.728430Z; its retirement is still blocked pending approval. No suspension/deletion or auto-deploy change occurred.

Local, GitHub validation 40544366209/job 122330868733 and Render staging passed all 424 tests, typecheck and builds. Live workflow 40544366309 rerun/job 122338369953 passed after deployment, including first-customer-commission read-only checks; its initial pre-deployment attempt had correctly reported the expected staging version not ready. Staging and canonical production passed health/version, booking/payment-shell, protected-API, invalid invitation/no-store, exact PDF bytes, tenant-scoped assistant instructions/published knowledge and synthetic unknown-ID status checks. Startup preflights verify dedicated database/role, schema CREATE true and zero unowned tables; canonical Gmail readiness remains configured/setupComplete true, needsReconnect false, authorization stored_connection_not_live_verified. No error-level entries in the checked canonical startup window. APP_URL and live Stripe webhook were read back at the canonical origin. Google Cloud remains Site Unavailable in this browser; the new callback is user-confirmed, obsolete callbacks have not been inspected/removed. Saved historical messages/previously issued provider sessions were not rewritten. No real booking, charge or outbound test email was created for verification.

**Release source: v1.3.175 — verified live in staging and production; Helcim collection remains pending.**

# v1.3.154 release handoff — canonical URL deployment verified LIVE

Primary production is https://selahflow.onrender.com, Render service selahflow (srv-dbgbiu0n74is73cglveg), workspace tea-da643qgu01pc73951gdg. It reuses the existing selahflow_production database and selahflow_production_user. No customer-data copy, reset or credential rotation. Original selahflow-studio (srv-db3tokqd0e5s73f31hfg) remains available at the old hostname for existing links/callbacks. No automatic redirect is installed.

PR #82 added canonical PDF/current-documentation links, a configurable message worker and staging-host protection. PR #83 added the exact new immutable Render service ID to database preflight without weakening database, role, schema or ownership checks. Application merge bca27a11a9a05e60dc020b3d981345256756528a; source tree 1acbab4fb9c019da67a17d04eb751daf52a87437. Staging commit 1ca857482b9f86c2130f7587a0e97070ce4ca055 has the identical tree.

Staging dep-dbgc4hg473hc73b2di70 LIVE 2026-10-27T15:33:36.645549Z. Old production dep-dbgc90ks728c73f7jpdg LIVE 15:36:15.075160Z. New production dep-dbgc9tnavr4c73dkc15g LIVE 15:38:03.475253Z. Normal npm run start is restored on the new service; APP_URL is the new origin, SELAHFLOW_MESSAGE_WORKER=true, and main auto-deploy is On Commit. Old worker flag is false, verified in Render. Do not set the old service APP_URL to the new origin: that would reject old-origin mutations.

Local, GitHub CI 40530704751/job 122282381795 and Render staging passed 424 tests, typecheck and builds. Both production services passed live version/booking/payment-shell/protected-API/no-store checks. New production preflight confirms intended database/role, schema CREATE true and zero unowned tables. Gmail readiness is configured/setupComplete true, needsReconnect false, missingConfiguration empty; authorization remains stored_connection_not_live_verified. No error-level entries in the checked successful cutover window.

New-host PDF exact-byte and business-scoped assistant checks passed; staging and new production passed public assistant and ID-only unknown-status checks. The older GitHub live-smoke run exposed a stale hardcoded four-session assertion after successful deployment checks. The verification script now compares the mixed answer against published weekly/monthly plan data and current price; its corrected live checks passed in both environments. This verification-only correction does not alter the deployed app.

Stripe live SelahFlow LLC endpoint we_1UTjvl3btxSEZmvTRMc6CG0l was updated and read back at https://selahflow.onrender.com/api/stripe/webhook. Its endpoint ID, API version and eight event subscriptions were retained; no secret rotation or charge. The unsigned endpoint rejects invalid signatures. Existing Gmail connection and credentials are retained. Still pending: Google OAuth allowlisting of https://selahflow.onrender.com/api/platform/gmail/callback for future reconnection, and authorized real payment/email-delivery verification. No real client booking, signature, payment, test email or customer-data retrieval was used for QA.

The 20-page Arcila guide revision 1.1 has eight new-host links, SHA-256 d3132806a98f0c1610e965323181bda22bde0a85ab67e172ceb3b94f4b731035, 1,388,112 bytes. Rendered pages were visually checked. Public Arcila navigation and Request help were verified in the browser at the new host. New-origin sign-in/notification permission is separate from the old origin. See docs/URL_MIGRATION_2026_10_27.md for operational details.

**Previous release: v1.3.152 — verified LIVE in staging and production.** Arcila Training client instructions PDF with screenshots, right-side Request help and assistant guide links. See [release evidence](docs/V1_3_152_RELEASE.md).

**Previous release: v1.3.151.** One expandable entry per linked booking, separate booking/payment status and shared Expand all / Collapse all arrows. See [release evidence](docs/V1_3_151_RELEASE.md).

**Previous release: v1.3.150.** ID-only registration autofill and booked service/type in appointment status. See [release evidence](docs/V1_3_150_RELEASE.md).

**Previous release: v1.3.149.** Membership classification badges show payment/usage status; confirmed owner deletion expires eligible unpaid Stripe checkouts. See [release evidence](docs/V1_3_149_RELEASE.md).

**Previous release: v1.3.148.** Membership plans support optional weekly allowances within the membership month. See [release evidence](docs/V1_3_148_RELEASE.md).

**Previous release: v1.3.147.** All public-page customization is under Branding, with booking QR downloads/sharing and top-right social links. See [release evidence](docs/V1_3_147_RELEASE.md).

**Release source: v1.3.146 — verified LIVE in staging and production.** Primary platform admins can independently enable or disable each business’s two 10% first-purchase commission conditions. Owners can accept terms while keeping both off. All 396 CI/staging tests, typecheck/build and live checks passed. Business terms and Stripe verification remain pending; no live fees activated for QA. See [release evidence](docs/V1_3_146_RELEASE.md).

**v1.3.145 operational status:** Production Stripe commission webhook events are configured and verified Ready. Business verification and owner activation remain pending; no live fees are collecting. Staging administrator authentication remains pending. See [current setup evidence](docs/V1_3_145_RELEASE.md).

**Release source: v1.3.145 — feature LIVE in staging and production; owner activation pending.** Independent 10% first-booking and first-membership Stripe commissions, protected repeat purchases/renewals, refunds and accounting. All 393 tests, typecheck/build and live/browser checks passed. No live fees activated for QA. See [release evidence and setup steps](docs/V1_3_145_RELEASE.md).

**Release source: v1.3.144 — verified LIVE in staging and production.** Shared assistant answers are grouped into expandable subsections with source links and separate membership/booking status. All 379 tests, typecheck/build and live/browser checks passed. See [release evidence](docs/V1_3_144_RELEASE.md).

**Release source: v1.3.143 — verified LIVE in staging and production.** Assistant membership and booking status checks require only the unique client ID, with limited results and masked IDs. All 375 tests, typecheck/build and live/browser checks passed. See [release evidence](docs/V1_3_143_RELEASE.md).

**Release source: v1.3.142 — verified LIVE in staging and production.** The shared assistant reads current published business content, with sources, public-page availability and tenant privacy. All 371 tests/typecheck/build and read-only checks for both live environments passed. See [release evidence](docs/V1_3_142_RELEASE.md).

**Release source: v1.3.141 — verified LIVE in staging and production.** Stripe onboarding validates destinations and provides a browser continuation fallback. Actual staging button reached Stripe-hosted onboarding. First-time live merchant-account creation remains owner acceptance. See [release evidence](docs/V1_3_141_RELEASE.md).

**Release source: v1.3.140 — verified LIVE in staging and production.** Public Privacy Policy page linked from main navigation and footer. See [release notes](docs/V1_3_140_RELEASE.md).

**Release source: v1.3.137 — verified LIVE in staging and production.** White question cards/fields and permanent owner waiver deletion. The reviewed numbered media-release waiver participation-2 is active for Arcila Training in staging and production as of October 23, 2026; each other business retains its own version-specific review requirement. See [release evidence](docs/V1_3_137_RELEASE.md).

**Release source: v1.3.136 — verified LIVE in staging and production.** Add Client accepts the correctly generated initials + MMDDYY ID while preserving uniqueness and rollback safeguards. See [release evidence](docs/V1_3_136_RELEASE.md).

**Release source: v1.3.135 — verified LIVE in staging and production.** Owner-confirmed client email recipients are automatically approved within staging; each recipient has provider receipt evidence. See [release evidence](docs/V1_3_135_RELEASE.md).

**Release source: v1.3.133 — verified LIVE in staging and production.** Owners can edit current client profiles with linked membership/contact and returning-booking synchronization. Communications expose failure reasons and safe retries; the existing staging test email was recovered. See [release evidence](docs/V1_3_133_RELEASE.md).

**Release source: v1.3.132 — verified LIVE in staging and production.** Settings → Client communications syncs client contacts and sends customized emails with saved business branding. See [release evidence](docs/V1_3_132_RELEASE.md).

**Release source: v1.3.131 — verified LIVE in staging and production.** Green, editable owner checkboxes; service approval and question/team defaults honor saved choices. See [release evidence](docs/V1_3_131_RELEASE.md).

**Release source: v1.3.130 — verified LIVE in staging and production.** Business emails use current owner-selected colors and uploaded logo while retaining the shared sender. See [release evidence](docs/V1_3_130_RELEASE.md).

**Release source: v1.3.129 — verified LIVE in staging and production.** Fix bookable session removal, including recurring reschedules and scoped questions, while retaining customer records. See [release evidence](docs/V1_3_129_RELEASE.md).

**Release source: v1.3.128 — verified LIVE in staging and production.** Calendar → Team accountability provides private session/service assignments and an owner list with names, date and time. Removed tracking from Overview. See [release evidence](docs/V1_3_128_RELEASE.md).

**Release source: v1.3.127 — verified LIVE in staging and production; retained in v1.3.128.** Clients → Booking Status shows all incoming bookings across clients, with answers, timelines, payment tracking and filters. See [release evidence](docs/V1_3_127_RELEASE.md).

**Release source: v1.3.126 — verified LIVE in staging and production.** Per-member booking privacy, editable service/session default hosts and private owner tracking. See [owner setup and release evidence](docs/V1_3_126_RELEASE.md).

**Release source: v1.3.125 — verified LIVE in staging and production.** Settings → Questions is the single editor for all standard/custom registration questions, required/notification choices and service/session targeting. See [release evidence](docs/V1_3_125_RELEASE.md).

**Release source: v1.3.124 — verified LIVE in staging and production.** Persistent push configuration, subscription recovery and a private device test. See [push setup and verification](docs/V1_3_124_RELEASE.md).

**Release source: v1.3.123 — verified LIVE in staging and production.** Service booking coupons, client submission/approval emails and dated team accountability. See [release evidence and owner steps](docs/V1_3_123_RELEASE.md).

**Release source: v1.3.122 — verified LIVE in staging and production.** Owner membership payment invitations, monthly credits without rollover, Stripe recurrence controls, coupons, booking approval before payment, client payment timelines, optional media release and private team accountability.

**Release source: v1.3.121 — verified LIVE in staging and production.** Matching checkbox sizes and alignment for booking waiver and appointment-policy consent.

**Release source: v1.3.120 — verified LIVE in staging and production.** Owners can restrict each membership plan’s credits to selected services and session series.

**Release source: v1.3.119 — verified LIVE in staging and production.** White registration-status text and owner-managed waiver removal with retained evidence. New client IDs use initials + MMDDYY; existing IDs remain valid. See continuity for verified deployments; older release notes below are historical.

**Release source: v1.3.118 - Participation waivers.** Optional service waivers with business-only branding, electronic signatures, guardian consent, once-per-client identity storage, and private owner viewing/printing. Verify deployments independently.

**Release source: v1.3.118 — candidate, not yet verified LIVE.** Membership registration and secure checkout now create the same business-unique six-character Unique ID, booking identity and client-directory profile as a first-time booking; returning customers retain their IDs. Memberships remain payment-pending with zero sessions until paid. Owners can add, edit, require and scope custom questions by existing or new service, including mixed-service bookings and recurring sessions. Both environments use the same code but separate databases and provider configurations.

**Release source: v1.3.118 — candidate, not yet verified LIVE.**  direct membership registration and accurate Reports.** New membership registrations require no owner approval; unpaid registrations create pending-payment members with zero session credits and may continue to Stripe Checkout once that business is ready. Existing durable membership payment-confirmation emails are queued only after verified or owner-recorded payment; delivery depends on that environment's connected sender. Booking, scheduled, checked-in, completed, paid, canceled and no-show activity now have explicit Reports metrics, and reconciled Stripe booking receipts prevent missing or duplicate paid revenue. Forecast excludes already-paid and membership-covered appointments. Settings now exposes booking and membership questions, with a Memberships shortcut; the duplicated Booking page content category was removed (Page editor remains). Staging and production share code but NOT customer data, merchant accounts, or credentials. Verify both environments LIVE before declaring deployment.

**Release source: v1.3.118 — staging candidate.** Reports include detail dialogs for every metric, membership payment details and provider outcomes. A typed business-name/phrase confirmation resets all currently reported paid revenue across all dates, preserving financial receipts, source history, membership credits and Stripe idempotency. New payments appear normally. Verified Stripe invoices and owner-recorded membership payments/renewals queue durable plan-specific confirmation emails. Checks/deployment pending; production unchanged.

**Release source: v1.3.118 — VERIFIED LIVE in staging (2026-10-18 12:05:34 UTC).** Full sessions show “Session is now full” and block new bookings, pending requests and checkout. Capacity is refreshed on booking/review screens and rechecked server-side. Clients with an existing confirmed seat retain payment access. All 244 tests, typecheck and build passed locally/on Render. Public health ok / 1.3.107. Commit 4243f27950996ee010d05833923b582b39ffb9c2, deploy dep-dbaba6tg1s2s73bfkvo0. Production unchanged.

**Release source: v1.3.118 — VERIFIED LIVE in staging (2026-10-18 11:55:17 UTC).** All six History columns support ascending/descending sorting across filtered results; owners can select entries across pages and remove them from the activity view while operational records remain. A background reconciler automatically confirms eligible pending requests for currently unchecked services with existing capacity, availability and price safeguards, then queues the client payment link. Verified Stripe payment queues the client receipt. Production unchanged. Commit f794dde23f030696634203d772eaf7e2308b29e0; deploy dep-dbab5dk9v7es73frs3t0. All 244 tests, typecheck and build passed locally/on Render; public health is ok / 1.3.106. Runtime reconciled one pending unchecked request and Gmail accepted its payment-link email. Existing rollout delivery records include one submitted payment-confirmation email; provider acceptance is not proof of inbox delivery.

**Release source: v1.3.118 — VERIFIED LIVE in staging (2026-10-18 11:34:13 UTC).** Commit 17c97a3c5a9dbdfa4a6e3d3c85c8ec97456ede21; deploy dep-dbaarfk9v7es73fqprcg. All 243 tests, typecheck and build passed locally and on Render. Public health returns ok / 1.3.105. No production changes. Service Catalog Require Approval controls booking and immediate payment independently of notification routing. Existing pending requests for unchecked services can confirm atomically when the client clicks Make Payment. Production unchanged.

**Prior release: v1.3.104 — VERIFIED LIVE in staging (2026-10-18 04:00:54 UTC).** Commit 1bde2a4ac59bbc1c29f6338ec35427bdebe5b5cb; Render dep-dba473uq1p3s73a8nk20. All 241 tests, typecheck and build passed. Permanent registration reset and six-character allocation verified. Gmail accepted a booking confirmation and payment-link email for the exact saved test recipient. Guest/archived deletion isolation is included. Payment-confirmation logic passed automated verified-Stripe tests; no new payment was performed for live verification. Production untouched.

**Prior staging release: v1.3.103.**: permanent client deletion, session required/time controls, direct payment emails and labeled email buttons. History clearing affects the activity tab, preserving operational source records. Deployment verification is recorded in docs/CHATGPT_PROJECT_CONTINUITY.md.

# SelahFlow — current production and project continuity

**Release source: v1.3.118 (2026-10-17 UTC), promoted to production.** PR #37 merged tested staging features into main. Production is LIVE at commit 255b934aa848a5b135dfc2ac0438ce6133d32718, Render dep-db9l64rrjlhs73bq2ih0. Homepage, shared business navigation, registration payment controls, Gmail integration and checkout code are deployed; production provider credentials/authorization remain separate. All four active production businesses currently report canPay=false. Paid platform subscriptions and the proposed first-customer fee remain inactive.

**Prior verified staging release: v1.3.102 (2026-10-17 UTC).** Commit fda2dd290095bcc7db220edfdbefbeb1234d270b, Render dep-dba090e1egvs738s9dsg, LIVE 23:31:55 UTC. All 236 tests, typecheck and build passed; migration startup and prospective client email enablement verified. New client transactional emails may use submitted recipients; old jobs need their existing allowlist or an authenticated explicit retry. SMS remains paused. Owner-confirmed legacy ID replacement preserves reservations/history and updates current registration and unreviewed requests. Browser protection blocked the final legacy action; actual personal ID replacement and real email acceptance remain unverified. Production unchanged.

**For all future ChatGPT conversations and software changes, start with [AGENTS.md](AGENTS.md) and [docs/CHATGPT_PROJECT_CONTINUITY.md](docs/CHATGPT_PROJECT_CONTINUITY.md).** Keep plan benefits, session rosters, booking capacity, recurring schedules, client histories, owner settings, admin security and business data intact. Feature changes apply to **all current and future businesses** unless specifically scoped by the user. Each new functional release increments the patch number, and `VERSION` must equal `package.json`.

**What recently shipped:** v1.3.28 made business workspace cards open the correct business homepage; v1.3.29 delivered Free/Professional/Business plan detail cards plus server-enforced subscription entitlements (no active paid platform subscription checkout); v1.3.30 delivered clickable owner calendar sessions with private enrolled-client rosters. See `AGENTS.md` for more history and current limitations.

---

# SelahFlow Studio v1.3.12 — Platform administrator access hotfix

The primary platform administrator (`pbraza@gmail.com`) is automatically directed to `/admin/platform` after login, even when they also own Crawford. Non-administrator accounts requesting `/admin/platform` are directed to an informative `/admin/access-denied` page with an account-switch action instead of an unexplained Next.js 404. Logged-out users are sent to `/login?next=%2Fadmin%2Fplatform`.

The original platform_admins server-side permission checks remain intact. This is a routing/UX fix only and preserves all data, service and Web Push features introduced in v1.3.11.

# SelahFlow Studio 1.3.11 — Business-specific Web Push

Owners and designated team reviewers can enable native device/browser notifications using their own device in the business's secure dashboard. When a customer requests approval, SelahFlow delivers a Web Push message to the currently authorized reviewers for that business. Tapping opens the review UI but does **not** accept a booking. In-app bells display unread and pending requests, with separate read receipts for each reviewer. iPhone (iOS/iPadOS 16.4+) requires Safari → Share → Add to Home Screen, then permission from the installed Home Screen app. Android and modern desktop browsers can enable notifications normally.

**Technology:** RFC 8291 aes128gcm Web Push, VAPID JWT ES256 generated and encrypted with Node built-ins (no new package dependencies). Service worker at /sw.js, PWA manifest, per-business and per-reviewer PostgreSQL subscriptions, cached/read state on server only (no browser persistence of customer histories). Token-authenticated designated team reviewers register their own devices; revoked team links or reviewer changes prevent further pushes.

**Render secret setup:** `VAPID_PUBLIC_KEY` (base64url uncompressed EC P-256 point), `VAPID_PRIVATE_KEY` (base64url 32-byte scalar), and `VAPID_SUBJECT` (contact URI, e.g., `mailto:pbraza@gmail.com`). Keys must be generated as a matched pair and retained across deployments. Email and SMS remain independent. See docs/RELEASE_v1.3.11_WEB_PUSH.md.

# SelahFlow v1.3.10 — Email and SMS Booking Review Links

Select **Dashboard → Settings → Booking requests and reviewer notifications**. Enable booking approval, choose Business owner or a team reviewer, and tick **Send by email**, **Send by SMS**, or both. For the owner, enter a notification phone in E.164 format and optionally override the signed-in email. For team members, enter their email and phone under **Your team**, then save. A new customer booking creates a pending request and sends its details and a 72-hour review link to the designated recipient using connected providers. Click **Accept** or **Decline** on the linked page to make a decision.

**Production provider setup is mandatory for external delivery.** Add `RESEND_API_KEY`, `RESEND_FROM_EMAIL` (verified sender), `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_FROM_NUMBER` in the Render service environment. Without these secrets, channels show **Not configured**, and no email/text messages are sent; in-app notifications continue working. Providers may require sender verification and compliant SMS registrations. A submitted message means the provider accepted the request, not that the recipient's device delivered it.

See `docs/RELEASE_v1.3.10_OUTBOUND_APPROVALS.md`.

# SelahFlow v1.3.9 — Appointment review notifications

The business owner can enable booking approvals in Dashboard → Settings, designate themselves or a team member reviewer, and set simultaneous booking slot limits for every service. Incoming requests appear in the dashboard while it is open; an authorized staff reviewer may receive a private 30-day link for the dedicated review inbox. Pending online requests do **not** reserve times, appear as confirmed appointments, or collect payment. After acceptance, appointment and staff calendar slots are saved transactionally after conflict checks. A decline creates no calendar booking.

The business registration dropdown is now alphabetized by category label.

See docs/RELEASE_v1.3.9_BOOKING_APPROVALS.md for complete behavior and safeguards.

# SelahFlow Studio v1.3.8 — Business marketplace and administrator directory

All **approved, active** businesses are discoverable at `/discover`. Database migration 006 publishes previously unlisted active businesses; businesses still pending registration, declined or suspended remain private.

The authenticated platform dashboard at `/admin/platform` now includes clickable business cards for **all accounts**, with a protected drilldown into owner information, business type, service catalogs, staff and customer booking history. Details are never returned to anonymous visitors or ordinary business owners. The main "Businesses" and "Listed businesses" metric cards link to the directory.

Businesses with no long-term service catalog or historical term enrollments have **no term-service tracking panel**. The platform's aggregated term-service section also disappears when there are no recorded term enrollments.

See `docs/RELEASE_v1.3.8_MARKETPLACE_ADMIN.md` for verification steps and scope.

# SelahFlow Studio v1.3.7 — All business registrations require approval

The **primary administrator** approves every new application in /admin/platform. New signups are `pending` and redirected to /registration-status. They cannot use private studio APIs or public booking until approved. Approval atomically makes the business `active` and `is_listed=true` so it appears in /discover automatically.

Signup supports broad service-industry categories plus 50-state dropdowns (and DC). Owner Settings supports minute/hour appointment service durations and separately tracked day/week/month/year services. Monthly and annual service enrollments, their start/renewal dates and statuses are visible to business owners and as aggregated counts to platform administrators. Term-service tracking is manual; Stripe recurring charges are still not active.

Full rollout and architecture: docs/RELEASE_v1.3.7_APPROVAL_AND_TERMS.md

# SelahFlow v1.3.6 — Business-wide themes and addresses

**Current release: 1.3.6.** Independent saved business themes apply to all owner dashboard views, dialogs, business profile, public business homepage, and booking screens. No changes to platform administration or shared SelahFlow branding.

Owners can type a business street address in **Dashboard → Settings** or **Business Profile**. Suggestions come from OpenStreetMap Photon with a 650ms client debounce, server-side per-owner throttling, an upstream limit, a ten-minute cache, explicit attribution, and manual-entry fallback. Public location displays include **Google Maps Directions** links (no Google API key required). Coordinates are not stored; the selected address, city and region remain in existing owner/business settings.

**Capacity note:** `photon.komoot.io` is a public demo best suited to development and light usage. It has no uptime or high-volume guarantee; use a hosted or self-managed geocoding provider for commercial scale. See docs/RELEASE_v1.3.6_BUSINESS_THEMES_ADDRESSES.md.

# SelahFlow Studio v1.3.5 — Full theme personalization

Owners can choose 20 presets and edit 19 HEX color roles or use a fully custom palette, plus select separate heading and body fonts from 12 options. Changes publish to the business's own public page, booking flow and owner dashboard without affecting the SelahFlow platform or other businesses. Accessible text colors are computed automatically. No migration or data reset. See docs/RELEASE_v1.3.5_THEMES.md.

# SelahFlow v1.3.4 — Password Minimum of Six Characters

This maintenance patch aligns password creation, change, administrator invitation, login and startup at a minimum of six characters. Existing v1.3.3 features and all account/business data remain untouched. Use long, unique passwords for stronger security.

# SelahFlow v1.3.3 — Owner Controls

New business-specific colors, logo uploads, descriptions, service catalog + team editors, server-enforced team subscription caps, self-service password changes, and primary administrator invitations. The original Crawford data remains intact. The primary administrator email is pbraza@gmail.com; passwords are not embedded in source, and new passwords must be at least 6 characters. Paid subscription activation is not implemented.

See [v1.3.3 guide](docs/RELEASE_v1.3.3_OWNER_CONTROLS.md).

# SelahFlow Studio v1.3.2 — Platform and per-business routing

Main platform: https://selahflow.onrender.com/
Crawford public business page: /crawford
Crawford private dashboard: /studio/crawford
Crawford booking: /book/crawford
Business dashboard: /studio/{slug}
Customer booking: /book/{slug}
Crawford database records and existing SQL migrations remain unchanged.

# SelahFlow Studio — Version 1.3.1 Branding Update

v1.3.1 applies the Pause & Flow identity to the existing v1.3 platform. See [branding release and validation](docs/BRANDING_UPDATE_v1.3.1.md). Functional scope and the approved v1.3 roadmap remain unchanged.

SelahFlow is expanding from the original single-studio product into a multi-business booking platform. Version 1.3 is a development branch with registration, business booking slugs, marketplace directory moderation, owner business profiles and platform administrator summary counts. **It has not been verified or deployed to your Render production environment.**

**Important:** v1.3 does not process Stripe payments, bill paid subscriptions, collect marketplace referral commissions, send SMS, or run generative AI/voice. The published /pricing figures are a proposed business model, not live payment plans. See [v1.3 roadmap](docs/RELEASE_v1.3_ROADMAP.md). Do not publicly launch registration without email verification and security review.

Existing production v1.2 instructions and original /book booking flow are retained below for compatibility, but any statement below describing the app as exclusively single-business refers to the earlier v1.2 scope.


A standalone hair salon and barbershop management app for your own GitHub repository and Render account.

**No ChatGPT integration, ChatGPT login, Sites hosting, OpenAI API key or AI-provider dependency is required.** This ZIP is the source project. It has not been uploaded to your GitHub account or deployed to your Render account.

Start with [DEPLOY_RENDER.md](DEPLOY_RENDER.md).

## Included
- Public `/book` page with live availability, server-confirmed bookings and confirmation printing.
- Charcoal/navy/steel-blue theme and a dashboard button to copy the customer link.
- Owner email/password login, password hashing, 12-hour server-side sessions, logout and database-backed login throttling.
- Multi-service appointment creation, staff qualification matching, server-checked available times and cleanup buffers.
- PostgreSQL transactions and a unique owner/date/staff/minute reservation constraint to reject overlaps.
- Calendar, client directory, check-in, completion, cancellation and appointment CSV exports.
- Editable salon name, contact information, service prices/durations, staff names, hours and cancellation policy.
- Manual cash-sale recording with service/retail revenue reporting; appointment values remain separate from paid revenue.
- Deterministic guided FAQ assistant using configured services, hours and policy, with saved human-handoff requests.
- Clearly labeled sample appointments; samples are never saved as actual bookings or financial transactions.

## Current scope
This is a single-owner, single-business first release. Customers can book at `/book` without logging in. The owner dashboard remains protected. There are no customer accounts or customer self-service cancellation/rescheduling yet. The receptionist is a guided FAQ assistant, not generative AI. Additional production features from the master prompt remain unimplemented: customer/staff accounts and roles, staff breaks/holidays/time off, rescheduling, resource/chair capacity, checkout holds, provider payments/deposits/refunds, SMS/email reminders, true AI/voice, inventory ledger, packages, memberships, gift cards, full expenses/profit accounting, and multi-location/tenant onboarding. Do not represent those as active features.

Hours apply every day in America/New_York; configure daytime hours only. Booking durations and buffers use 15-minute increments. Existing bookings keep their original quoted price and reserved buffer. A settings change that alters a price/duration while booking is open rejects stale confirmation and asks for review.

Cash checkout uses the current catalog and a single configured tax rate. Product unit cost is snapshotted when a sale is recorded. Inventory is not decremented. Completed appointments are not automatically marked paid. The booked-time ratio uses opening hours, not fully adjusted staff utilization. Gross/net profit are intentionally unavailable until all required costs are recorded.

## Stack
Next.js + React + TypeScript, Node.js, PostgreSQL (`pg`). Standard npm commands; no proprietary hosting adapter. Keep PostgreSQL data outside the web service filesystem so deployments do not erase records.

## Local development
1. Install Node 22.22 or another supported Node 22/24 release and PostgreSQL 17+.
2. Copy `.env.example` to `.env.local`.
3. Set a local `DATABASE_URL`, your `ADMIN_EMAIL`, and a unique `ADMIN_PASSWORD` of at least 6 characters.
4. Run `npm ci`.
5. Run `npm run db:migrate`.
6. Run `npm run dev` and open `http://localhost:3000`.
7. Sign in with your configured credentials.

The database migration requires PostgreSQL, not SQLite. Startup migrations are versioned and protected by a PostgreSQL advisory lock. Changing ADMIN_EMAIL or ADMIN_PASSWORD and restarting updates the same owner account and invalidates existing sessions; appointments remain attached to the same owner ID. There is no email password-reset provider.

## Commands
- `npm run dev` — local development
- `npm run typecheck` — TypeScript validation
- `npm test` — schema, transaction, password/session helper and origin tests
- `npm run build` — production Next.js build
- `npm start` — migrate database, provision owner, start on PORT (default 3000)
- `npm run db:migrate` — apply pending migrations and provision/update owner

## Data and access
Every owner studio API action requires a valid session. The separate public `/api/booking` endpoint permits only catalog retrieval, availability lookup and new booking creation. It never returns client records, owner email, sales, costs or internal events. Public booking adds database rate limits and a hidden anti-bot field; it does not include CAPTCHA or email identity verification. User IDs come from server-side sessions, never browser identity headers. The owner page redirects to login when unauthenticated; API data is not returned to anonymous callers. State-changing endpoints require same-origin requests. Passwords use salted scrypt, and the database stores only hashes of random session tokens. Production cookies are Secure and HttpOnly. Use HTTPS in production. No third-party payment credentials are collected.

Database access is internal-only in render.yaml (`ipAllowList: []`). Configure backup/restore retention in your Render database before using real customer records. Never commit `.env.local`, credentials, database dumps, `node_modules`, or `.next`.

## Release numbering
This is **version 1.3.1**, the branding and favicon patch for the v1.3 platform. The planned v1.4 feature milestone has not been released. See CHANGELOG.md. Replace source files in the existing repository when upgrading; preserve the Render database and apply additive migrations. Do not restore an older source version across incompatible migrations without a migration plan.

## Acceptance checks after deployment
Sign in, create a test appointment, refresh and confirm it persists; open a second browser session and confirm the same slot cannot be double-booked; cancel it and confirm capacity is released. Record a test cash sale only if clearly kept separate from real business records. Sign out and verify `/api/studio` returns 401. Verify the custom domain origin after setting APP_URL. Complete these checks in your actual Render account before opening operations.

## Sharing the booking link
Deploy this release to the existing Render web service. Use **Copy customer link** in the sidebar or open your normal app URL with `/book` appended. Example only: `https://YOUR-SERVICE.onrender.com/book`. Do not share the owner login credentials. The owner appointment list refreshes every 30 seconds while outside Settings, or immediately on page refresh.
