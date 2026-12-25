/**
 * Declarative option forms. Used by all tool factories and usable directly.
 *
 *   const opts = renderOptions([
 *     { key: 'width', label: 'Width', type: 'number', default: 800, min: 1 },
 *     { key: 'fit', label: 'Fit', type: 'select', options: ['contain', 'cover'], default: 'contain' },
 *   ], (values) => update(values));
 *   root.append(opts.el);
 */
import {
  h,
  input,
  numberInput,
  textarea,
  select,
  checkbox,
  range,
  segmented,
  colorInput,
  type SelectOption,
} from './ui';
import { presets } from './preset';

type Base = {
  key: string;
  label: string;
  hint?: string;
  /** Width inside a horizontal options row. */
  width?: 'sm' | 'md' | 'lg' | 'full';
  /** Show this option only when the function returns true. */
  showIf?: (values: Record<string, any>) => boolean;
};

export type OptionSpec = Base &
  (
    | { type: 'checkbox'; default?: boolean }
    | { type: 'select'; options: SelectOption[]; default?: string }
    | { type: 'segmented'; options: SelectOption[]; default?: string }
    | { type: 'number'; default?: number; min?: number; max?: number; step?: number; placeholder?: string }
    | { type: 'range'; default: number; min: number; max: number; step?: number; unit?: string; format?: (v: number) => string }
    | { type: 'text'; default?: string; placeholder?: string; mono?: boolean }
    | { type: 'textarea'; default?: string; placeholder?: string; rows?: number; mono?: boolean }
    | { type: 'color'; default?: string }
    | { type: 'date' | 'time' | 'datetime-local' | 'month'; default?: string }
  );

export type OptionValues = Record<string, any>;

export interface RenderedOptions {
  el: HTMLElement;
  values: OptionValues;
  /** Set a value programmatically (does not fire onChange unless fire=true). */
  set(key: string, value: any, fire?: boolean): void;
  /** Re-evaluate showIf conditions. */
  refresh(): void;
}

let uid = 0;

const hasMonthPicker = () => input({ type: 'month' }).type === 'month';
/** A list of months and a year, for browsers without <input type="month">. Values look like "2025-04". */
function monthFields(value: string, onInput: (v: string) => void) {
  const lang = document.documentElement.lang || undefined;
  const month = select(
    Array.from({ length: 12 }, (_, i) => ({ value: String(i + 1).padStart(2, '0'), label: new Date(2000, i, 1).toLocaleDateString(lang, { month: 'long' }) })),
    { onChange: () => send(), attrs: { style: 'flex:2' } },
  );
  const year = numberInput({ min: 1900, max: 2200, step: 1, onInput: () => send(), attrs: { style: 'flex:1', inputmode: 'numeric' } });
  const send = () => onInput(/^\d{4}$/.test(year.value) ? `${year.value}-${month.value}` : '');
  const set = (v: string) => {
    const m = /^(\d{4})-(\d{2})/.exec(v ?? '');
    year.value = m?.[1] ?? '';
    month.value = m?.[2] ?? '01';
  };
  set(value);
  return { el: h('div', { style: 'display:flex;gap:6px' }, month, year), set };
}

export function defaultsOf(specs: OptionSpec[]): OptionValues {
  const v: OptionValues = {};
  for (const s of specs) {
    switch (s.type) {
      case 'checkbox':
        v[s.key] = s.default ?? false;
        break;
      case 'number':
        v[s.key] = s.default ?? NaN;
        break;
      case 'range':
        v[s.key] = s.default;
        break;
      case 'select':
      case 'segmented': {
        const first = s.options[0];
        v[s.key] = s.default ?? (typeof first === 'string' ? first : first?.value) ?? '';
        break;
      }
      case 'color':
        v[s.key] = s.default ?? '#000000';
        break;
      default:
        v[s.key] = (s as any).default ?? '';
    }
  }
  return v;
}

/** Read settings from the address (?set=key:value) for the options this form has. */
function fromAddress(specs: OptionSpec[]): OptionValues {
  const given = presets();
  const out: OptionValues = {};
  for (const s of specs) {
    const raw = given[s.key];
    if (raw === undefined) continue;
    if (s.type === 'checkbox') out[s.key] = raw === 'true' || raw === '1';
    else if (s.type === 'number' || s.type === 'range') {
      const n = Number(raw);
      if (Number.isFinite(n)) out[s.key] = Math.min(s.max ?? Infinity, Math.max(s.min ?? -Infinity, n));
    } else if (s.type === 'select' || s.type === 'segmented') {
      if (s.options.some((o) => (typeof o === 'string' ? o : o.value) === raw)) out[s.key] = raw;
    } else out[s.key] = raw;
  }
  return out;
}

