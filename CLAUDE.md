# Vacation Management App — Build Specification

> This is the specification Claude Code worked from, updated along the way. Notes about the assignment and
> its delivery were left out.

Read this file fully before writing code. Order of authority when sources disagree:

1. the client's original brief, which is not in this repository
2. section 11 of this file, the decisions made with the project owner
3. the other sections of this file
4. your own assumptions

---

## 0. Non-negotiable constraints

These come from the client.

| Area | Required | Forbidden |
|---|---|---|
| Frontend | Vue 3, Vue Router, **Vuex**, Axios | Pinia, React |
| UI | shadcn-vue + Tailwind CSS | any other component library |
| Backend | Node.js + TypeScript on **Common Event Framework (CEF)** | **Express.js** |
| Database | PostgreSQL + **TypeORM** | any other ORM |
| Infra | native local Postgres | **Docker / docker-compose** |
| Patterns | plain service layer | **the Command pattern** |

Note on Vuex: it is the older Vue state library, superseded by Pinia. Use Vuex anyway.
Note on the Command pattern: do not introduce a CommandBus, command handlers, or
`*.commands.ts` files. Business logic goes in plain service modules.

Repository layout:

```
/backend     Node.js API on CEF        (own package.json)
/frontend    Vue 3 application          (own package.json)
/screenshots PNG captures of every screen
README.md
```

Each folder must install and run independently.

---

## 1. CEF — read this before touching the backend

**You almost certainly do not know this framework. Do not guess its API.**

CEF (`commoneventframework` on npm) is an AWS Lambda event framework, not an HTTP
server framework. The common failure mode for an AI assistant on this project is to
write Express-style code — `app.get()`, `req`/`res`, middleware chains. That is wrong
here.

What is known about its shape:

- `npx cef-init` scaffolds a backend.
- Routes are declared in **`src/root.yaml`** in OpenAPI format, not in code.
- `src/index.ts` is a single Lambda-style handler entry point, plus a local dev server.
- A handler registry is generated into `src/generated/HandlerRegistry.ts`. **Never edit
  it by hand.** It is regenerated from `root.yaml`.
- The generator is invoked by `cef-gen-handlers`. If `npx cef-gen-handlers` fails,
  call the script directly:
  `node ./node_modules/commoneventframework/dist/script/generateHandlerRegistry.js`
- Each route has an **input parser** (authentication + validation) and then a **handler**.
- CEF serves generated API docs at **`/doc`**.
- CEF's `Response` class always JSON-stringifies the body. For raw output, a handler can
  return a plain `{ statusCode, headers, body }` object instead (see section 11).

**Required first step:** before writing any backend feature code, read the package's
own type definitions and any README under `node_modules/commoneventframework/`.
Derive the real API from there. If something in this section contradicts what you find
in the package, the package is right — and say so in the chat.

---

## 2. Data model (TypeORM entities)

### User
| field | type | notes |
|---|---|---|
| id | uuid | PK |
| email | string | unique |
| passwordHash | string | bcrypt |
| firstName, lastName | string | |
| role | enum | `REQUESTER` \| `VALIDATOR` |
| annualAllowance | int | default 25, used by the balance feature |
| createdAt | timestamp | |

### VacationRequest
| field | type | notes |
|---|---|---|
| id | uuid | PK |
| userId | uuid | FK → User |
| startDate | date | date only, no time |
| endDate | date | date only |
| reason | text | nullable |
| status | enum | `PENDING` \| `APPROVED` \| `REJECTED` \| `CANCELLED` |
| decisionComment | text | nullable, mandatory on reject |
| decidedById | uuid | nullable, FK → User |
| decidedAt | timestamp | nullable |
| createdAt, updatedAt | timestamp | |

### RequestStatusHistory  *(custom feature 3)*
| field | type |
|---|---|
| id | uuid |
| requestId | uuid FK |
| fromStatus | enum, nullable |
| toStatus | enum |
| actorId | uuid FK |
| comment | text, nullable |
| createdAt | timestamp |

### Notification  *(custom feature 4)*
| field | type |
|---|---|
| id | uuid |
| userId | uuid FK |
| requestId | uuid FK |
| type | enum: `REQUEST_APPROVED` \| `REQUEST_REJECTED` |
| readAt | timestamp, nullable |
| createdAt | timestamp |

### Holiday  *(custom feature 5)*
| field | type |
|---|---|
| id | uuid |
| date | date, unique |
| label | string |

Use **date-only** columns for vacation dates. Storing timestamps invites timezone bugs
that will show up in the calendar.

### Seed data
**5 Requesters and 2 Validators** (the client asks for at least 3 and 1), with known passwords
documented in the README. Seed about 14 vacation requests, dated relative to the day the seed
runs, across the current and next month and in every status, so the calendar and the validator
dashboard look alive on first run and in the screenshots.
Seed the Israeli public holidays of 2027.

