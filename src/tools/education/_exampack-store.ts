/** Saved work of the exam tools: one key in this browser, checked on the way in, with a backup file. */
import { button, downloadText, pickFiles, toast } from '../../lib/ui';

export interface Store<T> {
  value: T;
  /** False when the browser did not keep it (full storage, private window). */
  save(): boolean;
  /** Save, back up and open buttons work on the same data. */
  buttons(o: { file: string; onOpen: () => void; confirmText: string }): HTMLElement[];
}
/** `clean` must accept anything (null, old versions, damaged data) and return usable data. */
export function store<T>(id: string, clean: (raw: any) => T): Store<T> {
  const key = 'tn:tool:exam-' + id;
  const app = 'tuloza-' + id;
  let raw: any = null;
  try {
    raw = JSON.parse(localStorage.getItem(key) ?? 'null');
  } catch {
    /* damaged: start again */
  }
  const tidy = (x: any): T => {
    try {
      return clean(x);
    } catch {
      return clean(null);
    }
  };
  const s: Store<T> = {
    value: tidy(raw),
    save() {
      try {
        localStorage.setItem(key, JSON.stringify(s.value));
        return true;
      } catch {
        return false;
      }
    },
    buttons: (o) => [
      button('Save backup file', { icon: 'download', size: 'sm', onClick: () => downloadText(JSON.stringify({ app, version: 1, savedAt: new Date().toISOString(), data: s.value }), o.file, 'application/json') }),
      button('Open backup file', { icon: 'upload', size: 'sm', onClick: async () => {
        const [f] = await pickFiles('.json,application/json');
        if (!f) return;
        let j: any = null;
        try {
          j = JSON.parse(await f.text());
        } catch {
          /* message below */
        }
        if (j?.app !== app || !j.data) return toast('This is not a backup file of this tool.', 'error', 4000);
        if (!confirm(o.confirmText)) return;
        s.value = tidy(j.data);
        if (!s.save()) toast('This browser could not save it. Free some space or leave the private window.', 'error', 5000);
        o.onOpen();
        toast('Backup opened');
      } }),
    ],
  };
  return s;
}
export const str = (v: unknown, max = 200, or = '') => (typeof v === 'string' ? v.slice(0, max) : or);
export const num = (v: unknown, lo: number, hi: number, or: number) => (typeof v === 'number' && Number.isFinite(v) && v >= lo && v <= hi ? v : or);
export const one = <T extends string | number>(v: unknown, list: readonly T[], or: T): T => (list.includes(v as T) ? (v as T) : or);
export const list = (v: unknown): any[] => (Array.isArray(v) ? v : []);
