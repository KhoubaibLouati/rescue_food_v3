import { Injectable, inject } from '@angular/core';
import { ActionResult, failure, success } from '../models/action-result.model';
import { User } from '../models/user.model';
import { MockDbService } from './mock-db.service';

/** User management for the admin screen. */
@Injectable({ providedIn: 'root' })
export class UserService {
  private db = inject(MockDbService);

  all(): User[] {
    return [...this.db.users()].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  /** Deactivate or re-activate an account. Admin accounts cannot be touched here. */
  setActive(userId: string, active: boolean): ActionResult {
    const user = this.db.users().find((u) => u.id === userId);
    if (!user) return failure('Utilisateur introuvable.');
    if (user.role === 'admin') return failure('Un compte administrateur ne peut pas être désactivé ici.');
    this.db.users.update((list) => list.map((u) => (u.id === userId ? { ...u, active } : u)));
    return success(userId);
  }
}
