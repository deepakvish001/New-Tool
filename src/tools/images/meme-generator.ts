/**
 * Meme Generator: classic top/bottom Impact-style captions plus free text boxes.
 */
import { textEditor } from './_fx-texteditor';
import { createCanvas } from '../../lib/ui';
import { FONT_CHOICES } from './_fx-ui';

function sample(): HTMLCanvasElement {
  const W = 1000, H = 760;
  const c = createCanvas(W, H);
  const g = c.getContext('2d')!;
  const gr = g.createLinearGradient(0, 0, W, H);
  gr.addColorStop(0, '#355c7d');
  gr.addColorStop(0.5, '#6c5b7b');
  gr.addColorStop(1, '#c06c84');
  g.fillStyle = gr;
  g.fillRect(0, 0, W, H);
  // a friendly placeholder face
  g.fillStyle = '#ffd166';
  g.beginPath();
  g.arc(W / 2, H / 2, 170, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = '#3d2c1e';
  g.beginPath();
  g.arc(W / 2 - 60, H / 2 - 40, 20, 0, Math.PI * 2);
  g.arc(W / 2 + 60, H / 2 - 40, 20, 0, Math.PI * 2);
  g.fill();
  g.lineWidth = 16;
  g.lineCap = 'round';
  g.strokeStyle = '#3d2c1e';
  g.beginPath();
  g.arc(W / 2, H / 2 + 20, 80, 0.15 * Math.PI, 0.85 * Math.PI);
  g.stroke();
  return c;
}

const IMPACT = FONT_CHOICES[0].value;
const memeText = { font: IMPACT, color: '#ffffff', stroke: '#000000', strokeW: 9, upper: true, bold: false, shadow: false, width: 0.94, size: 9.5, autoFit: true };

export default textEditor({
  initialLayers: () => [
    { ...memeText, text: 'When the code works', y: 0.025, anchor: 'top' },
    { ...memeText, text: 'on the first try', y: 0.975, anchor: 'bottom' },
  ],
  defaults: { ...memeText, autoFit: false, size: 7 },
  suffix: '-meme',
  blankOption: true,
  sample,
  addLabel: 'Add text box',
});
