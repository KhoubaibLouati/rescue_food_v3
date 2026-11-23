import { Injectable, computed, inject, signal } from '@angular/core';
import { ActionResult, failure, success } from '../models/action-result.model';
import { SignUpRole, User, UserRole } from '../models/user.model';
import { MockDbService } from './mock-db.service';

const SESSION_KEY = 'rescue-food-session-v1';

export interface RegisterData {
  role: SignUpRole;
  name: string;
  email: string;
  password: string;
  phone: string;
  address: string;
  city: string;
  businessType: string;
}

export type ProfileData = Pick<User, 'name' | 'phone' | 'address' | 'city' | 'businessType'>;

/** Login, sign up, logout and "who is connected?". */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private db = inject(MockDbService);
  private sessionUserId = signal<string | null>(this.readSession());

  /** The connected user (null if nobody, or if an admin deactivated the account). */
  readonly currentUser = computed(
    () => this.db.users().find((u) => u.id === this.sessionUserId() && u.active) ?? null,
  );
  readonly isLoggedIn = computed(() => this.currentUser() !== null);
  readonly role = computed<UserRole | null>(() => this.currentUser()?.role ?? null);

  login(email: string, password: string): ActionResult {
    const user = this.db.users().find((u) => u.email.toLowerCase() === email.trim().toLowerCase());
    if (!user || user.password !== password) return failure('Email ou mot de passe incorrect.');
    if (!user.active) return failure('Ce compte a été désactivé. Contactez l’administration.');
    this.setSession(user.id);
    return success(user.id);
  }

  /** Sign up. Only donors and associations: admins are created by hand in the database. */
  register(data: RegisterData): ActionResult {
    const email = data.email.trim().toLowerCase();
    if (data.role !== 'donor' && data.role !== 'association') return failure('Type de compte invalide.');
    if (this.db.users().some((u) => u.email.toLowerCase() === email)) {
      return failure('Un compte existe déjà avec cet email.');
    }
    const user: User = {
      ...data,
      id: this.db.newId('u'),
      email,
      name: data.name.trim(),
      active: true,
      createdAt: new Date().toISOString(),
    };
    this.db.users.update((list) => [...list, user]);
    this.setSession(user.id);
    return success(user.id);
  }

  logout(): void {
    this.setSession(null);
  }

  updateProfile(data: ProfileData): ActionResult {
    const user = this.currentUser();
    if (!user) return failure('Vous devez être connecté.');
    this.db.users.update((list) => list.map((u) => (u.id === user.id ? { ...u, ...data } : u)));
    return success();
  }

  /** Where each role lands after login. */
  homeRoute(role: UserRole | null): string {
    switch (role) {
      case 'donor':
        return '/donor';
      case 'association':
        return '/association';
      case 'admin':
        return '/admin';
      default:
        return '/';
    }
  }

  private setSession(userId: string | null): void {
    this.sessionUserId.set(userId);
    try {
      if (userId) localStorage.setItem(SESSION_KEY, userId);
      else localStorage.removeItem(SESSION_KEY);
    } catch {
      /* storage blocked: the session just lasts until the page is closed */
    }
  }

  private readSession(): string | null {
    try {
      return localStorage.getItem(SESSION_KEY);
    } catch {
      return null;
    }
  }
}
