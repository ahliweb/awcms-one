/**
 * A wait as the shopper reads it: seconds when it is short, whole minutes from a
 * minute and a half on, then whole hours. The limits on orders and privacy
 * requests last an hour, and "3412 detik" tells nobody when to come back.
 */
export function waitText(seconds: number): string {
  if (seconds < 90) return `${seconds} detik`;
  const minutes = Math.ceil(seconds / 60);
  return minutes < 90 ? `${minutes} menit` : `${Math.ceil(minutes / 60)} jam`;
}
