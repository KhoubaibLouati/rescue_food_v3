import { Injectable, computed, inject, signal } from '@angular/core';
import { ActionResult, failure, success } from '../models/action-result.model';
import { SignUpRole, User, UserRole } from '../models/user.model';
import { ProfileRow, mapProfile } from '../utils/supabase-mappers';
import { SupabaseService } from './supabase.service';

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
  private readonly supabase = inject(SupabaseService).client;
  private profileRequest = 0;
  private readonly profileColumns = 'id,email,role,name,phone,address,city,business_type,active,created_at';

  readonly currentUser = signal<User | null>(null);
  readonly authError = signal('');
  readonly ready: Promise<void>;

  readonly isLoggedIn = computed(() => this.currentUser() !== null);
  readonly role = computed<UserRole | null>(() => this.currentUser()?.role ?? null);

  constructor() {
    this.supabase.auth.onAuthStateChange((_event, session) => {
      queueMicrotask(() => void this.loadProfile(session?.user.id ?? null));
    });
    this.ready = this.restoreSession();
  }

  async login(email: string, password: string): Promise<ActionResult> {
    const { data, error } = await this.supabase.auth.signInWithPassword({
      email: email.trim().toLowerCase(),
      password,
    });
    if (error) return failure(error.message);
    if (!data.user) return failure('Connexion impossible.');

    const user = await this.loadProfile(data.user.id);
    if (!user) {
      await this.supabase.auth.signOut();
      return failure(this.authError() || 'Profil introuvable.');
    }
    if (!user.active) {
      await this.supabase.auth.signOut();
      return failure('Ce compte a été désactivé. Contactez l’administration.');
    }
    return success(user.id);
  }

  /** Sign up. Only donors and associations: admins are assigned manually. */
  async register(data: RegisterData): Promise<ActionResult> {
    if (data.role !== 'donor' && data.role !== 'association') return failure('Type de compte invalide.');

    const { data: result, error } = await this.supabase.auth.signUp({
      email: data.email.trim().toLowerCase(),
      password: data.password,
      options: {
        data: {
          role: data.role,
          name: data.name.trim(),
          phone: data.phone.trim(),
          address: data.address.trim(),
          city: data.city.trim(),
          business_type: data.businessType.trim(),
        },
      },
    });
    if (error) return failure(error.message);
    if (!result.user) return failure('Inscription impossible.');
    if (result.session && !(await this.loadProfile(result.user.id))) {
      return failure(this.authError() || 'Profil introuvable après inscription.');
    }
    return success(result.user.id);
  }

  async logout(): Promise<ActionResult> {
    const { error } = await this.supabase.auth.signOut();
    if (error) return failure(error.message);
    this.currentUser.set(null);
    return success();
  }

  async requestPasswordReset(email: string): Promise<ActionResult> {
    const { error } = await this.supabase.auth.resetPasswordForEmail(email.trim().toLowerCase(), {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    if (error) return failure(error.message);
    return success();
  }

  async updatePassword(password: string): Promise<ActionResult> {
    const { error } = await this.supabase.auth.updateUser({ password });
    if (error) return failure(error.message);
    return success();
  }

  async updateProfile(data: ProfileData): Promise<ActionResult> {
    const user = this.currentUser();
    if (!user) return failure('Vous devez être connecté.');
    const { data: profile, error } = await this.supabase
      .from('profiles')
      .update({
        name: data.name.trim(),
        phone: data.phone.trim(),
        address: data.address.trim(),
        city: data.city.trim(),
        business_type: data.businessType.trim(),
      })
      .eq('id', user.id)
      .select(this.profileColumns)
      .single()
      .returns<ProfileRow>();
    if (error) return failure(error.message);
    this.currentUser.set(mapProfile(profile));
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

  private async restoreSession(): Promise<void> {
    const { data, error } = await this.supabase.auth.getSession();
    if (error) {
      this.authError.set(error.message);
      return;
    }
    await this.loadProfile(data.session?.user.id ?? null);
  }

  private async loadProfile(userId: string | null): Promise<User | null> {
    const request = ++this.profileRequest;
    this.authError.set('');
    if (!userId) {
      this.currentUser.set(null);
      return null;
    }

    const { data, error } = await this.supabase
      .from('profiles')
      .select(this.profileColumns)
      .eq('id', userId)
      .maybeSingle()
      .returns<ProfileRow | null>();
    if (request !== this.profileRequest) return this.currentUser();
    if (error) {
      this.authError.set(error.message);
      this.currentUser.set(null);
      return null;
    }
    if (!data) {
      this.authError.set('Profil introuvable.');
      this.currentUser.set(null);
      return null;
    }

    const user = mapProfile(data);
    this.currentUser.set(user.active ? user : null);
    return user;
  }
}
