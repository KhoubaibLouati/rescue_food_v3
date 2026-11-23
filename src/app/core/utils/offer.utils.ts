import { Offer, OfferCategory, OfferState } from '../models/offer.model';
import { ReservationStatus } from '../models/reservation.model';

export const CATEGORIES: Record<OfferCategory, { label: string; emoji: string }> = {
  bakery: { label: 'Boulangerie & pâtisserie', emoji: '🥖' },
  meals: { label: 'Plats préparés', emoji: '🍲' },
  produce: { label: 'Fruits & légumes', emoji: '🥕' },
  dairy: { label: 'Produits laitiers', emoji: '🥛' },
  grocery: { label: 'Épicerie', emoji: '🛒' },
  other: { label: 'Autre', emoji: '🍽️' },
};

export const CATEGORY_LIST = (Object.keys(CATEGORIES) as OfferCategory[]).map((key) => ({
  value: key,
  ...CATEGORIES[key],
}));

export function isExpired(offer: Offer, now: number = Date.now()): boolean {
  return new Date(offer.pickupDeadline).getTime() <= now;
}

/** An offer can be reserved only if it is open, not expired and still has food. */
export function isAvailable(offer: Offer, now: number = Date.now()): boolean {
  return offer.status === 'open' && !isExpired(offer, now) && offer.availableQuantity > 0;
}

export function offerState(offer: Offer, now: number = Date.now()): OfferState {
  if (offer.status === 'hidden') return 'hidden';
  if (offer.status === 'closed') return 'closed';
  if (isExpired(offer, now)) return 'expired';
  if (offer.availableQuantity <= 0) return 'soldout';
  return 'available';
}

/** Label and colors of every badge (offer states + reservation statuses). */
export const BADGES: Record<OfferState | ReservationStatus, { label: string; css: string }> = {
  available: { label: 'Disponible', css: 'bg-brand-100 text-brand-800' },
  soldout: { label: 'Épuisée', css: 'bg-slate-200 text-slate-700' },
  expired: { label: 'Expirée', css: 'bg-slate-200 text-slate-700' },
  closed: { label: 'Clôturée', css: 'bg-slate-200 text-slate-700' },
  hidden: { label: 'Masquée (modération)', css: 'bg-red-100 text-red-800' },
  pending: { label: 'En attente', css: 'bg-amber-100 text-amber-800' },
  confirmed: { label: 'Confirmée', css: 'bg-sky-100 text-sky-800' },
  refused: { label: 'Refusée', css: 'bg-red-100 text-red-800' },
  cancelled: { label: 'Annulée', css: 'bg-slate-200 text-slate-700' },
  collected: { label: 'Récupérée', css: 'bg-brand-100 text-brand-800' },
};
