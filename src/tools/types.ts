export type CategoryId =
  | 'images'
  | 'pdf'
  | 'data'
  | 'developer'
  | 'text'
  | 'design'
  | 'files'
  | 'utilities'
  | 'business'
  | 'social'
  | 'security'
  | 'media'
  | 'india'
  | 'ai'
  | 'education'
  | 'health'
  | 'documents'
  | 'converters';

/** File kinds used by the universal drop box on the home page to suggest tools. */
export type FileKind =
  /** RAR, 7Z, TAR and the like; ZIP has its own kind. */
  | 'archive'
  | 'ebook'
  | 'psd'
  | 'database'
  /** Contacts, .vcf */
  | 'vcf'
  | 'image'
  | 'pdf'
  | 'csv'
  | 'json'
  | 'zip'
  | 'text'
  | 'audio'
  | 'video'
  | 'svg'
  | 'font'
  | 'docx'
  | 'xlsx'
  | 'any';

export interface FaqItem {
  q: string;
  a: string;
}

export interface ToolMeta {
  /** Unique kebab-case id. The tool lives at /tools/<slug>/. */
  slug: string;
  /** Display name, e.g. "Image Compressor". */
  name: string;
  /** One sentence shown on cards and used as the meta description. */
  description: string;
  /** Primary category: decides which folder implements the tool. */
  category: CategoryId;
  /** Other categories where the tool is also listed. */
  also?: CategoryId[];
  /** Extra search words (synonyms, file formats, common misspellings). */
  keywords?: string[];
  /** Lucide icon name in kebab-case (https://lucide.dev/icons). Defaults to the category icon. */
  icon?: string;
  /** File kinds the tool accepts (drives the universal drop box). */
  accepts?: FileKind[];
  /**
   * Implementation module inside the category folder, without ".ts".
   * Defaults to the slug. Several tools may share one module; see docs/TOOL_GUIDE.md.
   */
  module?: string;
  /** Shown in the "Featured" strip of its category. */
  featured?: boolean;
  /** Shown in "Popular" lists and ranked higher in search. */
  popular?: boolean;
  /** Marks tools that are new compared to similar sites. */
  isNew?: boolean;
  /** Optional SEO <title> override (without the site name). */
  title?: string;
  /** Optional "How to use" steps (3–4 short sentences). Generic steps are used otherwise. */
  steps?: string[];
  /** Optional tool-specific FAQ entries, shown before the generic ones. */
  faq?: FaqItem[];
  /** Optional longer paragraph shown under the tool. */
  about?: string;
  /** Fetches an engine or language data the first time it is used, so it does not work offline right away. */
  downloads?: boolean;
  /** Needs a browser feature that may be missing (camera, microphone, screen capture...). */
  requires?: string;
}

export interface ToolContext {
  meta: ToolMeta;
  /** Files handed over from the universal drop box (empty when none). */
  handoff: File[];
  /** Aborted when the tool is unmounted. */
  signal: AbortSignal;
}

/** A tool implementation: renders into root. May return a cleanup function. */
export type ToolMount = (
  root: HTMLElement,
  ctx: ToolContext,
) => void | (() => void) | Promise<void | (() => void)>;

/** A module either default-exports one ToolMount, or a map of slug -> ToolMount. */
export type ToolModuleDefault = ToolMount | Record<string, ToolMount>;

export interface CategoryMeta {
  id: CategoryId;
  name: string;
  /** Short tagline for the category page header. */
  tagline: string;
  description: string;
  icon: string;
  color: string;
}
