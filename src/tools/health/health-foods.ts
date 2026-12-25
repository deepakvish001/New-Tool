import { button, downloadButton, field, fmt, h, input, notice, numberInput, panel, row, select, setChildren, stack, statGrid, table, toast } from '../../lib/ui';
import type { ToolMount } from '../types';
import { NOTE, bars, kcal } from './_health-core';

type Food = [name: string, group: string, serving: string, grams: number, kcal: number, protein: number, carbs: number, fat: number, alias?: string];
// Values per 100 g of the food as eaten: kcal, protein, carbs, fat. Rounded typical home-style values.
const FOODS: Food[] = [
  ['Roti / chapati, plain', 'Breads', '1 medium', 40, 265, 8.5, 50, 3, 'phulka wheat'],
  ['Roti with ghee', 'Breads', '1 medium', 43, 310, 8, 47, 10, 'chapati'],
  ['Plain paratha', 'Breads', '1 piece', 80, 326, 6.5, 45, 13.5],
  ['Aloo paratha', 'Breads', '1 large', 130, 230, 5, 33, 8.8, 'potato'],
  ['Paneer paratha', 'Breads', '1 large', 130, 260, 9, 30, 11.5],
  ['Poori', 'Breads', '1 piece', 25, 380, 7, 44, 19.5, 'puri'],
  ['Bhatura', 'Breads', '1 piece', 80, 330, 7.5, 45, 13],
  ['Naan, plain', 'Breads', '1 piece', 90, 290, 9, 50, 5.5],
  ['Butter naan', 'Breads', '1 piece', 95, 325, 8.5, 48, 11],
  ['Tandoori roti', 'Breads', '1 piece', 60, 270, 9, 54, 1.8],
  ['Bajra roti', 'Breads', '1 piece', 60, 240, 7, 45, 3.5, 'bhakri millet'],
  ['Makki roti', 'Breads', '1 piece', 80, 230, 5, 42, 4.5, 'corn maize'],
  ['White rice, cooked', 'Rice', '1 bowl', 150, 130, 2.7, 28, 0.3, 'chawal'],
  ['Brown rice, cooked', 'Rice', '1 bowl', 150, 115, 2.6, 24, 0.9],
  ['Jeera rice', 'Rice', '1 bowl', 150, 160, 2.8, 28, 4],
  ['Vegetable pulao', 'Rice', '1 bowl', 180, 145, 3, 23, 4.5],
  ['Vegetable biryani', 'Rice', '1 plate', 250, 155, 3.8, 23, 5.3],
  ['Chicken biryani', 'Rice', '1 plate', 300, 170, 9, 19, 6.4],
  ['Mutton biryani', 'Rice', '1 plate', 300, 185, 9, 18.5, 8.3],
  ['Khichdi, moong dal', 'Rice', '1 bowl', 200, 105, 3.8, 17, 2.4],
  ['Curd rice', 'Rice', '1 bowl', 200, 110, 3, 17, 3.3, 'thayir sadam'],
  ['Lemon rice', 'Rice', '1 bowl', 150, 170, 3, 27, 5.6],
  ['Dal tadka', 'Dal and pulses', '1 bowl', 150, 100, 5.5, 13, 3, 'toor arhar'],
  ['Moong dal, plain', 'Dal and pulses', '1 bowl', 150, 80, 5.5, 12.5, 0.9],
  ['Dal makhani', 'Dal and pulses', '1 bowl', 150, 140, 5.5, 14, 7],
  ['Sambar', 'Dal and pulses', '1 bowl', 150, 62, 2.8, 9, 1.7],
  ['Rasam', 'Dal and pulses', '1 bowl', 150, 30, 1, 4.5, 0.9],
  ['Rajma masala', 'Dal and pulses', '1 bowl', 150, 115, 6, 16, 3, 'kidney beans'],
  ['Chole / chana masala', 'Dal and pulses', '1 bowl', 150, 135, 6.3, 17.5, 4.4, 'chickpea'],
  ['Kadhi pakora', 'Dal and pulses', '1 bowl', 150, 100, 3.5, 9, 5.6],
  ['Sprouted moong, raw', 'Dal and pulses', '1 bowl', 100, 32, 3, 6, 0.2, 'sprouts'],
  ['Soya chunks, cooked', 'Dal and pulses', '1 bowl', 100, 120, 17, 11, 0.7, 'meal maker nutrela'],
  ['Aloo gobi', 'Vegetables', '1 bowl', 150, 95, 2.3, 11, 4.7, 'potato cauliflower'],
  ['Aloo matar', 'Vegetables', '1 bowl', 150, 95, 2.7, 13, 3.6],
  ['Bhindi masala', 'Vegetables', '1 bowl', 120, 100, 2, 8.5, 6.5, 'okra ladyfinger'],
  ['Baingan bharta', 'Vegetables', '1 bowl', 150, 80, 1.6, 7.5, 5, 'brinjal eggplant'],
  ['Mixed vegetable sabzi', 'Vegetables', '1 bowl', 150, 85, 2.2, 9, 4.5],
  ['Palak paneer', 'Vegetables', '1 bowl', 150, 135, 6.8, 5, 10],
  ['Paneer butter masala', 'Vegetables', '1 bowl', 150, 205, 7.5, 7.5, 16.3],
  ['Matar paneer', 'Vegetables', '1 bowl', 150, 145, 6.8, 9, 9.3],
  ['Malai kofta', 'Vegetables', '1 bowl', 180, 200, 5, 13, 14.5],
  ['Paneer, raw', 'Dairy', '1 piece, 50 g', 50, 296, 18.5, 3, 23.5, 'cottage cheese'],
  ['Butter chicken', 'Meat, fish, egg', '1 bowl', 200, 160, 11.5, 5, 10.5, 'murgh makhani'],
  ['Chicken curry, home style', 'Meat, fish, egg', '1 bowl', 200, 130, 13, 4, 7],
  ['Tandoori chicken', 'Meat, fish, egg', '1 leg piece', 120, 165, 23, 3, 7],
  ['Chicken tikka', 'Meat, fish, egg', '6 pieces', 150, 150, 24, 3, 4.8],
  ['Chicken breast, cooked', 'Meat, fish, egg', '1 piece', 100, 165, 31, 0, 3.6],
  ['Mutton curry', 'Meat, fish, egg', '1 bowl', 200, 165, 14, 4, 10.4, 'goat lamb rogan josh'],
  ['Fish curry', 'Meat, fish, egg', '1 bowl', 200, 115, 13, 4, 5.3],
  ['Fish fry', 'Meat, fish, egg', '1 piece', 100, 215, 20, 8, 11.5],
  ['Egg, boiled', 'Meat, fish, egg', '1 large', 50, 155, 12.6, 1.1, 10.6, 'anda'],
  ['Masala omelette', 'Meat, fish, egg', '2 eggs', 120, 175, 11, 3, 13.2],
  ['Egg curry', 'Meat, fish, egg', '1 bowl, 2 eggs', 200, 125, 7.5, 5, 8.3],
  ['Idli', 'Breakfast and snacks', '1 piece', 40, 135, 4.2, 27, 0.7],
  ['Plain dosa', 'Breakfast and snacks', '1 piece', 80, 195, 4.4, 32, 5.5],
  ['Masala dosa', 'Breakfast and snacks', '1 piece', 170, 180, 4, 27, 6.2],
  ['Medu vada', 'Breakfast and snacks', '1 piece', 50, 270, 9, 28, 13.5, 'wada'],
  ['Uttapam, vegetable', 'Breakfast and snacks', '1 piece', 130, 165, 4.5, 27, 4.3],
  ['Upma', 'Breakfast and snacks', '1 bowl', 180, 120, 3, 18, 4],
  ['Poha', 'Breakfast and snacks', '1 bowl', 150, 155, 3, 25.5, 4.6, 'flattened rice aval'],
  ['Besan chilla', 'Breakfast and snacks', '1 piece', 70, 195, 9, 22, 7.8, 'cheela'],
  ['Dhokla', 'Breakfast and snacks', '2 pieces', 80, 160, 6.5, 24, 4.2, 'khaman'],
  ['Samosa', 'Breakfast and snacks', '1 piece', 80, 310, 5, 34, 17],
  ['Kachori', 'Breakfast and snacks', '1 piece', 60, 400, 7.5, 44, 21.5],
  ['Onion pakora', 'Breakfast and snacks', '5 pieces', 100, 300, 7, 30, 17, 'bhajiya'],
  ['Vada pav', 'Breakfast and snacks', '1 piece', 130, 225, 5.5, 33, 7.8],
  ['Pav bhaji', 'Breakfast and snacks', '1 plate, 2 pav', 300, 135, 3.5, 19, 5],
  ['Pani puri', 'Breakfast and snacks', '6 pieces', 150, 145, 3, 23, 4.6, 'golgappa puchka'],
  ['Bhel puri', 'Breakfast and snacks', '1 plate', 150, 180, 4.5, 30, 4.7],
  ['Sabudana khichdi', 'Breakfast and snacks', '1 bowl', 150, 210, 2.8, 34, 7.2],
  ['Veg momos, steamed', 'Breakfast and snacks', '6 pieces', 150, 140, 4.5, 24, 2.9],
  ['Roasted chana', 'Breakfast and snacks', '1 handful', 30, 370, 20, 58, 6],
  ['Whole milk', 'Dairy', '1 glass', 250, 62, 3.2, 4.8, 3.4, 'doodh'],
  ['Toned milk', 'Dairy', '1 glass', 250, 58, 3.1, 4.8, 3],
  ['Curd, plain', 'Dairy', '1 bowl', 150, 61, 3.4, 4.7, 3.3, 'dahi yogurt'],
  ['Raita, vegetable', 'Dairy', '1 bowl', 150, 50, 2.6, 4.8, 2.3],
  ['Sweet lassi', 'Drinks', '1 glass', 250, 80, 2.4, 12.5, 2.3],
  ['Chaas / buttermilk, salted', 'Drinks', '1 glass', 250, 18, 1, 1.7, 0.8],
  ['Masala chai with milk and sugar', 'Drinks', '1 cup', 150, 52, 1.2, 8, 1.7, 'tea'],
  ['Milk coffee with sugar', 'Drinks', '1 cup', 150, 52, 1.5, 7.8, 1.7, 'filter coffee'],
  ['Coconut water', 'Drinks', '1 glass', 250, 19, 0.5, 4, 0.2, 'nariyal'],
  ['Ghee', 'Fats and extras', '1 teaspoon', 5, 895, 0, 0, 99.5, 'clarified butter'],
  ['Cooking oil', 'Fats and extras', '1 tablespoon', 14, 884, 0, 0, 100],
  ['Coconut chutney', 'Fats and extras', '2 tablespoons', 30, 180, 3, 8, 15.5],
  ['Mango pickle', 'Fats and extras', '1 teaspoon', 10, 180, 1.5, 8, 16, 'achar'],
  ['Papad, roasted', 'Fats and extras', '1 piece', 10, 330, 22, 55, 2.5],
  ['Sugar', 'Fats and extras', '1 teaspoon', 4, 387, 0, 100, 0, 'cheeni'],
  ['Jaggery', 'Fats and extras', '1 small piece', 10, 383, 0.4, 95, 0.1, 'gur'],
  ['Peanuts, roasted', 'Fats and extras', '1 handful', 30, 585, 24, 21, 49, 'moongphali'],
  ['Gulab jamun', 'Sweets', '1 piece', 50, 320, 5.5, 50, 11],
  ['Rasgulla', 'Sweets', '1 piece', 50, 186, 4, 40, 1.2],
  ['Jalebi', 'Sweets', '1 piece', 40, 370, 3, 62, 12.5],
  ['Besan laddu', 'Sweets', '1 piece', 40, 470, 8.5, 50, 26.5],
  ['Kaju katli', 'Sweets', '1 piece', 15, 450, 10, 56, 21, 'barfi'],
  ['Kheer, rice', 'Sweets', '1 bowl', 150, 140, 3.7, 21, 4.6, 'payasam'],
  ['Gajar halwa', 'Sweets', '1 bowl', 100, 220, 4, 28, 10.4, 'carrot'],
  ['Banana', 'Fruit', '1 medium', 110, 89, 1.1, 22.8, 0.3, 'kela'],
  ['Mango', 'Fruit', '1 cup pieces', 165, 60, 0.8, 15, 0.4, 'aam'],
  ['Apple', 'Fruit', '1 medium', 180, 52, 0.3, 13.8, 0.2, 'seb'],
  ['Papaya', 'Fruit', '1 cup pieces', 145, 43, 0.5, 10.8, 0.3],
  ['Guava', 'Fruit', '1 medium', 100, 68, 2.6, 14.3, 1, 'amrood'],
];

