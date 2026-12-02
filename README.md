# 🌿 Food Rescue

Anti-food-waste web platform. **Donors** (bakeries, restaurants, shops) publish their surplus food, **associations** reserve it, and the food is collected instead of thrown away.

> **Current state: connected to Supabase.** Authentication, profiles, offers, reservations, and admin actions use the Supabase project configured in `src/environments/environment.ts`. Database access is asynchronous and must be protected by the project's Row Level Security policies and database functions.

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
| **Supabase** | Authentication and PostgreSQL data; the browser uses the publishable key |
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
│   ├── services/           Business logic (one service per topic)
│   │   ├── auth.service.ts         Login, sign up, logout, current user
│   │   ├── supabase.service.ts     Shared Supabase client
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

## 5. Supabase data

The Angular models map to these existing database tables:

**`users` → `profiles`**: `id`, `email`, `role` (`donor` | `association` | `admin`), `name`, `phone`, `address`, `city`, `businessType`, `active`, `createdAt`
(the fake `password` field disappears: Supabase Auth handles passwords)

**`offers`**: `id`, `donorId`, `title`, `description`, `category`, `imageUrl`, `totalQuantity`, `availableQuantity`, `pickupDeadline`, `mapsUrl`, `city`, `status` (`open` | `closed` | `hidden`), `createdAt`

**`reservations`**: `id`, `offerId`, `associationId`, `quantity`, `status` (`pending` | `confirmed` | `refused` | `cancelled` | `collected`), `message`, `createdAt`, `updatedAt`

"Expired" and "sold out" are **not stored**: they are calculated from `pickupDeadline` and `availableQuantity` (`core/utils/offer.utils.ts`).

## 6. Business rules and where they are implemented

| Rule | Where |
|---|---|
| Public offers are open, not expired, and have stock | `OfferService.loadPublic()` and `offer.utils.ts` |
| Reservation stock changes are atomic | `reserve_offer`, `refuse_reservation`, and `cancel_reservation` database functions |
| Only authorized roles can access or modify records | Supabase Row Level Security (must be enabled and configured) |
| Phone and address are shared after confirmation | `reservation_contact` database function |
| Nobody can sign up as admin | `AuthService.register()` and the sign-up page |
| Deactivated accounts cannot log in | `AuthService.login()` and the profile `active` flag |
| Pages are protected by role | `app.routes.ts` and `core/guards/auth.guard.ts`; database RLS remains authoritative |

> ⚠️ Guards and checks in Angular only protect the **screen**. With Supabase, the same rules must be repeated in the database (Row Level Security + functions), because anyone can call the API directly.

## 7. Authentication and guards

- `AuthService` keeps the connected profile in a **signal** (`currentUser`). Supabase Auth restores the persisted session after a refresh.
- `authGuard`: must be logged in. `roleGuard('donor')`: must have that role (otherwise redirected to his own space, or to login). `guestGuard`: login/sign-up pages are for visitors only.
- Admin accounts cannot self-register. Create the Auth user, then assign `role = 'admin'` to its profile using a trusted Supabase admin workflow; do not expose a service-role key in the Angular app.

## 8. Images and Google Maps

- **Images:** the donor pastes an image link. If a link is empty or broken, `offer-image.component.ts` shows a colorful emoji instead. Uploads can be added later with Supabase Storage.
- **Map:** no API key. The donor pastes a Google Maps link; the offer page shows a "Voir sur la carte" button that opens it in a new tab. Only `http(s)` links are accepted.

## 9. Run it on your computer

Requirements: Node.js 20 or 22 and npm.

```bash
git clone https://github.com/KhoubaibLouati/rescue_food_v3.git
cd rescue_food_v3
npm install        # downloads ~300-500 MB of dependencies, once
npm start          # opens http://localhost:4200
```

Other commands: `npm run build` (production build in `dist/`).

Before starting, configure `supabaseUrl` and the browser-safe publishable key in `src/environments/environment.ts`. Never put a Supabase `service_role` key in frontend code.

## 10. Deploy on Vercel

1. Push the project to GitHub.
2. On vercel.com: **Add New → Project →** import the repository. Vercel detects Angular.
3. `vercel.json` already sets the output folder (`dist/rescue-food-app/browser`) and redirects every address to `index.html` (needed so refreshing `/offers/o-1` works).
4. Ensure the build uses the correct Supabase project configuration, then click **Deploy**.

## Supabase requirements

The configured project must contain the `profiles`, `offers`, and `reservations` tables, the required triggers and functions (`handle_new_user`, `my_role`, `is_admin`, `reserve_offer`, `refuse_reservation`, `cancel_reservation`, `reservation_contact`, and `get_public_user_counts`), and RLS policies for every operation. Reservation functions must validate roles and permissions server-side. The Angular client calls these functions and reads/writes tables; it is not a substitute for database authorization.

### Create presentation accounts

The admin dashboard's **Utilisateurs** tab includes a button to create one admin, one donor, and one association account without deleting existing data. The login page then provides quick-login buttons for those same accounts. Their credentials are deliberately visible in the frontend for the school presentation; use only with demo data, never in production. The button calls `supabase/functions/create-demo-accounts`, which only accepts requests from an active admin. Deploy the function once from the repository root:

```bash
npx supabase login
npx supabase link --project-ref xextuotkztetbvsmzihg
npx supabase functions deploy create-demo-accounts
```

Supabase provides the function's service-role secret in its server environment; never copy it into Angular or the repository. Then sign in as your existing admin, open **Administration → Utilisateurs**, and select **Créer les 3 comptes de démonstration**. The emails are pre-confirmed for the presentation. Their email addresses and passwords are listed on that page and beside the quick-login buttons.

## Ideas for next steps

Notifications (F11), real statistics charts (F13), photo upload, Arabic / RTL version, unit tests for the services, an email check when signing up.
