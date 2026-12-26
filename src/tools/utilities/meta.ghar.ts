import { defineTools } from '../define';

export default defineTools('utilities', [
  {
    slug: 'steel-weight-calculator',
    name: 'Steel Weight Calculator (Sariya)',
    title: 'Steel Weight Calculator: TMT Sariya kg per Rod',
    description: 'Find the weight of TMT rods from 6 to 40 mm in kg, quintal and tonne, with bundles, price and rods in 1 tonne. Also plate, pipe and angle.',
    icon: 'weight',
    also: ['india'],
    isNew: true,
    keywords: [
      'sariya weight calculator', 'tmt bar weight', 'steel weight per metre', 'rod weight calculator', 'saria ka wajan', 'sariya ka vajan kaise nikale', '12mm sariya weight', '8mm rod weight', '10mm sariya', '16mm rod weight kg', 'how many rods in 1 ton', '1 bundle sariya', 'rebar weight', 'd2/162', 'ms pipe weight', 'ms plate weight', 'ms angle weight', 'steel rate per kg',
      'सरिया का वजन', 'सरिया वजन कैलकुलेटर', '1 टन में कितने सरिया',
    ],
    steps: [
      'Choose feet or metres, then the thickness of the rod and its length.',
      'Enter how many pieces or bundles you need, or the kilos you have, and add a row for each size.',
      'Put in the price of 1 kg from your dealer, with GST if it comes on top.',
      'Send the list on WhatsApp, or save it as a PDF or picture. The table below shows rods in 1 tonne.',
    ],
    about:
      'The weight of one metre of steel rod in kg is the thickness in mm times itself, divided by 162.2. This comes from the density of steel, 7850 kg in a cubic metre. A 12 mm rod therefore weighs 0.888 kg a metre and about 10.65 kg for 12 metres. Plate, round pipe, box pipe, angle, square and flat bar are worked out from the same density. Real rods may differ: IS 1786 allows about 7% for 8 and 10 mm, 5% for 12 and 16 mm and 3% above that. The tool does not say how much steel your house needs and does not make a bar bending list, that is the work of an engineer.',
    faq: [
      { q: 'What is the weight of a 12 mm rod of 40 feet?', a: 'About 10.8 kg. 40 feet are 12.19 metres and a 12 mm rod weighs 0.888 kg a metre. Dealers often sell 12 metre rods, which weigh about 10.65 kg.' },
      { q: 'How many rods are there in 1 tonne of 8, 10, 12 and 16 mm?', a: 'With 12 metre rods about 211 of 8 mm, 135 of 10 mm, 94 of 12 mm and 53 of 16 mm. The table on this page does the sum for any weight and length.' },
      { q: 'How many rods are in one bundle of sariya?', a: 'Usually 10 rods of 8 mm, 7 of 10 mm, 5 of 12 mm, 3 of 16 mm and 2 of 20 mm, which is about 47 to 59 kg. Some mills tie other numbers, so count your own bundle.' },
      { q: 'Why is the formula D squared by 162?', a: 'It is the area of the rod times the weight of steel, with the units already sorted out. The area is 0.7854 × D × D in square mm, and one metre of 1 square mm steel weighs 0.00785 kg. Multiplied, that is D × D ÷ 162.2.' },
      { q: 'The weighbridge shows less than the sum. Is that cheating?', a: 'Not always. A rod may be a few percent lighter or heavier than the table and still pass the standard. If a full load is more than about 5% too light, ask the dealer and check the marked size and brand on the rods.' },
    ],
  },
  {
    slug: 'plaster-calculator',
    name: 'Plaster Calculator',
    title: 'Plaster Calculator: Cement Bags and Sand Needed',
    description: 'Work out cement bags and sand for wall and ceiling plaster, with doors and windows taken off, any thickness and mix, cost, putty and paint.',
    icon: 'brick-wall',
    also: ['india'],
    isNew: true,
    keywords: [
      'plaster calculation', 'cement for plaster', 'sand for plaster', 'plaster me kitna cement lagega', 'plaster ka hisab', '100 sq ft plaster cement', '12mm plaster', '1:6 plaster', '1:4 mortar', 'wall plaster material', 'ceiling plaster', 'putty calculator', 'plastering cost per sq ft', 'brass of sand', 'chhat ka plaster',
      'प्लास्टर कैलकुलेटर', 'प्लास्टर में कितना सीमेंट लगेगा', 'प्लास्टर का हिसाब',
    ],
    steps: [
      'Add each room, wall or ceiling with its size in feet and inches or metres.',
      'Enter the doors and windows, so that they are taken off.',
      'Choose the thickness and the mix, and put in your prices of cement and sand.',
      'Read the bags of cement and the sand, and send the list to the shop or the mason.',
    ],
    about:
      'Wet mortar is the area times the thickness. Dry cement and sand take more room than wet mortar, so the volume is multiplied by 1.33. Another 20% is added for joints, hollows and what falls down; the central public works rate analysis also counts about 0.144 cubic metre for 10 square metres of 12 mm plaster, which is 20% more than the bare sum. Both numbers can be changed. One bag of cement is 50 kg, loose cement weighs 1440 kg in a cubic metre, and 1 brass of sand is 100 cubic feet. Common choices are 12 mm on the even side of a brick wall, 15 mm on the rough side and 6 mm on a concrete ceiling. The tool does not know how uneven your walls are, so buy the last bags only when you see how far the first ones go.',
    faq: [
      { q: 'How many bags of cement are needed for 100 square feet of plaster?', a: 'About three quarters of a bag for 12 mm in a 1:6 mix, with 20% extra, and about 5.4 cubic feet of sand. In a 1:4 mix it is a little over 1 bag.' },
      { q: 'Which mix is right for plaster?', a: '1:6 is common for inside walls, 1:4 for outside walls and 1:3 or 1:4 for ceilings and wet places. The first number is cement, the second sand, measured with the same box. Follow the drawing or your engineer when there is one.' },
      { q: 'How thick should plaster be?', a: 'Usually 12 mm on the smooth side of a brick wall, 15 mm on the rough side and 6 mm on a concrete ceiling. 20 mm is put on outside walls in two coats.' },
      { q: 'Are doors and windows taken off for the bill of the mason?', a: 'It depends on what you agreed. The 1976 text of IS 1200 part 12 takes nothing off up to 0.5 square metre, one side up to 3 square metres when both sides get plaster, and both sides above that. Choose it under "Waste, dry volume and labour". A new edition is out, so check the contract.' },
      { q: 'How much putty and paint do I need?', a: 'Two coats of putty take about 1 kg for 15 square feet, and two coats of plain emulsion about 1 litre for 140 square feet. Rough walls take more. The coverage is printed on the bag and the tin, so put in that number.' },
    ],
  },
  {
    slug: 'wood-cft-calculator',
    name: 'Wood CFT Calculator (Lakdi)',
    title: 'Wood CFT Calculator: Timber and Round Log',
    description: 'Measure sawn timber and round logs in cubic feet (CFT) and cubic metres, many sizes at once, with price and the wood for a door frame.',
    icon: 'logs',
    also: ['india'],
    isNew: true,
    keywords: [
      'cft calculator', 'wood cft', 'timber cft', 'lakdi ka hisab', 'lakdi ka cft kaise nikale', 'lakdi ki napai', 'round log cft', 'gol lakdi ka cft', 'quarter girth formula', 'hoppus', 'chaukhat ki lakdi', 'door frame wood', 'sagwan rate per cft', 'timber volume', 'wood price calculator', 'ghan foot',
      'लकड़ी का हिसाब', 'लकड़ी सीएफटी', 'गोल लकड़ी का घन फुट', 'चौखट की लकड़ी',
    ],
    steps: [
      'Choose feet or metres for the length, and inches or mm for the width and thickness.',
      'Add a row for each size: sawn wood by width and thickness, a log by its girth.',
      'Put in the price of 1 cubic foot. A row can have its own price for another kind of wood.',
      'Use the door frame box to add the wood of a chaukhat, then send or print the list.',
    ],
    about:
      'Sawn wood is length in feet times width and thickness in inches, divided by 144. A plank of 10 feet, 12 inches wide and 1 inch thick is 0.833 cubic feet. For a round log the trade mostly uses the quarter girth or Hoppus rule: the girth in the middle divided by 4, times itself, times the length, divided by 144. That counts 78.5% of the true volume, because some wood is lost in the sawing. The tool shows both, so you see what you pay for. One cubic metre is 35.31 cubic feet. It does not judge the wood: bark, cracks, bends and holes are taken off by hand, so agree on that before you pay.',
    faq: [
      { q: 'How do I work out the CFT of wood?', a: 'Multiply the length in feet by the width in inches and the thickness in inches, and divide by 144. Example: 7 feet × 4 inches × 2.5 inches ÷ 144 = 0.486 cubic feet.' },
      { q: 'How is the CFT of a round log measured?', a: 'Measure around the log at the middle in inches, divide by 4, multiply the result by itself, then by the length in feet, and divide by 144. A log of 10 feet with 48 inches around is 10 cubic feet by this rule and 12.73 cubic feet in truth.' },
      { q: 'How much wood goes into a door frame?', a: 'A frame of 7 feet by 3 feet 6 inches in 4 × 2.5 inch wood takes about 1.2 cubic feet without a bottom piece. The door frame box works it out for your size.' },
      { q: 'How many CFT are in 1 cubic metre?', a: '35.31 cubic feet. To turn cubic feet into cubic metres, divide by 35.31.' },
      { q: 'Is the size before or after planing?', a: 'Sellers mostly count the sawn size, before planing. Planing takes off about 3 mm on each side, so a 4 inch piece becomes thinner. Ask which size is on the bill.' },
    ],
  },
  {
    slug: 'house-construction-cost',
    name: 'House Construction Cost Calculator',
    title: 'House Construction Cost Calculator (India)',
    description: 'Rough cost of building a house from its area, floors and your rate per sq ft, with cement, steel and bricks, labour and money for each stage.',
    icon: 'house',
    also: ['india'],
    isNew: true,
    keywords: [
      'ghar banane ka kharcha', 'makan banane ka kharcha', 'house construction cost per sq ft', 'construction cost calculator india', '1000 sq ft house cost', '100 gaj ghar ka kharcha', 'building estimate', 'house estimate calculator', 'cement bags for house', 'steel for 1000 sq ft', 'labour rate per sq ft', 'home construction budget', 'makan ka estimate',
      'घर बनाने का खर्च', 'मकान बनाने का खर्चा', '100 गज में घर का खर्च', 'मकान का एस्टीमेट',
    ],
    steps: [
      'Enter the area of one floor, the length and width, or the plot, and the number of floors.',
      'Choose the quality and change the rate for 1 square foot to what contractors in your town ask.',
      'Open "Change the rules" for material, labour, stages and your own costs.',
      'See what is needed at each stage and send, print or save the estimate.',
    ],
    about:
      'The cost is the built area of all floors times your rate for one square foot, plus own costs and a reserve. It is then split with rules of thumb: about 0.4 bag of cement, 4 kg of steel, 1.8 cubic feet of sand, 1.35 cubic feet of stone chips and 8 bricks for each square foot. Labour and the finishing take the rest. Every number is a start value that you can change, because rates differ a lot between a village, a small town and a big city. The estimate can be 15 to 20% off or more. Soft soil, a basement, long spans or costly tiles change it. Land, approval fees, taxes on a contract and price rises are not included, so get a detailed estimate from an engineer before you sign.',
    faq: [
      { q: 'How much does a 1000 square foot house cost to build?', a: 'At 1,600 to 2,600 rupees for one square foot it is 16 to 26 lakh, without land. These rates are rough and differ from town to town. Ask two or three local contractors and enter their rate.' },
      { q: 'How much cement and steel does a 1000 square foot house need?', a: 'By the rule of thumb about 400 bags of cement and 3 to 4.5 tonnes of steel for a house with pillars and a concrete roof. The drawing of the structural engineer decides the real amount.' },
      { q: 'How much money is needed at each stage?', a: 'As a start this tool takes 15% for foundation and plinth, 15% for pillars and walls, 20% for the roof slab and the other half for plaster, floors, doors, wiring and paint. Your bank or contractor may use other steps, and you can change each share.' },
      { q: 'Is a contract with material or only labour cheaper?', a: 'Buying the material yourself can save the margin of the contractor, but it takes your time and the waste is yours. With material, write down the brands and sizes in the contract. The tool shows material and labour apart so you can compare offers.' },
      { q: 'What is built area?', a: 'It is the area of each floor with the walls, added up for all floors. Some contractors also count stairs, balcony and porch, fully or by half, so ask before you compare rates.' },
    ],
  },
  {
    slug: 'fertilizer-calculator',
    name: 'Fertilizer Calculator (Khaad)',
    title: 'Fertilizer Calculator: Urea, DAP, MOP, NPK Bags',
    description: 'For farmers: bags of urea, DAP, SSP, MOP or NPK for your crop and land in acre or bigha, with split doses, cost and a check of the dose.',
    icon: 'sprout',
    also: ['india'],
    isNew: true,
    keywords: [
      'khaad calculator', 'khad ki matra', 'urea dap calculator', 'npk calculator', 'fertilizer dose per acre', 'gehu me khad ki matra', 'dhan me kitna urea', 'ek bigha me kitna dap', '1 acre me kitna urea', 'mop potash dose', 'ssp vs dap', 'fertilizer bags per acre', 'npk 120 60 40', 'kisan calculator', 'wheat fertilizer dose', 'urvarak',
      'खाद की मात्रा', 'यूरिया डीएपी कैलकुलेटर', 'गेहूं में खाद की मात्रा', 'एक बीघा में कितना यूरिया',
    ],
    steps: [
      'Enter your land in acre, bigha, katha or hectare. For bigha choose your state.',
      'Choose the crop. A common dose is filled in; change it to your soil test or district dose.',
      'Choose whether the phosphate comes from DAP, SSP or an NPK bag.',
      'See the bags, what to give at which time and the cost, and save the list.',
    ],
    about:
      'The dose is written as N, P and K: nitrogen, phosphate (P₂O₅) and potash (K₂O) in kg. Urea has 46% N in a 45 kg bag, DAP has 18% N and 46% P, SSP has 16% P and 11% sulphur, and MOP has 60% K, all three in 50 kg bags. The tool fills the phosphate first, takes the nitrogen that DAP or NPK brings off the urea, and then adds potash. The filled-in doses are common general doses. In 2026 the soil science institute of ICAR published new doses by district for rice, wheat, maize and sugarcane, and most are lower than the old state ones. Nano urea, manure, zinc and other small foods are not counted. A soil test and the local agriculture office give the right dose for your field.',
    faq: [
      { q: 'How much urea and DAP does 1 acre of wheat need?', a: 'For the common dose of 120-60-40 kg for one hectare, about 53 kg of DAP, 85 kg of urea and 27 kg of MOP for one acre. That is a little over 1 bag of DAP and nearly 2 bags of urea. Your soil test may ask for less.' },
      { q: 'Why is less urea needed when I use DAP?', a: 'Because DAP also has 18% nitrogen. A 50 kg bag of DAP brings 9 kg of N, as much as about 20 kg of urea. The tool takes that off.' },
      { q: 'What is better, DAP or SSP?', a: 'Both feed phosphate. DAP holds about three times as much, so fewer bags are needed, and it brings nitrogen. SSP needs more bags but adds sulphur and calcium, which is good for mustard, groundnut, pulses and onion. Compare the cost of both on this page.' },
      { q: 'How many kg of N are in one bag of urea?', a: '20.7 kg. A bag of urea is 45 kg and 46% of it is nitrogen.' },
      { q: 'Can I use nano urea or manure in this calculation?', a: 'No, they are not in the sum. Nano urea is sprayed on the leaves and is not counted in kg of nitrogen like the bag. For manure, ask your Krishi Vigyan Kendra how much of the dose you may leave out.' },
    ],
  },
  {
    slug: 'seed-rate-calculator',
    name: 'Seed Rate Calculator (Beej)',
    title: 'Seed Rate Calculator: Seed per Acre or Bigha',
    description: 'For farmers: how much seed your land needs by crop, or by row distance, seed weight and germination, with plants, nursery area and cost.',
    icon: 'wheat',
    also: ['india'],
    isNew: true,
    keywords: [
      'beej ki matra', 'seed rate per acre', 'gehu ka beej kitna', '1 acre me kitna beej', '1 bigha me gehu ka beej', 'dhan ka beej per acre', 'plant population calculator', 'row spacing calculator', 'thousand grain weight', 'test weight', 'germination percentage', 'nursery area for paddy', 'maize seed rate', 'sarson beej', 'plants per acre', 'seed calculator',
      'बीज की मात्रा', 'एक एकड़ में कितना बीज', 'गेहूं का बीज प्रति बीघा', 'धान की नर्सरी',
    ],
    steps: [
      'Enter your land in acre, bigha, katha or hectare and choose the crop.',
      'Work with the usual seed rate, or with the distance of the plants and the weight of the seed.',
      'Put in the germination from the label of the bag or from your own test.',
      'See the seed, the plants, the nursery for paddy or onion and the cost, and save the list.',
    ],
    about:
      'There are two ways to find the seed. The usual rate is a number in kg for one hectare, for example 100 kg for wheat or 4 kg for bajra. The exact way starts from the plants: plants in one square metre times the weight of 1000 seeds, divided by germination and survival. With 225 plants, seed of 40 g, 85% germination and 90% survival it gives 118 kg of wheat for one hectare. The tool shows both side by side. The number of plants is the land divided by row distance times plant distance. The nursery for transplanted paddy is about a tenth of the field, in the SRI way about a hundredth. All start values are common ones; the variety, late sowing, dry land and the size of the seed change them.',
    faq: [
      { q: 'How much wheat seed is needed for 1 acre?', a: 'About 40 kg for sowing in time, which is 100 kg for one hectare. For late sowing or large seed farmers take 45 to 50 kg.' },
      { q: 'How much paddy seed and nursery do I need for 1 acre?', a: 'About 16 kg of normal seed and a nursery of about 400 square metres for transplanting. Hybrid seed needs about 6 kg, and the SRI way about 3 kg with a nursery of 40 square metres.' },
      { q: 'How do I test germination at home?', a: 'Put 100 seeds in a wet cloth or paper, keep it moist and warm, and count the sprouts after about 7 days. If 80 sprout, the germination is 80%.' },
      { q: 'What is the weight of 1000 seeds and how do I find it?', a: 'It shows how big the seed is. Count 100 good seeds, weigh them on a small scale and multiply by 10. Wheat is about 40 g, paddy about 25 g and maize about 250 g.' },
      { q: 'How many plants stand on 1 acre?', a: 'Divide 4,047 square metres by the row distance times the plant distance in metres. Maize at 60 × 25 cm gives about 27,000 plants on one acre.' },
    ],
  },
]);
