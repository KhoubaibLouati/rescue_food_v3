import { PublicUser, User } from '../models/user.model';

/** Keeps only what everybody is allowed to see. */
export function toPublic(user: User): PublicUser {
  return {
    id: user.id,
    name: user.name,
    city: user.city,
    businessType: user.businessType,
    role: user.role,
  };
}

export const ROLE_LABELS = {
  donor: 'Donateur',
  association: 'Association',
  admin: 'Administrateur',
} as const;
