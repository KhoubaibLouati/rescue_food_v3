import { Offer, OfferCategory, OfferStatus } from '../models/offer.model';
import { Reservation, ReservationStatus } from '../models/reservation.model';
import { User, UserRole } from '../models/user.model';

export interface ProfileRow {
  id: string;
  email: string;
  role: UserRole;
  name: string | null;
  phone: string | null;
  address: string | null;
  city: string | null;
  business_type: string | null;
  active: boolean;
  created_at: string;
}

export interface OfferRow {
  id: string;
  donor_id: string;
  title: string;
  description: string;
  category: OfferCategory;
  image_url: string;
  total_quantity: number;
  available_quantity: number;
  pickup_deadline: string;
  maps_url: string;
  city: string;
  status: OfferStatus;
  created_at: string;
  donor?: { name: string | null; active: boolean } | null;
}

export interface ReservationRow {
  id: string;
  offer_id: string;
  association_id: string;
  quantity: number;
  status: ReservationStatus;
  message: string;
  created_at: string;
  updated_at: string;
}

export function mapProfile(row: ProfileRow): User {
  return {
    id: row.id,
    email: row.email,
    role: row.role,
    name: row.name ?? '',
    phone: row.phone ?? '',
    address: row.address ?? '',
    city: row.city ?? '',
    businessType: row.business_type ?? '',
    active: row.active,
    createdAt: row.created_at,
  };
}

export function mapOffer(row: OfferRow): Offer {
  return {
    id: row.id,
    donorId: row.donor_id,
    title: row.title,
    description: row.description,
    category: row.category,
    imageUrl: row.image_url,
    totalQuantity: row.total_quantity,
    availableQuantity: row.available_quantity,
    pickupDeadline: row.pickup_deadline,
    mapsUrl: row.maps_url,
    city: row.city,
    status: row.status,
    createdAt: row.created_at,
  };
}

export function mapReservation(row: ReservationRow): Reservation {
  return {
    id: row.id,
    offerId: row.offer_id,
    associationId: row.association_id,
    quantity: row.quantity,
    status: row.status,
    message: row.message,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}
