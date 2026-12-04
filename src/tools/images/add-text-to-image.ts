/**
 * Add Text to Image: draggable text layers with fonts, colours, outline and shadow.
 */
import { textEditor } from './_fx-texteditor';
import { createCanvas } from '../../lib/ui';
import { FONT_CHOICES } from './_fx-ui';

function sample(): HTMLCanvasElement {
  const W = 1200, H = 800;
  const c = createCanvas(W, H);
  const g = c.getContext('2d')!;
  const sky = g.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, '#1d3b72');
  sky.addColorStop(0.6, '#e07b5f');
  sky.addColorStop(1, '#f7c77b');
  g.fillStyle = sky;
  g.fillRect(0, 0, W, H);
  g.fillStyle = '#2a2340';
  g.beginPath();
  g.moveTo(0, H);
  for (let x = 0; x <= W; x += 40) g.lineTo(x, H * 0.7 - Math.sin(x / 140) * 60 - Math.sin(x / 47) * 18);
  g.lineTo(W, H);
  g.fill();
  return c;
}

export default textEditor({
  initialLayers: () => [{ text: 'Your text here', y: 0.42, size: 9, font: FONT_CHOICES[1].value, bold: true, color: '#ffffff', shadow: true }],
  defaults: { font: FONT_CHOICES[1].value, size: 6, color: '#ffffff', shadow: true, bold: true },
  suffix: '-text',
  sample,
});
