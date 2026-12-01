import { Injectable, signal } from '@angular/core';

export type AppLanguage = 'fr' | 'en';
export type AppTheme = 'light' | 'dark';

@Injectable({ providedIn: 'root' })
export class PreferencesService {
  readonly language = signal<AppLanguage>(this.readLanguage());
  readonly theme = signal<AppTheme>(this.readTheme());

  constructor() {
    this.applyLanguage(this.language());
    this.applyTheme(this.theme());
  }

  setLanguage(language: AppLanguage): void {
    this.language.set(language);
    try {
      localStorage.setItem('rescue-food-language-v1', language);
    } catch {}
    this.applyLanguage(language);
  }

  toggleTheme(): void {
    this.setTheme(this.theme() === 'dark' ? 'light' : 'dark');
  }

  setTheme(theme: AppTheme): void {
    this.theme.set(theme);
    try {
      localStorage.setItem('rescue-food-theme-v1', theme);
    } catch {}
    this.applyTheme(theme);
  }

  private readLanguage(): AppLanguage {
    try {
      return localStorage.getItem('rescue-food-language-v1') === 'en' ? 'en' : 'fr';
    } catch {
      return 'fr';
    }
  }

  private readTheme(): AppTheme {
    try {
      const saved = localStorage.getItem('rescue-food-theme-v1');
      if (saved === 'light' || saved === 'dark') return saved;
      return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    } catch {
      return 'light';
    }
  }

  private applyLanguage(language: AppLanguage): void {
    document.documentElement.lang = language;
  }

  private applyTheme(theme: AppTheme): void {
    document.documentElement.classList.toggle('dark', theme === 'dark');
  }
}
