export interface Job {
  slug: string;
  /** Option keys of that tool to fill in. */
  set: Record<string, string | number | boolean>;
  /** What will happen, e.g. "Bring a photo down to 50 KB". */
  title: string;
}
/** Placeholder: replaced by the full parser. */
export function understand(_q: string): Job[] {
  return [];
}