export function renderOptions(
  specs: OptionSpec[],
  onChange?: (values: OptionValues, key: string) => void,
  o: { stack?: boolean; initial?: OptionValues } = {},
): RenderedOptions {
  const values: OptionValues = { ...defaultsOf(specs), ...o.initial, ...fromAddress(specs) };
  const el = h('div', { class: 'tk-options' + (o.stack ? ' stack' : '') });
  const setters: Record<string, (v: any) => void> = {};
  const wrappers: { spec: OptionSpec; node: HTMLElement }[] = [];
  const fire = (key: string) => {
    refresh();
    onChange?.(values, key);
  };

  for (const s of specs) {
    let control: HTMLElement;
    let valueLabel: HTMLElement | null = null;
    switch (s.type) {
      case 'checkbox': {
        const c = checkbox(s.label, {
          checked: values[s.key],
          onChange: (v) => {
            values[s.key] = v;
            fire(s.key);
          },
        });
        setters[s.key] = (v) => (c.input.checked = !!v);
        control = c;
        break;
      }
      case 'select': {
        const c = select(s.options, {
          value: values[s.key],
          onChange: (v) => {
            values[s.key] = v;
            fire(s.key);
          },
        });
        setters[s.key] = (v) => (c.value = v);
        control = c;
        break;
      }
      case 'segmented': {
        const c = segmented(s.options, {
          value: values[s.key],
          onChange: (v) => {
            values[s.key] = v;
            fire(s.key);
          },
        });
        setters[s.key] = (v) => (c.value = v);
        control = c;
        break;
      }
      case 'number': {
        const c = numberInput({
          value: Number.isFinite(values[s.key]) ? values[s.key] : '',
          min: s.min,
          max: s.max,
          step: s.step ?? 'any',
          placeholder: s.placeholder,
          onInput: (v) => {
            values[s.key] = v === '' ? NaN : Number(v);
            fire(s.key);
          },
        });
        setters[s.key] = (v) => (c.value = Number.isFinite(v) ? String(v) : '');
        control = c;
        break;
      }
      case 'range': {
        const formatV = (v: number) => (s.format ? s.format(v) : `${v}${s.unit ?? ''}`);
        valueLabel = h('span', { class: 'tk-val' }, formatV(values[s.key]));
        const c = range({
          min: s.min,
          max: s.max,
          step: s.step,
          value: values[s.key],
          onInput: (v) => {
            values[s.key] = v;
            valueLabel!.textContent = formatV(v);
            fire(s.key);
          },
        });
        setters[s.key] = (v) => {
          c.value = String(v);
          valueLabel!.textContent = formatV(v);
        };
        control = c;
        break;
      }
      case 'textarea': {
        const c = textarea({
          value: values[s.key],
          rows: s.rows ?? 4,
          mono: s.mono,
          placeholder: s.placeholder,
          onInput: (v) => {
            values[s.key] = v;
            fire(s.key);
          },
        });
        c.style.minHeight = '0';
        setters[s.key] = (v) => (c.value = v);
        control = c;
        break;
      }
      case 'color': {
        const c = colorInput({
          value: values[s.key],
          onInput: (v) => {
            values[s.key] = v;
            fire(s.key);
          },
        });
        setters[s.key] = (v) => (c.value = v);
        control = c;
        break;
      }
      case 'month':
        // Firefox and Safari on computers have no month picker, only a bare text box.
        if (!hasMonthPicker()) {
          const c = monthFields(values[s.key], (v) => {
            values[s.key] = v;
            fire(s.key);
          });
          setters[s.key] = c.set;
          control = c.el;
          break;
        }
      // falls through
      default: {
        const type = s.type === 'text' ? 'text' : s.type;
        const c = input({
          type,
          value: values[s.key],
          placeholder: (s as any).placeholder,
          mono: (s as any).mono,
          onInput: (v) => {
            values[s.key] = v;
            fire(s.key);
          },
        });
        setters[s.key] = (v) => (c.value = v);
        control = c;
      }
    }
    // Tie the visible label to its control for screen readers.
    const native = control instanceof HTMLInputElement || control instanceof HTMLSelectElement || control instanceof HTMLTextAreaElement;
    const id = `opt-${++uid}`;
    if (native) control.id = id;
    else if (s.type !== 'checkbox') {
      control.setAttribute('role', 'group');
      control.setAttribute('aria-labelledby', id);
    }
    const widthCls = s.type === 'checkbox' ? 'is-check' : s.width ? 'w-' + s.width : '';
    const node =
      s.type === 'checkbox'
        ? h('div', { class: 'tk-field ' + widthCls }, control, s.hint ? h('span', { class: 'tk-hint' }, s.hint) : null)
        : h(
            'div',
            { class: 'tk-field ' + widthCls },
            h(native ? 'label' : 'div', { class: 'tk-label', ...(native ? { for: id } : { id }) }, h('span', null, s.label), valueLabel),
            control,
            s.hint ? h('span', { class: 'tk-hint' }, s.hint) : null,
          );
    wrappers.push({ spec: s, node });
    el.append(node);
  }

  function refresh() {
    for (const w of wrappers) {
      if (!w.spec.showIf) continue;
      try {
        w.node.hidden = !w.spec.showIf(values);
      } catch {
        /* showIf may reference state that is not ready during the first render */
      }
    }
  }
  refresh();

  return {
    el,
    values,
    set(key, value, doFire = false) {
      values[key] = value;
      setters[key]?.(value);
      if (doFire) fire(key);
      else refresh();
    },
    refresh,
  };
}
