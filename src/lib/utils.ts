export function format(date: Date | string, formatStr: string): string {
  const d = new Date(date);
  const pad = (n: number) => n.toString().padStart(2, '0');

  const tokens: Record<string, () => string> = {
    'YYYY': () => d.getFullYear().toString(),
    'MM': () => pad(d.getMonth() + 1),
    'DD': () => pad(d.getDate()),
    'HH': () => pad(d.getHours()),
    'mm': () => pad(d.getMinutes()),
  };

  let result = formatStr;
  for (const [token, fn] of Object.entries(tokens)) {
    result = result.replace(token, fn());
  }
  return result;
}

export function formatDistanceToNow(date: Date | string): string {
  const now = new Date();
  const d = new Date(date);
  const diffInSeconds = Math.floor((now.getTime() - d.getTime()) / 1000);

  if (diffInSeconds < 60) return 'just now';
  if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)}m ago`;
  if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)}h ago`;
  if (diffInSeconds < 604800) return `${Math.floor(diffInSeconds / 86400)}d ago`;
  if (diffInSeconds < 2592000) return `${Math.floor(diffInSeconds / 604800)}w ago`;

  return format(d, 'MMM DD, YYYY');
}

export function formatDate(date: Date | string | null | undefined): string {
  if (!date) return 'No date';
  return format(new Date(date), 'MMM DD, YYYY');
}

export function formatDateTime(date: Date | string): string {
  return format(new Date(date), 'MMM DD, YYYY HH:mm');
}

export function isOverdue(date: Date | string | null | undefined): boolean {
  if (!date) return false;
  return new Date(date) < new Date();
}

export function getDaysUntil(date: Date | string | null | undefined): number | null {
  if (!date) return null;
  const diff = new Date(date).getTime() - new Date().getTime();
  return Math.ceil(diff / (1000 * 60 * 60 * 24));
}
