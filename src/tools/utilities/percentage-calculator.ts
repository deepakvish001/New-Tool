import { calcTool } from '../../lib/factories';
import { fmt } from '../../lib/ui';

export default calcTool({
  fields: [
    {
      key: 'mode',
      label: 'Calculate',
      type: 'select',
      options: [
        { value: 'of', label: 'What is X% of Y?' },
        { value: 'is', label: 'X is what % of Y?' },
        { value: 'change', label: '% change from X to Y' },
      ],
      default: 'of',
    },
    { key: 'x', label: 'X', type: 'number', default: 15 },
    { key: 'y', label: 'Y', type: 'number', default: 200 },
  ],
  compute: ({ mode, x, y }) => {
    if (!Number.isFinite(x) || !Number.isFinite(y)) return { error: 'Enter both numbers.' };
    if (mode === 'of') return { results: [{ label: `${fmt(x)}% of ${fmt(y)}`, value: fmt((x / 100) * y, 6), big: true }] };
    if (y === 0) return { error: 'Y cannot be zero.' };
    if (mode === 'is') return { results: [{ label: `${fmt(x)} is this percent of ${fmt(y)}`, value: `${fmt((x / y) * 100, 6)}%`, big: true }] };
    if (x === 0) return { error: 'X cannot be zero for percentage change.' };
    const ch = ((y - x) / Math.abs(x)) * 100;
    return {
      results: [
        { label: ch >= 0 ? 'Increase' : 'Decrease', value: `${fmt(Math.abs(ch), 6)}%`, big: true },
        { label: 'Difference', value: fmt(y - x, 6) },
      ],
    };
  },
});
