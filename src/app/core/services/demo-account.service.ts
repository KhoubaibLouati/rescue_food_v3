import { Injectable, inject } from '@angular/core';
import { SupabaseService } from './supabase.service';

export type DemoAccountRole = 'admin' | 'donor' | 'association';

export interface DemoAccountInput {
  role: DemoAccountRole;
  name: string;
  email: string;
  password: string;
}

export interface CreatedDemoAccount {
  id: string;
  role: DemoAccountRole;
  email: string;
}

@Injectable({ providedIn: 'root' })
export class DemoAccountService {
  private readonly supabase = inject(SupabaseService).client;

  async create(accounts: DemoAccountInput[]): Promise<CreatedDemoAccount[]> {
    const { data, error } = await this.supabase.functions.invoke<{ accounts: CreatedDemoAccount[] }>(
      'create-demo-accounts',
      { body: { accounts } },
    );
    if (error) {
      let message = error.message;
      if ('context' in error && error.context instanceof Response) {
        try {
          const body = await error.context.clone().json();
          if (typeof body.error === 'string') message = body.error;
        } catch {
          // Keep the Functions client's message if the response isn't JSON.
        }
      }
      throw new Error(message);
    }
    if (!data || !Array.isArray(data.accounts)) {
      throw new Error('Réponse invalide lors de la création des comptes.');
    }
    return data.accounts;
  }
}
