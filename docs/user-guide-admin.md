# User guide: Administrator

The administrator watches the platform, manages accounts and removes inappropriate offers. Button names are written as they appear on the site (in French).

## 1. Getting an admin account
Admin accounts **cannot be created from the sign-up page**. This is on purpose, so nobody can give himself admin rights.
- Create the account through the normal sign-up flow, then have a trusted project administrator assign `role = 'admin'` to its profile in Supabase. Never put a service-role key in the Angular app.

After login you land in **Administration**.

## 2. Vue d'ensemble (overview)
Numbers: meals saved, donations completed, active offers, pending requests, number of donors and associations, total offers published. Below, the **latest reservations** with their donor, association, quantity and status.

*Meals saved* counts the portions of reservations marked as collected by donors.

## 3. Utilisateurs (users)
A table of all accounts: name, email, role, city, sign-up date, state.
- **Désactiver**: the person can no longer log in, and a donor's offers disappear from the public list. Use it for abuse or fake accounts. A confirmation is asked.
- **Réactiver**: restores the account.
- Admin accounts have no button: they cannot be deactivated from here.

## 4. Offres (moderation)
A table of every offer, whatever its state.
- **Masquer**: removes the offer from the public list. The donor sees it as hidden and cannot reopen it. Anyone who is not an admin gets "Offre introuvable" if they open its link.
- **Afficher**: shows it again.

Offers that are expired, closed or sold out are labelled as such. You do not need to clean them: they are filtered out automatically.

## 5. Good practice
- Prefer **Masquer** to asking the donor to delete: reservations and history stay consistent.
- Check the *demandes en attente* counter regularly: many old pending requests may mean a donor is not answering.
- Before deactivating an account that has pending reservations, contact the person if you can.

## Data access
This guide uses real Supabase data. Account access, offer moderation, and reservation visibility depend on the project's Row Level Security policies and database functions. If a table does not load, check its policies and grants in Supabase; do not broaden access by exposing private profile fields.
