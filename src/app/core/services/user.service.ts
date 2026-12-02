import { Injectable, inject, signal } from '@angular/core';
import { ActionResult, failure, success } from '../models/action-result.model';
import { User } from '../models/user.model';
import { ProfileRow, mapProfile } from '../utils/supabase-mappers';
import { SupabaseService } from './supabase.service';

/** User management for the admin screen. */
@Injectable({ providedIn: 'root' })
export class UserService {
  private readonly supabase = inject(SupabaseService).client;
  private readonly users = signal<User[]>([]);

  async loadAll(): Promise<void> {
    const { data, error } = await this.supabase
      .from('profiles')
      .select('id,email,role,name,phone,address,city,business_type,active,created_at')
      .order('created_at', { ascending: false })
      .returns<ProfileRow[]>();
    if (error) throw new Error(`Impossible de charger les comptes : ${error.message}`);
    this.users.set(data.map(mapProfile));
  }

  all(): User[] {
    return this.users();
  }

  /** Deactivate or re-activate an account. Admin accounts cannot be touched here. */
  async setActive(userId: string, active: boolean): Promise<ActionResult> {
    const user = this.users().find((item) => item.id === userId);
    if (user?.role === 'admin') return failure('Un compte administrateur ne peut pas être désactivé ici.');

    const { data, error } = await this.supabase
      .from('profiles')
      .update({ active })
      .eq('id', userId)
      .neq('role', 'admin')
      .select('id')
      .maybeSingle();
    if (error) return failure(error.message);
    if (!data) return failure('Utilisateur introuvable.');
    try {
      await this.loadAll();
      return success(userId);
    } catch (refreshError) {
      const message = refreshError instanceof Error ? refreshError.message : 'erreur inconnue';
      return failure(`Compte modifié, mais l’actualisation a échoué : ${message}`);
    }
  }
}
