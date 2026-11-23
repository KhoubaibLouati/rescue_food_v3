import { Pipe, PipeTransform } from '@angular/core';

/** "2026-11-23T18:00:00Z" -> "Il reste 2 h 15" / "Expirée". */
@Pipe({ name: 'timeLeft' })
export class TimeLeftPipe implements PipeTransform {
  transform(iso: string): string {
    const minutes = Math.floor((new Date(iso).getTime() - Date.now()) / 60_000);
    if (minutes <= 0) return 'Expirée';
    if (minutes < 60) return `Il reste ${minutes} min`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `Il reste ${hours} h ${String(minutes % 60).padStart(2, '0')}`;
    const days = Math.floor(hours / 24);
    return `Il reste ${days} jour${days > 1 ? 's' : ''}`;
  }
}
