export function formatPlaybackTime(seconds: number): string {
  const clamped = Math.max(0, seconds);
  const minutes = Math.floor(clamped / 60);
  const remaining = clamped - minutes * 60;
  const wholeSeconds = Math.floor(remaining);
  const tenths = Math.floor((remaining - wholeSeconds) * 10);
  return `${minutes}:${wholeSeconds.toString().padStart(2, '0')}.${tenths}`;
}

export function formatRelativeTime(isoTimestamp: string): string {
  const deltaMs = Date.now() - new Date(isoTimestamp).getTime();
  const deltaSeconds = Math.floor(deltaMs / 1000);
  if (deltaSeconds < 5) return 'just now';
  if (deltaSeconds < 60) return `${deltaSeconds}s ago`;
  const deltaMinutes = Math.floor(deltaSeconds / 60);
  if (deltaMinutes < 60) return `${deltaMinutes}m ago`;
  const deltaHours = Math.floor(deltaMinutes / 60);
  return `${deltaHours}h ago`;
}
