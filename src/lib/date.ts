const DISPLAY = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  year: 'numeric',
  timeZone: 'UTC',
});

const LONG = new Intl.DateTimeFormat('en-US', {
  weekday: 'long',
  month: 'long',
  day: 'numeric',
  year: 'numeric',
  timeZone: 'UTC',
});

export const displayDate = (date: Date) => DISPLAY.format(date);

export const longDate = (date: Date) => LONG.format(date);

export const isoDate = (date: Date) => date.toISOString().slice(0, 10);