---

## 3. Business rules

All of these are enforced **on the backend**. Frontend validation is a convenience layer
only, never the source of truth. Each rule lives in the service layer and has at least
one test.

1. `endDate >= startDate`. A one-day vacation is valid.
2. No overlapping requests for the same user. Overlap is checked against existing
   `PENDING` and `APPROVED` requests; `REJECTED` and `CANCELLED` ones do not block.
3. No vacation request may start in the past, whether created, edited or approved. A late request can
   still be rejected.
4. Only `PENDING` requests can be edited or cancelled, and only by their owner.
5. Rejecting a request requires a non-empty comment.
6. Only a `VALIDATOR` may approve or reject. A validator must not approve their own request.

7. A request must contain at least one working day, otherwise 409 `NO_WORKING_DAYS`.

Rule 6's second clause and rule 7 are not in the client's list; add them, and mention them in
the README as deliberate additions.

---

## 4. API surface

Authentication is JWT, carried in an `HttpOnly` cookie (see section 11). The token carries
`userId` and `sessionVersion`; the role is read from the database on every request. Every route except login and logout requires a valid token; role checks happen in the input parser, not in the handler body.

**Auth**
- `POST /auth/login` → `{ user }`, and sets the session cookie. The token is never in the body.
- `POST /auth/logout` → ends every session of the user and clears the cookie
- `GET /me` → current user

**Requester**
- `POST /vacation-requests`
- `GET /vacation-requests/mine` — supports status filter
- `GET /vacation-requests/:id` — owner or validator only
- `PATCH /vacation-requests/:id` — owner, pending only
- `POST /vacation-requests/:id/cancel` — owner, pending only

**Validator**
- `GET /vacation-requests` — filters: `status`, `userId`; pagination: `page`, `pageSize`;
  returns `{ items, total, page, pageSize }`
- `POST /vacation-requests/:id/approve` — body requires `updatedAt`, as read by the validator
- `POST /vacation-requests/:id/reject` — body requires `updatedAt` and `comment`

**Calendar (both roles)**
- `GET /calendar?from=YYYY-MM-DD&to=YYYY-MM-DD`
  Returns approved and pending vacations in the range, each with employee name, dates,
  working-day count and status. Rejected and cancelled requests are never returned.
  The response also carries `today`, `weekendDays` and `holidays`, so the frontend never
  recomputes them.

**Custom features**
- `GET /me/balance[?year=]` → `{ year, annualAllowance, used, pending, remaining }`. With optional `startDate`
  and `endDate`, it also returns the working days of that range and whether it exceeds the
  allowance.
- `GET /me/best-dates` → `{ items }`, up to three vacations around a public holiday
- `GET /calendar/coverage?from=&to=` → who else is already away in that window (validator only)
- `GET /vacation-requests/:id/history`
- `GET /notifications` and `POST /notifications/:id/read`

Errors return a consistent shape: HTTP status plus `{ error: { code, message } }`.
Validation failures are 400, auth failures 401, role failures 403, missing 404,
business-rule violations 409 with a machine-readable `code`. Someone else's request answers 404, like
one that does not exist. Too many sign-in attempts or new requests: 429.

---

## 5. The five custom features

The client requires at least 5 features that are not in the brief, each documented in the
README with **what it does, why it was built, and how to try it**. These five are chosen
because each fills a visible gap in the brief and reuses work already needed elsewhere.

**1. Vacation balance per employee.** The brief never says how many days anyone is
entitled to. Track `annualAllowance`, compute days used and days pending, show the
remaining balance on the requester dashboard, and warn (do not block) when a new request
would exceed it.

**2. Team coverage warning for the validator.** When a validator opens a pending request,
show how many other people are already away on those dates, and who. This is the question
a validator actually asks before approving. It reuses the calendar query.

**3. Status history / audit trail.** Every status transition is recorded with actor,
timestamp and comment, written in the same transaction as the status change. Shown on the
request detail page. Matters in HR tooling, where "who approved this and when" is a real
question.

**4. In-app notifications.** A requester currently has no way to learn their request was
decided; they have to go and look. Create a notification on approve and reject, show an
unread badge in the navigation, mark as read on click.

**5. Working-day count excluding weekends and public holidays.** The brief already
requires showing a number of vacation days. Counting calendar days is wrong in practice.
Implement one `countWorkingDays(start, end)` helper, exclude weekends and seeded holidays,
and use it in the balance, the coverage warning and the calendar detail.

**6. Best dates** (added 26 December). `services/bestDates.ts` suggests up to three vacations that make the
most of a public holiday, within the balance and away from the person's own requests. Postcards on the form.

