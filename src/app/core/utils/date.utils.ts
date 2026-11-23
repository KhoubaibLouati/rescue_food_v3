/** ISO date -> value accepted by <input type="datetime-local"> (local time). */
export function toDatetimeLocal(iso: string): string {
  const date = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, '0');
  return (
    `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}` +
    `T${pad(date.getHours())}:${pad(date.getMinutes())}`
  );
}

/** Value of <input type="datetime-local"> -> ISO date. */
export function fromDatetimeLocal(value: string): string {
  return new Date(value).toISOString();
}

/** Date `hours` hours from now, as ISO string (negative = in the past). */
export function hoursFromNow(hours: number): string {
  return new Date(Date.now() + hours * 3_600_000).toISOString();
}
