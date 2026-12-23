import { formatDistanceToNowStrict, format } from 'date-fns';

export function formatRelativeTime(dateString: string): string {
  try {
    return formatDistanceToNowStrict(new Date(dateString), { addSuffix: true });
  } catch {
    return dateString;
  }
}

export function formatTime(dateString: string): string {
  try {
    return format(new Date(dateString), 'h:mm a');
  } catch {
    return dateString;
  }
}

export function formatDate(dateString: string): string {
  try {
    return format(new Date(dateString), 'MMM d, yyyy');
  } catch {
    return dateString;
  }
}