**7. Validator overview.** Waiting for a decision, off today, leaving in the next 7 days (`TeamOverview.vue`).

Features 1, 2 and 5 deliberately share the same working-day helper. Do not duplicate it.

---

## 6. Frontend

Screens:

- **Login** — the only unauthenticated route.
- **Requester dashboard** — my requests, status chips, balance summary, empty state.
- **New / edit request** — date picker with a real calendar UI: month navigation, past
  dates disabled, end date not before start date, selected dates clearly displayed.
- **Request detail** — dates, working-day count, status, decision comment, status history.
- **Team calendar** — month view mandatory, week view if time allows. Current day
  highlighted. Each vacation shows the employee name. Approved and Pending visually
  distinct; Rejected never shown. Clicking a vacation opens its details. A validator can
  approve or reject a pending request directly from here; a requester cannot.
- **Validator dashboard** — all requests, filter by status and by user, pagination,
  approve / reject with a mandatory comment on reject.
- **Notifications** — list and unread badge.

Routing: a global guard redirects unauthenticated users to login; a role guard keeps
requesters out of validator-only routes. Vuex holds auth state, current user and
notification count.

UI quality is a high priority for the client:

- One consistent design language across every screen: spacing scale, type scale, colour
  tokens, button variants. Define it once in the Tailwind config and use it everywhere.
- Every asynchronous view has three states implemented, not just the happy one:
  **loading**, **empty**, **error**.
- Every mutating action gives visible feedback: a disabled button while in flight, then a
  success or error toast.
- Destructive or irreversible actions (cancel a request, reject) ask for confirmation.
- Responsive down to a phone width. The calendar needs a deliberate mobile layout, not a
  squeezed desktop grid.

---

## 7. Tests

Backend tests covering, at minimum, every business rule in section 3 — including the
failure paths and unauthorized operations:

- each rule's violation returns the right status and error code
- a requester cannot approve or reject
- a user cannot edit or cancel someone else's request
- a non-pending request cannot be edited or cancelled
- a reject without a comment is refused

Tests run from a documented command and against a test database, not the dev one.

---

## 8. Working conventions

**Commits.** Commit per logical step with a clear English message. Never squash the whole build
into one commit at the end.

**Known limitations** to state honestly in the README:
- the sign-in limit is per email, not per IP address: someone can block a colleague's sign-in for 15
  minutes. A per-address limit belongs at the gateway.
- CEF's local server still answers `Access-Control-Allow-Origin: *`, without credentials, and reads a
  whole body before our size limit applies.
- editing a pending request is not recorded in the status history.
- frontend tests cover only the calendar layout logic; the screens were checked in a browser.
- anything genuinely unfinished — say so rather than hide it.

---

## 9. Build order

Do not build breadth-first. Finish and verify each stage before moving on.

1. **De-risk.** Scaffold CEF, start the dev server, confirm `/doc` responds, confirm
   Postgres connects. Nothing else until this works.
2. **Backend.** Entities → migrations → seed → auth → business-rule service → tests →
   endpoints. Stage is done when `/doc` lists every endpoint and the test suite is green.
3. **Frontend shell.** Vue + Tailwind + shadcn-vue, auth, router guards, Vuex store.
4. **Requester flow**, then **validator flow**.
5. **Calendar.** The hardest screen. Do not leave it last.
6. **The five custom features.**
7. **Polish pass** across every screen for consistency and the three states.
8. **Screenshots and README.** Check the README by reinstalling from scratch.
9. **Week view**: done, `/calendar?week=YYYY-MM-DD`.

Stop after stage 4 so the project owner can approve the visual style before the calendar.

---

## 10. README contents

Required by the client:

- Installation, how to run backend, how to run frontend
- Database setup, how to run migrations, how to seed demo users (with credentials)
- How to run the tests
- The five custom features: what, why, how to try
- Technical decisions and architecture
- Known limitations
- **How AI was used**, with at least one concrete example of correcting or challenging
  an AI-generated suggestion
- A screenshot gallery referencing `/screenshots`, with a short caption per screen

---

## 11. Decisions

Agreed with the project owner on 25 December 2026.

**Cancellation.** Cancelling sets the status to `CANCELLED`; the row is never deleted, so the
history survives. The validator's status filter lists the client's three statuses first. README:
deliberate addition.

**Country settings.** Israel by default, never hard-coded in the logic: `WEEKEND_DAYS` (Friday,
Saturday) and `TIMEZONE` (`Asia/Jerusalem`) are configuration, holidays are rows in the database.
The week starts on Sunday. README: explain why, the parent group being French. There is no Israeli
public holiday in December or January, so the README example for feature 5 is 18 to 22 April 2027:
4 working days instead of 5, because of Passover.