const mount: ToolMount = (root) => {
  const per = (f: Food, g: number) => ({ g, kcal: (f[4] * g) / 100, p: (f[5] * g) / 100, c: (f[6] * g) / 100, f: (f[7] * g) / 100 });
  const plate: { food: Food; servings: number }[] = [
    { food: FOODS.find((f) => f[0].startsWith('Roti / chapati'))!, servings: 2 },
    { food: FOODS.find((f) => f[0] === 'Dal tadka')!, servings: 1 },
    { food: FOODS.find((f) => f[0] === 'Curd, plain')!, servings: 1 },
  ];
  const groups = [...new Set(FOODS.map((f) => f[1]))];
  const search = input({ type: 'search', placeholder: 'Search: dosa, paneer, chai…', onInput: () => list() });
  const group = select([{ value: '', label: 'All groups' }, ...groups.map((g) => ({ value: g, label: g }))], { onChange: () => list() });
  const basis = select([{ value: 'serving', label: 'Per serving' }, { value: '100', label: 'Per 100 g' }], { onChange: () => list() });
  const sort = select([{ value: 'group', label: 'By food group' }, { value: 'name', label: 'Name A–Z' }, { value: 'low', label: 'Fewest calories' }, { value: 'protein', label: 'Most protein' }], { onChange: () => list() });
  const listBox = h('div'), plateBox = h('div', { class: 'tk-col' }), totals = h('div', { class: 'tk-col' }), count = h('div', { class: 'tk-hint', 'aria-live': 'polite' });
  const grams = (f: Food) => (basis.value === '100' ? 100 : f[3]);

  function list() {
    const words = search.value.toLowerCase().split(/\s+/).filter(Boolean);
    const found = FOODS.filter((f) => (!group.value || f[1] === group.value) && words.every((w) => `${f[0]} ${f[1]} ${f[8] ?? ''}`.toLowerCase().includes(w)));
    const val = (f: Food) => per(f, grams(f));
    if (sort.value === 'name') found.sort((a, b) => a[0].localeCompare(b[0]));
    if (sort.value === 'low') found.sort((a, b) => val(a).kcal - val(b).kcal);
    if (sort.value === 'protein') found.sort((a, b) => val(b).p - val(a).p);
    count.textContent = `${found.length} of ${FOODS.length} foods`;
    setChildren(
      listBox,
      found.length
        ? table(['Food', 'kcal', '', 'Protein g', 'Carbs g', 'Fat g'], found.map((f) => {
            const x = val(f);
            return [h('div', { style: 'white-space:normal;min-width:118px' }, f[0], h('div', { class: 'tk-hint' }, basis.value === '100' ? '100 g' : `${f[2]} (${f[3]} g)`)), Math.round(x.kcal),
              button('Add', { icon: 'plus', size: 'sm', title: `Add ${f[0]} to my plate`, onClick: () => { const e = plate.find((p) => p.food === f); if (e) e.servings = (Number.isFinite(e.servings) ? e.servings : 0) + 1; else plate.push({ food: f, servings: 1 }); drawPlate(); toast(`${f[0]} added to your plate`); } }),
              Number(x.p.toFixed(1)), Number(x.c.toFixed(1)), Number(x.f.toFixed(1))];
          }))
        : notice('No food matches. Try another spelling or choose "All groups".', 'info'),
    );
  }
  const valid = (n: number) => (Number.isFinite(n) && n >= 0 && n <= 100 ? n : 0);
  function sum() {
    const t = plate.reduce((a, e) => { const x = per(e.food, e.food[3] * valid(e.servings)); return { kcal: a.kcal + x.kcal, p: a.p + x.p, c: a.c + x.c, f: a.f + x.f }; }, { kcal: 0, p: 0, c: 0, f: 0 });
    const bad = plate.some((e) => valid(e.servings) !== e.servings);
    setChildren(
      totals,
      bad ? notice('Amounts must be between 0 and 100 servings. Invalid rows count as 0.', 'warn') : null,
      statGrid([{ label: 'My plate', value: kcal(t.kcal), big: true, hint: `${fmt((t.kcal / 2000) * 100, 0)}% of a 2,000 kcal day` }, { label: 'Protein', value: `${fmt(t.p, 1)} g` }, { label: 'Carbs', value: `${fmt(t.c, 1)} g` }, { label: 'Fat', value: `${fmt(t.f, 1)} g` }]),
      t.kcal > 0 ? bars([{ label: 'Protein', value: t.p * 4, text: kcal(t.p * 4), tone: 'success' }, { label: 'Carbs', value: t.c * 4, text: kcal(t.c * 4), tone: 'info' }, { label: 'Fat', value: t.f * 9, text: kcal(t.f * 9), tone: 'warning' }]) : null,
    );
  }
  function drawPlate() {
    setChildren(
      plateBox,
      plate.length
        ? plate.map((e) => {
            const info = h('span', { class: 'tk-hint' });
            const paint = () => { const g = e.food[3] * valid(e.servings); info.textContent = `${fmt(g, 0)} g, ${kcal(per(e.food, g).kcal)}`; };
            const qty = numberInput({ value: e.servings, min: 0, max: 100, step: 0.5, attrs: { 'aria-label': `Servings of ${e.food[0]}`, style: 'width:84px' }, onInput: (v: string) => { e.servings = v === '' ? 0 : Number(v); paint(); sum(); } });
            paint();
            return h('div', { style: 'display:flex;flex-wrap:wrap;align-items:center;gap:8px 12px;padding:8px 0;border-bottom:1px solid var(--border)' },
              h('div', { style: 'flex:1 1 170px;min-width:0' }, h('div', { style: 'font-weight:600' }, e.food[0]), h('div', { class: 'tk-hint' }, `1 serving = ${e.food[2]}, ${e.food[3]} g`)),
              qty, info,
              button('', { icon: 'x', size: 'sm', title: `Remove ${e.food[0]}`, onClick: () => { plate.splice(plate.indexOf(e), 1); drawPlate(); } }));
          })
        : h('p', { class: 'tk-hint' }, 'Your plate is empty. Press Add next to a food below.'),
    );
    sum();
  }
  const q = (s: string | number) => `"${String(s).replace(/"/g, '""')}"`;
  const plateCsv = () => ['Food,Servings,Grams,kcal,Protein g,Carbs g,Fat g', ...plate.map((e) => { const x = per(e.food, e.food[3] * valid(e.servings)); return [e.food[0], valid(e.servings), Math.round(x.g), Math.round(x.kcal), x.p.toFixed(1), x.c.toFixed(1), x.f.toFixed(1)].map(q).join(','); })].join('\n');
  const allCsv = () => ['Food,Group,Serving,Serving g,kcal per serving,kcal per 100 g,Protein g per 100 g,Carbs g per 100 g,Fat g per 100 g', ...FOODS.map((f) => [f[0], f[1], f[2], f[3], Math.round((f[4] * f[3]) / 100), f[4], f[5], f[6], f[7]].map(q).join(','))].join('\n');

  root.append(
    stack(
      panel({ title: 'My plate', actions: [downloadButton('CSV', plateCsv, 'my-plate.csv', 'text/csv'), button('Clear', { icon: 'trash', size: 'sm', onClick: () => { plate.length = 0; drawPlate(); } })] }, plateBox, totals),
      panel({ title: 'Food table', actions: [downloadButton('All foods CSV', allCsv, 'indian-food-calories.csv', 'text/csv')] },
        row(field('Search', search), field('Group', group), field('Show', basis), field('Sort', sort)), count, listBox),
      h('p', { class: 'tk-hint', style: 'margin:0' }, `Values are approximate, for typical home or restaurant recipes. Oil, ghee, sugar and portion size can change a dish by 30% or more, so weigh your portion for a closer figure. ${NOTE}`),
    ),
  );
  list();
  drawPlate();
};
export default mount;
