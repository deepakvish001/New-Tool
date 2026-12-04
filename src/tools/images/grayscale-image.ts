import { imageTool } from '../../lib/factories';

export default imageTool({
  options: [{ key: 'amount', label: 'Intensity', type: 'range', min: 0, max: 100, default: 100, unit: '%' }],
  process: (src, o) => {
    const g = src.getContext('2d')!;
    const d = g.getImageData(0, 0, src.width, src.height);
    const p = d.data;
    const a = o.amount / 100;
    for (let i = 0; i < p.length; i += 4) {
      const y = 0.2126 * p[i] + 0.7152 * p[i + 1] + 0.0722 * p[i + 2];
      p[i] += (y - p[i]) * a;
      p[i + 1] += (y - p[i + 1]) * a;
      p[i + 2] += (y - p[i + 2]) * a;
    }
    g.putImageData(d, 0, 0);
    return src;
  },
  suffix: '-grayscale',
  compare: true,
});
