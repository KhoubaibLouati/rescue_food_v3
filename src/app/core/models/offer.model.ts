export type OfferCategory = 'bakery' | 'meals' | 'produce' | 'dairy' | 'grocery' | 'other';

/**
 * open   = the donor accepts reservations
 * closed = the donor closed it manually
 * hidden = an admin removed it from the public list (moderation)
 * "Expired" and "sold out" are NOT stored: they are calculated (see offer.utils.ts).
 */
export type OfferStatus = 'open' | 'closed' | 'hidden';

export interface Offer {
  id: string;
  donorId: string;
  title: string;
  description: string;
  category: OfferCategory;
  imageUrl: string;
  /** One "portion" = one meal, one pack or one item. */
  totalQuantity: number;
  availableQuantity: number;
  /** ISO date: after this moment nobody can reserve or collect. */
  pickupDeadline: string;
  /** A Google Maps link pasted by the donor (no API key needed). */
  mapsUrl: string;
  city: string;
  status: OfferStatus;
  createdAt: string;
}

/** The fields a donor fills in the "publish an offer" form. */
export type OfferFormData = Pick<
  Offer,
  'title' | 'description' | 'category' | 'imageUrl' | 'totalQuantity' | 'pickupDeadline' | 'mapsUrl' | 'city'
>;

/** What the screens show for an offer: the stored status plus the calculated ones. */
export type OfferState = 'available' | 'soldout' | 'expired' | 'closed' | 'hidden';
