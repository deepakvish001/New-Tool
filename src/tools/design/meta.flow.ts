import { defineTools } from '../define';

export default defineTools('design', [
  {
    slug: 'flowchart-maker',
    name: 'Flowchart Maker',
    title: 'Flowchart Maker: Draw or Write, Free, Hindi Too',
    description: 'Make a flowchart, org chart or mind map on your phone or computer. Draw it with a finger or write a simple list, then save as PNG, PDF or SVG.',
    icon: 'workflow',
    also: ['developer', 'education', 'business'],
    isNew: true,
    keywords: [
      'flowchart', 'flow chart', 'flowchart maker', 'flowchart online', 'flowchart banana', 'flowchart kaise banaye', 'flow chart in hindi', 'algorithm flowchart', 'process chart', 'process map', 'block diagram', 'decision tree', 'org chart', 'organisation chart', 'company structure', 'mind map', 'mind map maker', 'diagram maker', 'draw diagram', 'draw.io', 'visio', 'lucidchart', 'mermaid', 'mermaid live editor', 'mermaid to png', 'sequence diagram', 'computer project flowchart', 'chart banane wala',
      'फ्लोचार्ट', 'फ़्लोचार्ट', 'फ्लो चार्ट बनाना', 'माइंड मैप', 'संगठन चार्ट', 'एल्गोरिदम', 'आरेख',
    ],
    steps: [
      'Start with an empty page or an example, or open the tab "Write" and type one step on each line.',
      'Tap a shape to add it below the last one. Tap a dot for the next step, or pull it to another shape to join them.',
      'Tap a shape or line to change its words, colour, arrow or bend. "Tidy up" puts everything in order.',
      'Save the chart as PNG, PDF or SVG, share it, or keep the JSON file to edit it later.',
    ],
    about:
      'You can draw or write. On the drawing board you add start, step, decision, input, document and note, pull lines between them, bend and name the lines, choose several shapes and undo up to 100 steps. In the list each line is one step, a line with a question mark becomes a decision, and the answers below it are moved in with spaces. The page also draws Mermaid code, from flowcharts to sequence and Gantt charts, and can put a Mermaid flowchart on the drawing board. A chart can have up to 300 shapes, and up to 40 charts are saved in this browser. Hindi works in every file; in the PDF, Hindi words of a drawing are a sharp picture and a Mermaid chart is one picture. Two people can not work on one chart at the same time, and files from draw.io or Visio can not be opened.',
    faq: [
      { q: 'How do I make a flowchart on my phone?', a: 'Tap "Empty page", then tap "Start or end", "Step" and "Decision" one after the other. Each new shape is joined to the last one. Tap a shape to change its words and save the chart as a PNG picture. Nothing has to be installed.' },
      { q: 'What do the shapes of a flowchart mean?', a: 'An oval is the start or the end, a rectangle is a step, a diamond is a question with answers such as yes and no, and a slanted box is input or output. A box with a wavy lower edge is a document. Arrows show the order.' },
      { q: 'Can I write a flowchart in Hindi?', a: 'Yes. You can type Hindi in every shape and on every line, and the letters come out right in PNG, SVG and PDF. In the PDF they are placed as a sharp picture, so they print well but can not be searched.' },
      { q: 'How do I turn Mermaid code into a picture?', a: 'Open the tab "Write", choose "Mermaid code" and paste the text. The chart appears at once and can be saved as PNG, SVG or PDF. Links and scripts in the text are switched off, and pictures from the internet are not loaded.' },
      { q: 'Are my charts uploaded?', a: 'No. They are made and saved in your browser on this device only. If you clear the browser data they are gone, so save the JSON file of charts you still need.' },
    ],
  },
]);