**Session.** The owner refuses any storage a script can read, so no `localStorage`.
- Cookie: `HttpOnly`, `SameSite=Strict`, `Path=/`, 8 hours, `Secure` in production. No refresh.
- The frontend calls the API through the Vite proxy, on the same origin. It learns who is logged in
  from `GET /me`; Vuex holds the user, never the token.
- XSS: `v-html` is banned by ESLint, and a CSP sets `script-src 'self'`.
- The user is read on every request: a removed role, a deleted account or a sign-out applies at once.
- Ten sign-in attempts per email every 15 minutes, then 429.
- CSRF: `SameSite=Strict`, and every write whose content type is not JSON is refused.
- If the cookie turns out not to work, stop and ask. Do not fall back to `localStorage`.

**Security review, 26 December 2026.** `JWT_SECRET` needs 32 characters. Anything but
`NODE_ENV=development` counts as production: `Secure` cookie, no `/doc`, no seed. CEF's built-in
routes answer 404. A decision carries the `updatedAt` the validator read, otherwise 409
`REQUEST_CHANGED`. A vacation ends at most two years ahead (`TOO_FAR_AHEAD`), 30 new requests a day
per user. The database refuses to delete a user or a request that has a history. `overrides` in the
backend `package.json` replace the vulnerable packages of CEF. README: list these as deliberate.

**Balance.** Calendar year, no carry-over. `remaining = annualAllowance - used`; `pending` is shown
separately. Warn, without blocking, when `used + pending + requested > annualAllowance`. A request
across two years is split by clamping its dates to each year.

**Validators** can also request their own vacation, but never approve or reject it.

**Privacy.** On the calendar, colleagues see exactly the client's four fields: employee name, dates,
number of vacation days, status. The reason and the decision comment are for the owner and the
validators only. The ids are null for everyone else.

**Dates.** `YYYY-MM-DD` strings from the database to the screen, never a timestamp, and never
`new Date()` on such a string without an explicit time zone. Run the test suite under two time
zones.

**Date picker.** A real calendar component from shadcn-vue, never a bare `<input type="date">`.
The month calendar itself is built in the project, without a calendar library.

**Concurrency.** Creating or editing a request locks the user's row, so two simultaneous requests
cannot overlap.

**Interface.** English, light theme only. Statuses differ by colour and by icon; pending vacations
have a dashed outline and stripes on the calendar.

**Design, 26 December 2026.** The owner found the first version too plain and wants a bold, modern
look. One idea everywhere: a seaside landscape whose sky follows the month.
- `SeaScene.vue` draws it in SVG and CSS, `lib/skies.ts` holds the colours: four seasons, blended into
  twelve months. The height of the water is the `--sea` variable.
- A request is a boarding pass: `TripTicket` in the list, `TripArt` on top of the detail page, the form
  and the dialogs, `TripRoute` for the dates.
- The balance is a sun that crosses an arc as the days are used (`VacationHero`).
- White surfaces use the `panel` utility. Titles are in Bricolage Grotesque, the rest in Geist.
- No animation library: CSS and `@vueuse/core` only, all of it off with `prefers-reduced-motion`.
- Text on a sky keeps a contrast of 4.5 (3 for large titles) in all twelve months. Measure again after
  any change to `skies.ts` or to the gradient of `SeaScene`.

**Tooling.** npm and TypeScript on both sides, TypeScript 5 on the backend. PostgreSQL 17 through
Homebrew, with separate dev and test databases. Vitest against the real test database, calling the
CEF handler so that authentication and roles are tested too.

**Git.** One commit per logical step, under the GitHub account `ShaiMegui` with its noreply address.
Never push without an explicit OK.

**Readability.** Prefer the plain, readable solution over the clever one.

### What the CEF 1.0.21 source shows

Tested on the CEF dev server, with some dependencies stubbed:
- `Set-Cookie` passed in the `Response` headers reaches the client.
- The dev server parses request cookies, then drops them: `event.cookies` is undefined. Read
  `event.headers.cookie`.
- `PATCH` is routed, but missing from the CORS methods, and the dev server answers `OPTIONS` itself.
  Hence the Vite proxy.

Read in the source, still to be tested:
- The generated `src/index.ts` does not await input parsers. An async parser that returns a 401 would
  be ignored, so add `await`.
- The generated `src/index.ts` returns raw errors in the 500 body. Replace it with the error shape of
  section 4, so database errors never leak.
- An object with a `statusCode` is returned as is, so raw text responses are possible.
- The README documents `--port 8088`, but the code reads the port right after `--local`:
  `--local 8088`.
- Routes match in the order of `root.yaml`: declare `/vacation-requests/mine` before
  `/vacation-requests/:id`.
- The bundler used by `cef-build` does not emit decorator metadata: give every TypeORM column an
  explicit type.
