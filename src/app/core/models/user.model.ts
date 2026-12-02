/** The three kinds of accounts on the platform. */
export type UserRole = 'donor' | 'association' | 'admin';

/** Roles a person can choose when signing up. Admin is NOT allowed (see README). */
export type SignUpRole = Exclude<UserRole, 'admin'>;

export interface User {
  id: string;
  email: string;
  role: UserRole;
  name: string;
  phone: string;
  address: string;
  city: string;
  /** Donor: "Boulangerie", "Restaurant"... Association: "Aide alimentaire"... */
  businessType: string;
  /** An admin can deactivate an account. */
  active: boolean;
  createdAt: string;
}

/** What other users are allowed to see about someone (no phone or address). */
export type PublicUser = Pick<User, 'id' | 'name' | 'city' | 'businessType' | 'role'>;

/** Private contact details. Shared only after the donor confirms a reservation. */
export interface ContactInfo {
  phone: string;
  address: string;
  city: string;
}
