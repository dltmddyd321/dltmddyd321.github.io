export function todayISO(): string {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

/**
 * Stamps the chosen date with the current UTC time-of-day. The time exists
 * purely so two posts published on the same day still sort newest-first —
 * without it their pubDates are identical and the feed falls back to
 * filename order. Deliberately UTC time-of-day pinned to the *selected*
 * date, so the UTC calendar date always matches what was picked and the
 * rendered date (which formats via toISOString) can never drift a day.
 */
export function stampedPubDate(dateValue: string): string {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  const time = `${pad(now.getUTCHours())}:${pad(now.getUTCMinutes())}:${pad(now.getUTCSeconds())}`;
  return `${dateValue}T${time}Z`;
}

// btoa only handles latin1, so UTF-8 text (Korean) has to be escaped first.
export function utf8ToBase64(str: string): string {
  return btoa(unescape(encodeURIComponent(str)));
}

// Control characters are illegal in YAML and fail the whole site build. macOS
// Korean input can leave an invisible backspace (U+0008) in a text field.
const YAML_ILLEGAL = /[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/g;

export function yamlString(value: string): string {
  return `"${value.replace(YAML_ILLEGAL, '').replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"`;
}

export function fileToBase64(file: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve((reader.result as string).split(',')[1]);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}
