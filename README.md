# 🌿 Food Rescue

Anti-food-waste web platform. **Donors** (bakeries, restaurants, shops) publish their surplus food, **associations** reserve it, and the food is collected instead of thrown away.

> **Current state: front-end only, with FAKE data.** There is no real database yet. Everything is saved in the browser (localStorage), so you can try every feature. The fake database lives in **one place** (`core/services/mock-db.service.ts`) and is designed to be replaced by Supabase later (see [Moving to Supabase](#moving-to-supabase)).

---

## 1. The three roles

| Role | How to get it | What they can do |
|---|---|---|
| **Visitor** | nothing to do | See the home page, browse and search offers, see an offer's details |
| **Donor** | Sign up, choose "Donateur" | Publish / edit / close / delete offers, confirm or refuse reservations, confirm the pickup, see the history |
| **Association** | Sign up, choose "Association" | Reserve a quantity of an offer, follow and cancel reservations, see the donor's contact after confirmation |
| **Admin** | **Cannot self-register.** Created by hand in the database | See statistics, deactivate / reactivate accounts, hide / show offers (moderation) |

User guides for each role are in [`docs/`](docs/):
[donor](docs/user-guide-donor.md) · [association / reservations](docs/user-guide-association.md) · [admin](docs/user-guide-admin.md)

## 2. The main flow

```
Donor publishes an offer ─▶ Association asks for a quantity ─▶ Donor confirms ─▶ Association collects ─▶ Donor marks "collected"
        (open)                    (pending, stock -N)             (confirmed)                                   (collected)
                                          │
                                          └─ if refused / cancelled ─▶ stock +N goes back to the offer
```

## 3. Tech stack

| Tool | Why |
|---|---|
| **Angular 19** (standalone components, signals, new `@if/@for` syntax) | Main framework. No NgModules: simpler to read. |
| **Angular Router** (lazy loaded pages, functional guards) | Navigation + role protection |
| **Reactive Forms** | Forms with validation |
| **Tailwind CSS 4** | Styling with utility classes. Colors are defined once in `src/styles.css` |
| **localStorage** (temporary) | Saves the fake database in the browser |
| **Supabase** (planned) | Real auth, database, image storage |
| **Vercel** | Hosting (`vercel.json` is included) |

## 4. Project structure

```
src/app/
├── app.component.ts        Frame of every page: navbar + page + footer + toasts
├── app.config.ts           Global setup (router options)
├── app.routes.ts           ALL the pages and who can open them (lazy loaded)
│
├── core/                   The "brain" of the app. No screens here.
│   ├── models/             TypeScript types: User, Offer, Reservation, ActionResult
│   ├── data/mock-data.ts   The fake data (users, offers, reservations)
│   ├── services/           Business logic (one service per topic)
│   │   ├── mock-db.service.ts      The fake database (3 lists + localStorage)  ← replaced by Supabase later
│   │   ├── auth.service.ts         Login, sign up, logout, current user
│   │   ├── offer.service.ts        Offers: list, create, edit, close, delete, hide
│   │   ├── reservation.service.ts  Reserve, confirm, refuse, cancel, collect, contact privacy
│   │   ├── user.service.ts         Admin: activate / deactivate accounts
│   │   ├── stats.service.ts        Numbers for the home page and admin
│   │   └── toast.service.ts        Small success / error messages
│   ├── guards/auth.guard.ts        authGuard, roleGuard('donor'), guestGuard
│   └── utils/              Small helpers (categories, badges, dates, expiry rules)
│
├── features/               One folder per area of the site = the pages
│   ├── home/               Home page
│   ├── auth/               Login + sign up
│   ├── offers/             Offers list (search + filters) and offer detail + reservation form
│   ├── donor/              Donor space (requests, my offers) + publish / edit form
│   ├── association/        "My reservations"
│   ├── admin/              Dashboard, users, moderation
│   ├── profile/            Edit my profile
│   └── not-found/          404 page
│
└── shared/                 Reusable pieces used by several pages
    ├── components/         navbar, footer, offer-card, offer-image, reservation-card,
    │                       status-badge, stat-card, empty-state, toast-container
    └── pipes/time-left.pipe.ts   "Il reste 2 h 15"
```

**Reading tip:** to understand a feature, open its page in `features/` (`.ts` = logic, `.html` = what you see), then follow the service it calls in `core/services/`.

## 5. Data (what Supabase tables will look like)

Defined in `core/models/`. Each model becomes one table.

**`users` → `profiles`**: `id`, `email`, `role` (`donor` | `association` | `admin`), `name`, `phone`, `address`, `city`, `businessType`, `active`, `createdAt`
(the fake `password` field disappears: Supabase Auth handles passwords)

**`offers`**: `id`, `donorId`, `title`, `description`, `category`, `imageUrl`, `totalQuantity`, `availableQuantity`, `pickupDeadline`, `mapsUrl`, `city`, `status` (`open` | `closed` | `hidden`), `createdAt`

**`reservations`**: `id`, `offerId`, `associationId`, `quantity`, `status` (`pending` | `confirmed` | `refused` | `cancelled` | `collected`), `message`, `createdAt`, `updatedAt`

"Expired" and "sold out" are **not stored**: they are calculated from `pickupDeadline` and `availableQuantity` (`core/utils/offer.utils.ts`).

## 6. Business rules and where they are implemented

| Rule | Where |
|---|---|
| An offer is public only while open, not expired and quantity > 0 | `offer.utils.ts → isAvailable()` and `OfferService.publicOffers` |
| Quantity is taken **immediately** when an association asks | `ReservationService.reserve()` |
| An association cannot reserve more than what is left | `ReservationService.reserve()` (+ max in the form) |
| Refused or cancelled reservation gives the quantity back | `ReservationService.refuse()` / `cancel()` → `giveBack()` |
| Only the donor who owns the offer can edit, close, delete, confirm, refuse | `OfferService` / `ReservationService` (they receive the donor id and compare) |
| Cannot lower the total below what is already reserved | `OfferService.update()` |
| An offer with reservations cannot be deleted (close it instead) | `OfferService.remove()` |
| Phone + address are shared only after confirmation | `ReservationService.contactFor()`; `ReservationDetails` never contains a phone |
| Nobody can sign up as admin | `AuthService.register()` and the sign-up page only offers two roles |
| Expired offers: "archived" = filtered out by date (no scheduled job) | `isExpired()` / `publicOffers` |
| Deactivated accounts cannot log in and their offers disappear | `AuthService.login()`, `OfferService.publicOffers` |
| Pages are protected by role | `app.routes.ts` + `core/guards/auth.guard.ts` |

> ⚠️ Guards and checks in Angular only protect the **screen**. With Supabase, the same rules must be repeated in the database (Row Level Security + functions), because anyone can call the API directly.

## 7. Authentication and guards

- `AuthService` keeps the connected user in a **signal** (`currentUser`). The user id is saved in localStorage so you stay logged in after a refresh.
- `authGuard`: must be logged in. `roleGuard('donor')`: must have that role (otherwise redirected to his own space, or to login). `guestGuard`: login/sign-up pages are for visitors only.
- Demo accounts (also shown as buttons on the login page):

| Role | Email | Password |
|---|---|---|
| Donor | `fournil@demo.tn` | `demo123` |
| Association | `sourire@demo.tn` | `demo123` |
| Admin | `admin@rescuefood.tn` | `admin123` |

## 8. Images and Google Maps

- **Images:** for now the donor pastes an image **link** (the fake data uses Unsplash photos). If a link is empty or broken, `offer-image.component.ts` shows a colorful emoji instead. Real upload will use Supabase Storage.
- **Map:** no API key. The donor pastes a Google Maps link; the offer page shows a "Voir sur la carte" button that opens it in a new tab. Only `http(s)` links are accepted.

## 9. Run it on your computer

Requirements: Node.js 20 or 22 and npm.

```bash
git clone https://github.com/KhoubaibLouati/rescue_food.git
cd rescue_food
npm install        # downloads ~300-500 MB of dependencies, once
npm start          # opens http://localhost:4200
```

Other commands: `npm run build` (production build in `dist/`).

To reset the fake data: click **"Réinitialiser les données de démo"** in the footer (or clear localStorage).

## 10. Deploy on Vercel

1. Push the project to GitHub.
2. On vercel.com: **Add New → Project →** import the repository. Vercel detects Angular.
3. `vercel.json` already sets the output folder (`dist/rescue-food-app/browser`) and redirects every address to `index.html` (needed so refreshing `/offers/o-1` works).
4. Click **Deploy**. Later, add the Supabase keys in **Settings → Environment Variables**.

## Moving to Supabase

The screens never touch the fake database directly: they call services. To switch:

1. Create the tables from section 5, with Row Level Security on each.
2. Write three Postgres functions and call them with `supabase.rpc(...)`:
   `reserve_offer` (lock the offer row, check deadline + quantity, subtract, create the reservation: one atomic step), `refuse_reservation` and `cancel_reservation` (give the quantity back).
3. Use a database **view** (or RLS policy) so phone/address are returned only for `confirmed` / `collected` reservations.
4. Make admin accounts by hand: sign up normally, then set `role = 'admin'` in the `profiles` table; RLS must stop users from changing their own role.
5. Rewrite the **inside** of the services (`auth`, `offer`, `reservation`, `user`, `stats`) to use Supabase, and delete `mock-db.service.ts` and `data/mock-data.ts`. Methods will become `async` (return `Promise`), so the screens add `await`.

## Ideas for next steps

Notifications (F11), real statistics charts (F13), photo upload, Arabic / RTL version, unit tests for the services, an email check when signing up.
