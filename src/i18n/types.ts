export interface ToolText {
  name: string;
  description: string;
  steps: string[];
  about?: string;
  faq: { q: string; a: string }[];
  /** Extra search words in this language, in its own script and in Roman letters. */
  keywords: string[];
  /**
   * Visible strings of the running tool: exact English text -> translation.
   * Digits are matched loosely: write # for each number, e.g. "# pages" -> "# पेज".
   */
  ui: Record<string, string>;
}
