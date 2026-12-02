import { Offer } from './offer.model';
import { ContactInfo, PublicUser } from './user.model';

/**
 * pending   = the association asked, the donor has not answered yet
 * confirmed = the donor accepted (contact details become visible)
 * refused   = the donor said no (quantity goes back to the offer)
 * cancelled = the association cancelled (quantity goes back to the offer)
 * collected = the pickup was done
 */
export type ReservationStatus = 'pending' | 'confirmed' | 'refused' | 'cancelled' | 'collected';

export interface Reservation {
  id: string;
  offerId: string;
  associationId: string;
  quantity: number;
  status: ReservationStatus;
  message: string;
  createdAt: string;
  updatedAt: string;
}

/** A reservation together with the data needed to display it. */
export interface ReservationDetails extends Reservation {
  offer: Offer;
  donor: PublicUser;
  association: PublicUser;
  contactInfo?: ContactInfo;
}
