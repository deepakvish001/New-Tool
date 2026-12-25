import type { SeoFile } from '../types';

export default {
  'percentage-to-cgpa': {
    title: 'Percentage to CGPA Converter (CBSE, VTU)',
    steps: [
      'Type your marks in "Percentage", with decimals if you have them.',
      'Pick the "Conversion rule" that your marksheet or regulations name.',
      'For any other rule choose "My own multiplier" and fill in "Percentage = CGPA ×" and "plus".',
      'Read "CGPA out of 10" and compare it with "Same marks, other rules" below.',
    ],
    faq: [
      { q: 'Why does CBSE divide by 9.5?', a: 'CBSE said that the percentage is about 9.5 times the CGPA, so going back from a percentage means dividing by 9.5.' },
      { q: 'How do I turn a CGPA back into a percentage?', a: 'Reverse the same rule. With the CBSE style rule a CGPA of 8.2 is 8.2 × 9.5 = 77.9%. With the older VTU rule it is (8.2 − 0.75) × 10 = 74.5%.' },
    ],
    more: [
      {
        h: 'Percentage to CGPA table for four rules',
        p: [
          'Read along the row of your marks and use only the column your board or university prints. Above 85.5% the CBSE style result passes 9, and from 95% it reaches the maximum of 10.',
        ],
        table: {
          head: ['Percentage', '% ÷ 9.5 (CBSE style)', '% ÷ 10', '% ÷ 10 + 0.75 (older VTU)', '(% − 11) ÷ 7.1 (Mumbai engineering)'],
          rows: [
            ['35%', '3.68', '3.50', '4.25', '3.38'],
            ['60%', '6.32', '6.00', '6.75', '6.90'],
            ['75%', '7.89', '7.50', '8.25', '9.01'],
            ['80%', '8.42', '8.00', '8.75', '9.72'],
            ['90%', '9.47', '9.00', '9.75', '10.00'],
          ],
        },
      },
    ],
  },
  'rank-percentile-calculator': {
    title: 'Rank to Percentile Calculator (JEE Main, CAT)',
    steps: [
      'Choose "Percentile" or "Rank" under "I want to find".',
      'Enter "Total candidates" as the number who sat the paper, not the number who registered.',
      'Type "Your rank" or "Your percentile". Decimals matter near the top.',
      'Read the result. In "Rank" mode a table lists the ranks for other percentiles too.',
    ],
    faq: [
      { q: 'Is percentile the same as percentage?', a: 'No. Percentage is your marks out of the total. Percentile is the share of candidates who scored the same as you or less.' },
      { q: 'Why is my real JEE Main rank different from the estimate?', a: 'JEE Main is held in several shifts and each shift has its own percentiles. The shifts are then merged and ties are broken by subject scores, so the official rank can differ by some hundreds or more.' },
    ],
    more: [
      {
        h: 'Percentile to rank table',
        p: [
          'One percentile point is one candidate in every hundred, so the same percentile hides very different ranks. These are the ranks for a paper with 15 lakh candidates and for one with 3 lakh.',
        ],
        table: {
          head: ['Percentile', 'Rank out of 15,00,000', 'Rank out of 3,00,000'],
          rows: [
            ['99.9', '1,501', '301'],
            ['99.5', '7,501', '1,501'],
            ['99', '15,001', '3,001'],
            ['98', '30,001', '6,001'],
            ['95', '75,001', '15,001'],
            ['90', '1,50,001', '30,001'],
            ['80', '3,00,001', '60,001'],
          ],
        },
      },
      {
        h: 'Rank and percentile formula',
        p: [
          'NTA style percentile = (candidates − rank + 1) ÷ candidates × 100. Rank 10,000 among 15,00,000 gives 14,90,001 ÷ 15,00,000 × 100 = 99.3334. To go back, multiply the missing percentile (100 − 99.3334) by the number of candidates, divide by 100 and add 1. Both directions assume that no two candidates share a rank.',
        ],
      },
    ],
  },
  'sgpa-calculator': {
    steps: [
      'Set "Grading scale" to the 10-point letters, the US 4.0 letters or "Type grade points directly".',
      'Fill in "Course", "Credits" and "Grade" on each row, and use "Add course" for more rows.',
      'Type "CGPA before this semester" and "Credits before this semester" if you want the updated CGPA.',
      'Check the "Working" table, which lists credits times points for every course.',
    ],
    faq: [
      { q: 'Is CGPA the average of my SGPAs?', a: 'Only when every semester has the same credits. Otherwise each SGPA counts in proportion to the credits of its semester, which is what this tool does.' },
      { q: 'Do failed subjects count in SGPA?', a: 'In this tool they do. An F or an absence adds its credits with 0 points, so the SGPA falls until you clear the paper. Some universities replace the grade after a pass, so read your ordinance.' },
      { q: 'How do I convert SGPA to percentage?', a: 'Use the rule in your university regulations. Common ones are SGPA × 10, SGPA × 9.5 and (SGPA − 0.75) × 10, so 8.44 can mean 84.4%, 80.2% or 76.9%.' },
    ],
    more: [
      {
        h: 'How SGPA is worked out',
        p: [
          'Multiply the credits of each course by its grade point, add the products and divide by the total credits. Example: 152 credit points ÷ 18 credits = SGPA 8.44. If you had a CGPA of 7.8 after 60 credits, the new CGPA is (7.8 × 60 + 152) ÷ 78 = 7.95.',
        ],
        table: {
          head: ['Course', 'Credits', 'Grade', 'Point', 'Credits × point'],
          rows: [
            ['Mathematics', '4', 'A+', '9', '36'],
            ['Physics', '4', 'A', '8', '32'],
            ['Programming', '4', 'O', '10', '40'],
            ['Electronics', '4', 'B+', '7', '28'],
            ['Lab', '2', 'A', '8', '16'],
          ],
        },
      },
      {
        h: '10-point grade scale',
        p: [
          'The UGC choice based credit system uses O = 10, A+ = 9, A = 8, B+ = 7, B = 6, C = 5, P = 4 and F or absent = 0. A 4-credit subject moved from B to A adds 8 credit points, while the same change in a 1-credit lab adds only 2.',
        ],
      },
    ],
  },
  'assignment-tracker': {
    steps: [
      'Type the task in "Assignment" and add the "Subject".',
      'Choose a "Due date" and a "Priority", then press "Add" or the Enter key.',
      'Tick a task when it is finished. Switch between "To do", "Done" and "All" to see each group.',
      'Press "CSV" to save the list, and "Remove done" to clear finished work.',
    ],
    faq: [
      { q: 'Can I see my list on my phone too?', a: 'Not automatically, because nothing is sent to a server. You can export the list as CSV and open it in a spreadsheet there.' },
      { q: 'Will my homework list still be there tomorrow?', a: 'Yes, in the same browser on the same device. A private window forgets it when you close it, and clearing site data deletes it, so save a CSV before you do that.' },
    ],
    more: [
      {
        h: 'How the homework list is ordered',
        p: [
          'The earliest due date comes first. When two tasks fall on the same day, High goes above Medium and Low. Tasks without a date sit below everything that has one, so even a rough date is better than none.',
        ],
        table: {
          head: ['Label you see', 'Meaning'],
          rows: [
            ['2 days late', 'The due date has passed and the text is red'],
            ['Due today or Due tomorrow', 'The text turns to the warning colour'],
            ['Due in 6 days', 'Normal text, counted in "Due in 7 days"'],
            ['No date', 'Never becomes late, always last in the list'],
          ],
        },
      },
      {
        h: 'Splitting a big project',
        p: [
          'A project with one deadline tends to wait until the last night. Enter it as parts instead: "Collect sources" 10 days before, "First draft" 5 days before and "Final copy and print" 1 day before. Each part then warns you on its own date.',
        ],
      },
    ],
  },
  'essay-outline-maker': {
    steps: [
      'Pick the "Essay type": argument, explanation, compare and contrast, or personal story.',
      'Enter the "Title or question" and write your claim in "Thesis".',
      'List the "Main points", one per line, and set the "Word limit".',
      'Edit the outline in the box last, then press "Copy" or "Download". Changing the form writes it again.',
    ],
    faq: [
      { q: 'How are the words divided?', a: 'The introduction and conclusion get about 12% each. The rest is shared equally between your main points and, in an argument essay, the counter-argument.' },
      { q: 'How many main points should an essay have?', a: 'Three is usual for 500 to 1,000 words, because each one then gets 100 to 250 words. With a 300-word limit two points are easier to explain properly.' },
    ],
    more: [
      {
        h: 'How many words for each part of an essay',
        p: [
          'The table shows the split for an essay with three main points. An argument essay adds a counter-argument, so its sections are a little shorter.',
        ],
        table: {
          head: ['Word limit', 'Introduction', 'Each point, 3 sections', 'Each point, 3 plus counter-argument', 'Conclusion'],
          rows: [
            ['300', '40', '80', '60', '40'],
            ['500', '60', '130', '100', '60'],
            ['800', '100', '200', '150', '100'],
            ['1,000', '120', '250', '190', '120'],
            ['1,500', '180', '380', '290', '180'],
            ['2,000', '240', '510', '380', '240'],
          ],
        },
      },
      {
        h: 'A thesis that gives you the outline',
        p: [
          '"This essay is about uniforms" is a topic. "Uniforms should be optional because choice supports self-expression, lowers costs and does not harm learning" is a claim with three reasons, and each reason then becomes one line under "Main points". If you cannot find a second reason, change the claim before you write.',
        ],
      },
    ],
  },
  'exam-countdown': {
    steps: [
      'Replace the three sample rows under "Your exams" with your own papers.',
      'Set the "Date" and the "Time" your paper starts, not the reporting time.',
      'Use "Add exam" for the rest of the date sheet. The list sorts itself.',
      'Watch the first card, "Next", for the live days, hours, minutes and seconds.',
    ],
    faq: [
      { q: 'Do I have to enter my exams again next time?', a: 'No. They stay in this browser on this device until you remove them or clear your browser data.' },
      { q: 'What happens if I leave the time empty?', a: 'The countdown then runs to midnight at the start of the exam day. Type 09:00 or the time on your admit card to count to the actual start.' },
      { q: 'Can I use it for something other than exams?', a: 'Yes. Any name with a date works, for example a form deadline, a practical, a viva or a result day.' },
    ],
    more: [
      {
        h: 'How many study hours are left before the exam',
        p: [
          'A number of days says little until you multiply it by the hours you really study. Take away days for travel, festivals and other papers before you use a row.',
        ],
        table: {
          head: ['Days left', 'Weeks', 'At 3 hours a day', 'At 5 hours a day', 'At 8 hours a day'],
          rows: [
            ['100', '14 weeks 2 days', '300 h', '500 h', '800 h'],
            ['60', '8 weeks 4 days', '180 h', '300 h', '480 h'],
            ['30', '4 weeks 2 days', '90 h', '150 h', '240 h'],
            ['15', '2 weeks 1 day', '45 h', '75 h', '120 h'],
            ['7', '1 week', '21 h', '35 h', '56 h'],
          ],
        },
      },
    ],
  },
  'study-planner': {
    steps: [
      'List your syllabus under "Topics, one per line" with hours after a bar, for example "Optics | 3".',
      'Set "Start date", "Exam date" and "Hours you can study per day".',
      'Choose "Days kept for revision" and tick your "Days off".',
      'Tick each day in the plan as you finish it, or press "Calendar" to download an .ics file.',
    ],
    faq: [
      { q: 'What if I do not have enough time?', a: 'The planner tells you how many hours are missing and how long you would need to study each day to finish everything.' },
      { q: 'How many hours should I give each topic?', a: 'Count the hours for reading, notes and solved questions together. A line without a number gets 2 hours. After the first three topics compare your guess with the real time and correct the rest.' },
    ],
    more: [
      {
        h: 'Example of a study plan before an exam',
        p: [
          'Eight topics need 34 hours and the exam is 20 days away. Three days are kept for revision, which leaves 17 study days. The planner sets 34 ÷ 17 = 2 hours a day. With 3 hours available daily you have 51 hours, so 17 are spare. If only 1.5 hours were possible, 8.5 hours would be missing and you would get a warning.',
          'Topics are filled in the order you type them. A 5-hour topic at 2 hours a day covers two full days and half of a third, and the next topic starts in the other half. Put the chapters with the most marks at the top, so a lost day hurts less. The revision days share out all topics between them.',
        ],
      },
    ],
  },
  'timetable-maker': {
    title: 'Timetable Maker for School and Study',
    steps: [
      'Type a "Title" and choose the "Days": Monday to Friday, Monday to Saturday or the whole week.',
      'Fill the grid with times on the left and a subject in each cell.',
      'Use "Add period" for another row, up to 16, and the cross to remove one.',
      'Leave "Colour by subject" on for coloured cells, then press "Print", "PDF" or "PNG".',
    ],
    faq: [
      { q: 'How do I make one cell for a break?', a: 'Type the same word, such as Break, in every day of that row. It is printed as one wide cell.' },
      { q: 'Does the same subject always get the same colour?', a: 'Yes, as long as you spell it the same way. Capital letters do not matter, but "Maths" and "Mathematics" count as two subjects.' },
    ],
    more: [
      {
        h: 'School timetable format with 45 minute periods',
        p: [
          'This is the set of times the page opens with: six periods and one break, from 8:00 to 12:50. Change any cell to fit your school.',
        ],
        table: {
          head: ['Row', 'Time', 'Length'],
          rows: [
            ['Period 1', '08:00 to 08:45', '45 min'],
            ['Period 2', '08:45 to 09:30', '45 min'],
            ['Period 3', '09:30 to 10:15', '45 min'],
            ['Break', '10:15 to 10:35', '20 min'],
            ['Period 4', '10:35 to 11:20', '45 min'],
            ['Period 5', '11:20 to 12:05', '45 min'],
            ['Period 6', '12:05 to 12:50', '45 min'],
          ],
        },
      },
      {
        h: 'Making one for self study',
        p: [
          'Use blocks you can keep, such as 17:00 to 18:30 and 20:00 to 21:00, and write the subject, not "study". Put a hard subject in the slot when you are most awake, and leave one evening empty to catch up.',
        ],
      },
    ],
  },
  'mental-math-practice': {
    steps: [
      'Choose "Easy", "Medium" or "Hard" under "Level".',
      'Tick the operations to practise: Add, Subtract, Multiply, Divide or Percentages.',
      'Set the "Length" to 10, 20 or 50 questions, or to 1 or 2 minutes, and press "Start".',
      'Type each answer and press Enter. "Finish" ends a round early and shows your right answers per minute.',
    ],
    faq: [
      { q: 'Do the division questions have remainders?', a: 'No. Every answer in division and percentage questions is a whole number.' },
      { q: 'How do I get faster at mental maths?', a: 'Practise one operation at a time for one or two minutes a day and look at the list of missed questions. Move up a level when more than nine in ten answers are right.' },
    ],
    more: [
      {
        h: 'What each level asks',
        p: [
          'Subtraction never goes below zero, and percentage questions use bases that give whole answers.',
        ],
        table: {
          head: ['Operation', 'Easy', 'Medium', 'Hard'],
          rows: [
            ['Add and subtract', '1 to 20', '10 to 99', '100 to 999'],
            ['Multiply', '2–9 × 2–9', '3–12 × 11–30', '12–40 × 12–60'],
            ['Percentages', '10% and 50%', '5, 10, 15, 20, 25 and 50%', '5, 12, 15, 35, 45 and 65%'],
          ],
        },
      },
      {
        h: 'Shortcuts worth training',
        p: [
          'Add from the left: 47 + 38 is 47 + 30 = 77, then + 8 = 85. Multiply by 5 as half of ten times: 5 × 46 = 230. Swap percentages: 16% of 50 equals 50% of 16, which is 8. Split a factor: 14 × 23 = 10 × 23 + 4 × 23 = 322.',
        ],
      },
    ],
  },
  'multiplication-practice': {
    title: 'Multiplication Tables Practice, 1 to 20',
    steps: [
      'Tap the numbers under "Tables" that you want. Dark buttons are switched on.',
      'Choose "Multiply up to" 10, 12, 15 or 20.',
      'Pick "Multiply", "Divide", "Missing number" or "Mixed", and a "Length".',
      'Press "Start" and answer. The chart "Tables to learn" shows the full tables you selected.',
    ],
    faq: [
      { q: 'How should a child start?', a: 'Choose one or two tables with 10 questions, use the chart below to look things up, then add another table when most answers are right.' },
      { q: 'In what order should tables be learnt?', a: 'Many teachers start with 2, 5 and 10 because of their simple endings, go on to 3, 4 and 9, and leave 6, 7 and 8 for last. The tables of 11 to 20 come after that.' },
    ],
    more: [
      {
        h: 'Tricks for the harder tables',
        p: [
          'A × B and B × A have the same answer, so a child who knows the tables up to 5 already has more than half of the 10 × 10 grid.',
        ],
        table: {
          head: ['Table', 'Trick', 'Example'],
          rows: [
            ['4', 'Double twice', '4 × 7: 14, then 28'],
            ['5', 'Half of ten times', '5 × 8: half of 80 = 40'],
            ['6', 'Five times plus one more', '6 × 7: 35 + 7 = 42'],
            ['8', 'Double three times', '8 × 6: 12, 24, 48'],
            ['9', 'Ten times minus one', '9 × 6: 60 − 6 = 54'],
            ['11 to 19', 'Ten times plus the rest', '13 × 7: 70 + 21 = 91'],
            ['19', 'Twenty times minus one', '19 × 6: 120 − 6 = 114'],
          ],
        },
      },
    ],
  },
  'reading-speed-test': {
    title: 'Reading Speed Test in Words per Minute',
    steps: [
      'Pick a passage under "Choose a text", or "My own text" with at least 50 words pasted in.',
      'Press "Start reading". The text appears and the clock runs.',
      'Read once at your usual pace and press "I finished".',
      'Answer the three questions and press "Check answers" to get your effective speed.',
    ],
    faq: [
      { q: 'What is a normal reading speed?', a: 'Adults usually read non-fiction silently at about 200 to 300 words per minute. Hard textbooks are read more slowly, and that is fine.' },
      { q: 'Can I test my speed in Hindi?', a: 'Yes. Choose "My own text" and paste a Hindi passage. You get words per minute, but no questions, because those exist only for the two built-in English texts.' },
    ],
    more: [
      {
        h: 'Words per minute and how long reading takes',
        p: [
          'Divide the words you read by the minutes you needed: 217 words in 60 seconds is 217 words per minute. The book row counts 275 words on a page.',
        ],
        table: {
          head: ['Speed', '500-word article', '1,000-word chapter section', '300-page book'],
          rows: [
            ['150 wpm', '3 min 20 s', '6.7 min', '9.2 h'],
            ['200 wpm', '2 min 30 s', '5 min', '6.9 h'],
            ['250 wpm', '2 min', '4 min', '5.5 h'],
            ['300 wpm', '1 min 40 s', '3.3 min', '4.6 h'],
            ['400 wpm', '1 min 15 s', '2.5 min', '3.4 h'],
          ],
        },
      },
      {
        h: 'What effective speed means',
        p: [
          'The tool multiplies your speed by the share of right answers. At 300 words per minute with two of three answers right, the effective speed is 200. If it stays far below your raw speed, slow down a little and read the same kind of text again.',
        ],
      },
    ],
  },
  'spelling-practice': {
    steps: [
      'Put your list into "Words, one per line". A clue goes after a bar, for example "sea | the ocean".',
      'Choose the "Voice" and set the "Speed". Slower helps with long words.',
      'Press "Start practice", listen, type the word and press "Check".',
      'Use "Hear it", "Slower" or "First letter" when stuck, and "Only my mistakes" at the end.',
    ],
    faq: [
      { q: 'Why do I hear no voice?', a: 'Speech uses the voices installed on your device. If there is none for your language, each word is shown for about two seconds instead.' },
      { q: 'Does it accept both British and American spelling?', a: 'It compares your answer with the exact word in your list. If the list says "colour", then "color" is marked wrong. Capital letters are ignored.' },
    ],
    more: [
      {
        h: 'Commonly misspelt words to paste in',
        p: [
          'These words go wrong in exams and job applications again and again. Copy the first column into the word list.',
        ],
        table: {
          head: ['Correct', 'Common mistake', 'Remember'],
          rows: [
            ['accommodate', 'accomodate', 'Two c, two m'],
            ['separate', 'seperate', 'There is a rat in it'],
            ['definitely', 'definately', 'Contains "finite"'],
            ['receive', 'recieve', 'e before i after c'],
            ['occurred', 'occured', 'Two c, two r'],
            ['government', 'goverment', 'Govern + ment'],
            ['environment', 'enviroment', 'Contains "iron"'],
            ['maintenance', 'maintainance', '"ten" in the middle'],
            ['beginning', 'begining', 'Two n before -ing'],
            ['necessary', 'neccessary', 'One c, two s'],
          ],
        },
      },
    ],
  },
  'crossword-maker': {
    steps: [
      'Enter a "Title" and type your list into "Words and clues".',
      'Tick "Show a word list as help" for younger solvers.',
      'Press "New layout" until the grid looks right and "Words placed" shows all your words.',
      'Keep "Add an answer page" on and press "Print" or "PDF".',
    ],
    faq: [
      { q: 'Why was one of my words left out?', a: 'Each word must cross another word at a shared letter. Press "New layout" to try again, or add words with common letters such as A, E and R.' },
      { q: 'Can I make a crossword for a school chapter?', a: 'Yes. Take ten to fifteen key terms from the chapter and use their definitions as clues. The puzzle and the solution come out as separate pages, so pupils get only the first.' },
    ],
    more: [
      {
        h: 'How to write the word and clue list',
        p: [
          'Each line is the answer, a bar and the clue. The number of letters is added to the clue on the sheet, so do not type it.',
          'Gravity | Force that pulls things down becomes "1. Force that pulls things down (7)". Spaces and hyphens are taken out: "Ice cream" goes into the grid as ICECREAM.',
        ],
      },
      {
        h: 'Limits and words that fit well',
        p: [
          'You can use 2 to 40 answers of 2 to 20 letters. Ten to fifteen words of 4 to 9 letters usually give a compact grid. Words such as LENS, ROOT and PLANET cross easily because they hold common vowels, while GYM or JAZZ often stay outside. Hindi words with matras cannot be placed, since a cell holds a single letter.',
        ],
      },
    ],
  },
  'maze-generator': {
    steps: [
      'Set "Columns" and "Rows" with the sliders.',
      'Choose the "Path style": long winding paths, many short dead ends or mixed.',
      'Adjust "Wall thickness" and type a "Title".',
      'Press "New maze" for another one, then "Print". The solution is on page 2 if "Add the solution" is ticked.',
    ],
    faq: [
      { q: 'Which size is good for young children?', a: 'Try about 8 columns and 10 rows with thick walls for ages 4 to 6, and 15 by 20 for ages 7 to 9.' },
      { q: 'What does the maze number mean?', a: 'The small number at the bottom of the sheet names that maze. The puzzle page and its solution page carry the same number, so you can match them after printing several.' },
    ],
    more: [
      {
        h: 'Maze sizes on A4 paper',
        p: [
          'The maze is scaled to fill the page, so more columns mean narrower paths. For a crayon keep the path wider than about 12 mm.',
        ],
        table: {
          head: ['Columns × rows', 'Squares', 'Path width'],
          rows: [
            ['8 × 10', '80', '23 mm'],
            ['15 × 20', '300', '12 mm'],
            ['22 × 28', '616', '8 mm'],
            ['40 × 50', '2,000', '5 mm'],
            ['60 × 75', '4,500', '3 mm'],
          ],
        },
      },
      {
        h: 'Ways to solve a maze',
        p: [
          'Keep one hand on the wall and never lift it: with no loops, this always leads from start to finish. On paper, shade every dead end back to its last fork, and the line left white is the route. Working backwards from the finish is often quicker in the "Many short dead ends" style.',
        ],
      },
    ],
  },
  'sudoku-generator': {
    title: 'Sudoku Generator: Printable Sudoku with Answers',
    steps: [
      'Choose the "Difficulty": easy, medium, hard or expert.',
      'Set the "Number of puzzles" and how many "Puzzles per page" you want.',
      'Tick "Add answers" if you need the solutions.',
      'Press "New puzzles" for a fresh set, then "Print" or "PDF".',
    ],
    faq: [
      { q: 'What makes a level harder?', a: 'Harder levels start with fewer numbers, from about 40 for easy to about 25 for expert. This is a good guide, but some puzzles feel easier or harder than their level.' },
      { q: 'Which Sudoku level should a beginner start with?', a: 'Easy, with about 40 numbers given. Many of its cells can be filled by checking one row, column and box, without notes.' },
    ],
    more: [
      {
        h: 'Print size of the puzzles on A4',
        p: [
          'One puzzle per page suits older eyes and beginners who write small notes in the cells. Answers are always printed six to a page.',
        ],
        table: {
          head: ['Puzzles per page', 'Grid width', 'One cell'],
          rows: [
            ['1', '15.9 cm', '18 mm'],
            ['2', '11.8 cm', '13 mm'],
            ['4', '8.6 cm', '10 mm'],
            ['6', '7.3 cm', '8 mm'],
          ],
        },
      },
      {
        h: 'How few numbers a Sudoku can have',
        p: [
          'A 9 × 9 puzzle needs at least 17 given numbers to have a single solution. A computer search published in 2012 found none with 16. The expert level here starts from about 25, so 56 of the 81 cells are empty.',
        ],
      },
    ],
  },
  'sudoku-solver': {
    steps: [
      'Press "Clear grid" and type the printed numbers. The arrow keys move between cells.',
      'Or paste the puzzle into "Puzzle as text" and press "Load text".',
      'Press "Show one number" for a hint or "Solve the puzzle" for everything.',
      'Use "Remove answers" to go back to the starting numbers.',
    ],
    faq: [
      { q: 'Can I get a hint without the full answer?', a: 'Yes. "Show one number" fills only the cell with the fewest possible numbers and leaves the rest to you.' },
      { q: 'Why does it say my puzzle has no solution?', a: 'Nearly always one number was copied wrongly. Compare the grid with the original row by row. A repeated number turns red, but a wrong number that repeats nowhere only shows up when you solve.' },
    ],
    more: [
      {
        h: 'How to type a Sudoku as text',
        p: [
          'Write the nine rows one after the other from left to right, with 0 or a dot for an empty cell. The sample puzzle starts 530070000600195000 and so on until 81 characters. Line breaks and drawn grid lines are ignored, so a puzzle copied from a forum often works as it is.',
        ],
      },
      {
        h: 'Three techniques before you press solve',
        p: [
          'Single candidate: only one number is missing from the row, column and box of a cell. Single place: a number fits in only one cell of a box, even if that cell could take others. Pair: two cells of a row that can both hold only 2 and 7 use up those numbers, so remove 2 and 7 from the rest of the row. Most easy puzzles need only the first two.',
        ],
      },
    ],
  },
  'alphabet-tracing': {
    title: 'Alphabet Tracing Sheets A to Z and Hindi',
    steps: [
      'Choose the set under "Letters", for example "Capital A to Z" or "Hindi vowels (स्वर)".',
      'Pick a "Layout": one row or one page for each letter.',
      'Set the "Tracing style" to dotted, light grey or outline.',
      'Tick "Leave the last spaces empty" for free writing, then press "Print".',
    ],
    faq: [
      { q: 'Can I print only a few letters?', a: 'Yes. Choose "My own letters" and type them with spaces between, for example the letters in a child\'s name.' },
      { q: 'What age are tracing sheets for?', a: 'Most children begin between 3 and 5 years. Start with one large letter per page and a thick pencil, and go to the rows when the child stays close to the line.' },
    ],
    more: [
      {
        h: 'How many pages each letter set prints',
        p: [
          'With "One row each", eight letters share a page. With "One page each", every letter gets a large shape on top and four rows below it.',
        ],
        table: {
          head: ['Set', 'Letters', 'Pages, one row each', 'Pages, one page each'],
          rows: [
            ['Aa to Zz', '26', '4', '26'],
            ['Numbers 0 to 10', '11', '2', '11'],
            ['Hindi vowels (स्वर)', '13', '2', '13'],
            ['Hindi consonants (व्यंजन)', '36', '5', '36'],
          ],
        },
      },
      {
        h: 'Which letters to start with',
        p: [
          'Letters made of straight lines are easier than curves, so L, T, I, E, F and H come before S, G and Q. Put them in "My own letters" as L T I E F H. In small letters, c, a, d, g and o begin with the same curve, and children learn them faster as a group. Dotted letters need more control than light grey ones.',
        ],
      },
    ],
  },
  'bingo-card-maker': {
    title: 'Bingo Card Maker and Tambola Tickets',
    steps: [
      'Choose the "Game": bingo 1 to 75, Tambola / Housie 1 to 90 or "My own words".',
      'Enter a "Title" and the "Number of cards", up to 100.',
      'Set "Cards per page" and keep "Add a caller\'s sheet" ticked.',
      'Press "Print" or "PDF". "New cards" makes a different set.',
    ],
    faq: [
      { q: 'How many words do I need for word bingo?', a: 'At least 24 for a 5 × 5 card with a free space, 16 for 4 × 4 and 8 for 3 × 3. Use more words than that so the cards differ from each other.' },
      { q: 'How do I call the numbers without a machine?', a: 'Read the caller\'s sheet from left to right. It holds all 75 or 90 numbers in random order, so tick each one as you call it.' },
    ],
    more: [
      {
        h: 'Tambola ticket rules and prizes',
        p: [
          'A ticket has 3 rows and 9 columns with 15 numbers and 12 blanks. The first column holds 1 to 9, the second 10 to 19, and the last 80 to 90. These prizes are common at Indian parties; agree on them before the first number.',
        ],
        table: {
          head: ['Prize', 'What to mark'],
          rows: [
            ['Early five (Jaldi five)', 'Any 5 numbers first'],
            ['Four corners', 'First and last number of the top and bottom rows'],
            ['Top, middle or bottom line', 'All 5 numbers of that row'],
            ['Full house', 'All 15 numbers'],
          ],
        },
      },
      {
        h: '75-ball bingo columns',
        p: [
          'B holds 1 to 15, I 16 to 30, N 31 to 45, G 46 to 60 and O 61 to 75. The usual win is a line of five across, down or diagonal, and the free centre counts as marked.',
        ],
      },
    ],
  },
  'cornell-notes-template': {
    title: 'Cornell Notes Template: Printable A4 PDF',
    steps: [
      'Type a "Topic" and "Subject", or leave both empty to write them by hand.',
      'Choose the "Paper": lined, squared, dotted or plain, and the "Line spacing".',
      'Move "Cue column width" and "Summary height" to change the boxes.',
      'Set "Pages" up to 20 and press "Print" or "PDF".',
    ],
    faq: [
      { q: 'Which line spacing should I choose?', a: '8 mm suits most adult handwriting. Choose 10 to 12 mm for younger students and 6 to 7 mm for small writing.' },
      { q: 'When is squared paper better than lined?', a: 'For maths, physics and accounts, where columns of figures and graphs need to line up. Lined suits history or law, and dotted works for sketches with labels.' },
    ],
    more: [
      {
        h: 'Lines you get at each spacing',
        p: [
          'These are the ruled lines in the notes area of an A4 page with the standard 50 mm summary box. A smaller summary gives more room for notes.',
        ],
        table: {
          head: ['Line spacing', 'Lines for notes'],
          rows: [
            ['6 mm', '33'],
            ['7 mm', '28'],
            ['8 mm', '24'],
            ['10 mm', '19'],
            ['12 mm', '16'],
          ],
        },
      },
      {
        h: 'The five steps of the Cornell method',
        p: [
          'Walter Pauk of Cornell University described the method in the 1950s. Record the lecture in the wide column. Question: turn each idea into a cue on the left. Recite: cover the notes and answer from the cues alone. Reflect on how it links to what you know. Review all pages for ten minutes once a week.',
        ],
      },
    ],
  },
  'handwriting-worksheet': {
    title: 'Handwriting Worksheet Maker, English and Hindi',
    steps: [
      'Type the text under "Text to trace, one line per row". Lines that are too long wrap by themselves.',
      'Set "Letter size", "Tracing style" and "Letter style".',
      'Choose "Tracing rows per line" and "Empty rows after each line".',
      'Tick "First row in solid letters" for a model to copy, then press "Print".',
    ],
    faq: [
      { q: 'Which letter styles can I use?', a: 'Plain, rounded and joined writing, using fonts already on your device. The look can differ a little between computers, so check the preview before you print.' },
      { q: 'Can I make a worksheet with my child\'s name?', a: 'Yes. Type the name on the first line, set "Tracing rows per line" to 5 and "Empty rows after each line" to 2. That makes 7 rows, so one name fills a little more than half a page at the standard size.' },
    ],
    more: [
      {
        h: 'Letter size for each class',
        p: [
          '"Letter size" is in pixels. This is what it means on A4 paper in the plain style. Beginners need tall letters and fewer rows.',
        ],
        table: {
          head: ['Letter size', 'Height of a capital', 'Rows on page 1'],
          rows: [
            ['80 px', 'about 15 mm', '7'],
            ['60 px', 'about 11 mm', '9'],
            ['44 px', 'about 8 mm', '12'],
            ['36 px', 'about 7 mm', '15'],
            ['30 px', 'about 6 mm', '18'],
          ],
        },
      },
      {
        h: 'What the four guide lines are for',
        p: [
          'In English rows the top line is for capitals and tall letters such as b and h. The dashed line marks the height of a, e and x. All letters stand on the red baseline, and g, p and y drop to the last line. In Hindi rows the red line on top is the shirorekha, from which the letters hang.',
        ],
      },
    ],
  },
  'roman-number-chart': {
    title: 'Roman Numerals Chart 1 to 100, Printable',
    steps: [
      'Enter "From" and "To", for example 1 and 100.',
      'Set "Count by" to 1 for every number, or 10 for tens only.',
      'Choose the "Columns" and whether the "Reading order" goes down or across.',
      'Tick "Worksheet: leave some blanks" for a test sheet, then press "Print" or "PDF".',
    ],
    faq: [
      { q: 'Why does the chart stop at 3999?', a: 'Standard Roman numerals have no single letter above M (1000) and never repeat a letter four times, so 3999 (MMMCMXCIX) is the largest.' },
      { q: 'How do I print Roman numbers 1 to 50 as a test?', a: 'Set "From" to 1 and "To" to 50, tick "Worksheet: leave some blanks" and untick "Show the symbol key". Print the same range once without blanks as the answer sheet.' },
    ],
    more: [
      {
        h: 'Roman numerals people look up most',
        p: [
          'A smaller letter before a larger one is subtracted. Only six such pairs are allowed: IV, IX, XL, XC, CD and CM. That is why 49 is XLIX and not IL, and 99 is XCIX and not IC.',
        ],
        table: {
          head: ['Number', 'Roman', 'Built from'],
          rows: [
            ['4', 'IV', '5 − 1'],
            ['9', 'IX', '10 − 1'],
            ['14', 'XIV', '10 + 4'],
            ['19', 'XIX', '10 + 9'],
            ['40', 'XL', '50 − 10'],
            ['49', 'XLIX', '40 + 9'],
            ['90', 'XC', '100 − 10'],
            ['99', 'XCIX', '90 + 9'],
            ['400', 'CD', '500 − 100'],
            ['900', 'CM', '1000 − 100'],
            ['1947', 'MCMXLVII', '1000 + 900 + 40 + 7'],
            ['2026', 'MMXXVI', '2000 + 20 + 6'],
          ],
        },
      },
    ],
  },
  'word-search-maker': {
    title: 'Word Search Maker: Printable, with Answers',
    steps: [
      'Type a "Title" and put your "Words, one per line".',
      'Set the "Grid size" and choose the "Difficulty".',
      'Press "New puzzle" to hide the same words in other places.',
      'Print it. "Add an answer page" gives a second sheet with every word marked.',
    ],
    faq: [
      { q: 'Can I use words in other languages?', a: 'Yes. Hindi and other scripts work too, and the empty cells are filled with letters taken from your words.' },
      { q: 'What happens to spaces in a phrase?', a: 'They are removed in the grid. "Taj Mahal" is hidden as TAJMAHAL, while the list below the puzzle still shows it with the space.' },
    ],
    more: [
      {
        h: 'Difficulty and word directions',
        p: [
          'More directions make the search much harder than a bigger grid does, because the eye has to check every letter eight ways.',
        ],
        table: {
          head: ['Level', 'Directions', 'Words can run'],
          rows: [
            ['Easy', '2', 'Across and down'],
            ['Medium', '4', 'Also on both diagonals'],
            ['Hard', '8', 'All of these, forwards and backwards'],
          ],
        },
      },
      {
        h: 'Choosing words and grid size',
        p: [
          'The grid can never be smaller than the longest word: ASTRONAUT needs at least 9 cells. For 12 words of 5 to 9 letters, 14 × 14 is comfortable, and 10 × 10 with six short words suits class 1 and 2. You can enter up to 60 words of at most 30 letters. Words that share letters may cross. For an extra hard sheet, switch off "Show the word list" and give only the topic.',
        ],
      },
    ],
  },
  'binary-search-visualizer': {
    steps: [
      'Type your list in "Numbers". An unsorted list is sorted for you.',
      'Enter the value under "Look for", or press "Random example".',
      'Press "Play", or go through it with "Next" and "Back".',
      'Compare the steps with the table "Every step" below the animation.',
    ],
    faq: [
      { q: 'What happens if the number is not in the list?', a: 'low moves past high and the search stops. Try a number that is missing to see this last step.' },
      { q: 'Does binary search work on an unsorted list?', a: 'No. It throws away half of the list after each check, and that is only safe when smaller values are on the left and larger ones on the right. For an unsorted list search one by one, or sort first.' },
    ],
    more: [
      {
        h: 'Binary search compared with linear search',
        p: [
          'Doubling the list costs only one more check. The table shows the most checks each method can need.',
        ],
        table: {
          head: ['Numbers in the list', 'Binary search', 'One by one'],
          rows: [
            ['16', '5', '16'],
            ['100', '7', '100'],
            ['1,000', '10', '1,000'],
            ['1,00,000', '17', '1,00,000'],
            ['10,00,000', '20', '10,00,000'],
          ],
        },
      },
      {
        h: 'The sample search for 58',
        p: [
          'The list has 16 numbers at index 0 to 15. The first mid is (0 + 15) ÷ 2 = 7, where 34 is too small, so low becomes 8. The second mid is (8 + 15) ÷ 2 = 11, and there is 58. Two checks replace the twelve you would need from the left. In code, forgetting the + 1 in low = mid + 1 can make the loop run for ever.',
        ],
      },
    ],
  },
  'number-sorting-visualizer': {
    steps: [
      'Choose the "Method", from bubble sort to heap sort.',
      'Type up to 60 values in "Your numbers", or press "Random", "Nearly sorted" or "Reversed".',
      'Set the "Speed" and press "Play". Yellow bars are compared and red bars move.',
      'Use "Back" and "Next" for single steps, and read the totals in "Same numbers, every method".',
    ],
    faq: [
      { q: 'Which sorting method is the fastest?', a: 'For large random lists, quick, merge and heap sort need far fewer steps. For short or nearly sorted lists, insertion sort can win. Press "Nearly sorted" to see it.' },
      { q: 'What does stable mean in the table?', a: 'A stable sort keeps equal values in their original order. That matters when you sort students by marks and want those with the same marks to stay in alphabetical order. Bubble, insertion and merge sort are stable.' },
    ],
    more: [
      {
        h: 'Comparisons for the same 12 numbers',
        p: [
          'These counts come from this page: the opening list, then the lists behind "Nearly sorted" and "Reversed". Selection sort always needs 66 comparisons, because it never notices that a list is in order.',
        ],
        table: {
          head: ['Method', 'Mixed list', 'Nearly sorted', 'Reversed'],
          rows: [
            ['Bubble sort', '63', '21', '66'],
            ['Selection sort', '66', '66', '66'],
            ['Insertion sort', '44', '14', '66'],
            ['Merge sort', '30', '25', '20'],
            ['Quick sort', '27', '51', '66'],
            ['Heap sort', '49', '56', '47'],
          ],
        },
      },
      {
        h: 'Why quick sort can be slow',
        p: [
          'The version shown takes the last value as pivot. On a sorted or reversed list that value is always the largest or smallest, so each round removes one number instead of splitting the list. Real programs choose a random or middle pivot to avoid this.',
        ],
      },
    ],
  },
  'zip-tool': {
    steps: [
      'Drop the archive on "Drop a ZIP file to open it".',
      'Open folders with "Expand all", and click a file to preview it.',
      'Tick what you need and press "Extract selected", or press "Extract all".',
      'Choose a folder if the browser asks for one.',
    ],
    more: [
      {
        h: 'Warnings you may see and what they mean',
        p: [
          'The file list is checked before anything is unpacked.',
        ],
        table: {
          head: ['Message', 'Reason'],
          rows: [
            ['Unsafe paths', 'A name contains ../ and tries to land outside your folder. The tool drops that part when it saves.'],
            ['Possible zip bomb', 'A small file grows more than 200 times, to over 50 MB.'],
            ['Compression method not supported', 'Packed with something other than Store or Deflate, for example LZMA.'],
          ],
        },
      },
      {
        h: 'Where the files go',
        p: [
          'Chrome and Edge ask for a folder and rebuild the subfolders in it. Firefox, Safari and most phones download each file separately, with the folder name added to the front, so docs/bill.pdf arrives as docs_bill.pdf. RAR and 7z are other formats and do not open here.',
        ],
      },
    ],
  },
  'bmi-for-asians': {
    title: 'BMI Calculator for Indians and Asians',
    steps: [
      'Choose "Metric" or "Imperial" under "Units".',
      'Enter your weight and height without shoes.',
      'Read "Your BMI", then "Indian consensus (2009)" and "International cut-offs" beside it.',
      'Look at "Weight for BMI 18.5–22.9" to see the range for your height.',
    ],
    faq: [
      { q: 'Why is the overweight limit 23 and not 25?', a: 'At the same BMI, Asian adults tend to carry more body fat, especially around the waist. WHO experts therefore added a lower action point at 23 in 2004.' },
      { q: 'Are the BMI limits different for Indian men and women?', a: 'No. The cut-offs of 23 and 25 apply to adults of both sexes. What differs is the waist: 90 cm for men and 80 cm for women are the usual warning marks for South Asians.' },
    ],
    more: [
      {
        h: 'Weight at each Asian BMI limit by height',
        p: [
          'Find your height and see at which weight each category begins. At 165 cm, 65 kg is a BMI of 23.9: normal on the international scale, overweight by the Indian one.',
        ],
        table: {
          head: ['Height', '18.5 (underweight below)', '23 (overweight from)', '25 (obese, Indian limit)', '27.5 (high risk, WHO)'],
          rows: [
            ['150 cm', '41.6 kg', '51.8 kg', '56.3 kg', '61.9 kg'],
            ['155 cm', '44.4 kg', '55.3 kg', '60.1 kg', '66.1 kg'],
            ['160 cm', '47.4 kg', '58.9 kg', '64.0 kg', '70.4 kg'],
            ['165 cm', '50.4 kg', '62.6 kg', '68.1 kg', '74.9 kg'],
            ['170 cm', '53.5 kg', '66.5 kg', '72.2 kg', '79.5 kg'],
            ['175 cm', '56.7 kg', '70.4 kg', '76.6 kg', '84.2 kg'],
            ['180 cm', '59.9 kg', '74.5 kg', '81.0 kg', '89.1 kg'],
          ],
        },
      },
    ],
  },
  'bmr-calculator': {
    steps: [
      'Pick "Units" and "Sex", then enter "Age (years)", weight and height.',
      'Add "Body fat % (optional)" if you know it from a reliable measurement.',
      'Compare "BMR (Mifflin-St Jeor)" with the other formulas.',
      'Find your activity level in the table to see the calories for a whole day.',
    ],
    faq: [
      { q: 'Should I eat only my BMR calories to lose weight?', a: 'No. BMR covers rest only, and you burn more through daily movement. Start from your maintenance calories in the activity table and take a moderate amount off that.' },
      { q: 'What is the difference between BMR and TDEE?', a: 'BMR is the energy used at complete rest. TDEE, total daily energy expenditure, adds walking, work, exercise and digesting food. For a desk worker it is roughly 1.2 times the BMR.' },
    ],
    more: [
      {
        h: 'Average BMR by age',
        p: [
          'Calculated with Mifflin-St Jeor for a man of 70 kg and 170 cm and a woman of 60 kg and 158 cm.',
        ],
        table: {
          head: ['Age', 'Man, kcal a day', 'Woman, kcal a day'],
          rows: [
            ['20', '1,668', '1,327'],
            ['30', '1,618', '1,277'],
            ['40', '1,568', '1,227'],
            ['50', '1,518', '1,177'],
            ['60', '1,468', '1,127'],
          ],
        },
      },
      {
        h: 'What changes your BMR',
        p: [
          'In the formula each kilogram adds 10 kcal, each centimetre of height adds 6.25 kcal and each birthday takes away 5 kcal. The gap between the sexes is a fixed 166 kcal. Losing 5 kg therefore lowers the estimate by 50 kcal, about half a banana. Muscle, thyroid problems, fever and some medicines also move the true value, and no formula sees them.',
        ],
      },
    ],
  },
  'body-fat-calculator': {
    steps: [
      'Set "Units" and "Sex". For women the "Hips" field appears.',
      'Enter age, weight and height.',
      'Measure "Neck" just below the larynx, then "Waist" and "Hips" at the points named under the fields.',
      'Read "Body fat (US Navy method)" and the fat and lean mass next to it.',
    ],
    faq: [
      { q: 'Where do I measure the waist?', a: 'Men measure around the navel, women at the narrowest part. Keep the tape level and snug without pressing into the skin, and measure after a normal breath out.' },
      { q: 'Why does my smart scale show another body fat percentage?', a: 'A scale sends a weak current through your body and estimates fat from the resistance. Water, a recent meal or a workout change that reading by several points within a day. Follow the trend of one method and do not mix the two.' },
    ],
    more: [
      {
        h: 'Body fat percentage chart',
        p: [
          'These are the American Council on Exercise groups the gauge uses. Women need more essential fat than men, so compare yourself only with your own column.',
        ],
        table: {
          head: ['Group', 'Women', 'Men'],
          rows: [
            ['Essential', 'below 14%', 'below 6%'],
            ['Athletic', '14–20%', '6–13%'],
            ['Fitness', '21–24%', '14–17%'],
            ['Average', '25–31%', '18–24%'],
            ['High', '32% and more', '25% and more'],
          ],
        },
      },
      {
        h: 'How much a wrong tape reading matters',
        p: [
          'Take a man of 175 cm with a 38 cm neck. A waist of 84 cm gives 16.2%, 86 cm gives 17.7% and 88 cm gives 19.2%, so 2 cm changes the result by 1.5 points. Reading the neck as 37 cm adds 0.8. Measure each place three times and use the middle value.',
        ],
      },
    ],
  },
  'body-surface-area': {
    steps: [
      'Choose "Metric" or "Imperial".',
      'Enter the weight and the height.',
      'Read "Body surface area (Mosteller)" in m² and square feet.',
      'Compare the four rows under "All formulas" and copy the equation you need.',
    ],
    faq: [
      { q: 'Can I use this to calculate a medicine dose?', a: 'No. Doses must be calculated and checked by qualified staff with verified measurements and local protocols.' },
      { q: 'Which BSA formula should I use for homework?', a: 'Use the one your textbook names. If it names none, Mosteller is the common choice because it needs only a square root. For adults of usual size the four results here differ by about 1 to 3%.' },
    ],
    more: [
      {
        h: 'BSA table by weight and height',
        p: [
          'Values from the Mosteller formula, rounded to two decimals.',
        ],
        table: {
          head: ['Weight', 'Height', 'Body surface area'],
          rows: [
            ['10 kg', '75 cm', '0.46 m²'],
            ['20 kg', '115 cm', '0.80 m²'],
            ['50 kg', '155 cm', '1.47 m²'],
            ['60 kg', '160 cm', '1.63 m²'],
            ['70 kg', '170 cm', '1.82 m²'],
            ['80 kg', '175 cm', '1.97 m²'],
            ['100 kg', '180 cm', '2.24 m²'],
          ],
        },
      },
      {
        h: 'Mosteller formula, step by step',
        p: [
          'For 60 kg and 160 cm multiply the two numbers: 160 × 60 = 9,600. Divide by 3,600 to get 2.667 and take the square root: 1.63 m². The body size used as a standard in kidney tests is 1.73 m², which is why eGFR is reported per 1.73 m².',
        ],
      },
    ],
  },
  'healthy-weight-range': {
    title: 'Healthy Weight Range by Height',
    steps: [
      'Pick "Units". Imperial takes the height in feet and inches.',
      'Enter your height and your present weight.',
      'Choose the "BMI standard": WHO international or the Asian cut-offs.',
      'Read the range and the note that says how far above or below it you are.',
    ],
    faq: [
      { q: 'Which BMI standard should I choose?', a: 'People of South, East and Southeast Asian background are often advised to use the Asian cut-offs, because diabetes and heart risk rise at a lower BMI.' },
      { q: 'What should my weight be if I am 5 feet 5 inches tall?', a: 'That is 165.1 cm. The healthy range is 50.4 to 62.4 kg with the Asian limit and 50.4 to 67.9 kg with the WHO limit. It is the same for men and women.' },
    ],
    more: [
      {
        h: 'Healthy weight chart in feet and kg',
        p: [
          'The lowest weight is the same in both standards. Only the upper limit changes.',
        ],
        table: {
          head: ['Height', 'Lowest', 'Highest, Asian limit', 'Highest, WHO limit'],
          rows: [
            ['4 ft 10 in', '40.2 kg', '49.7 kg', '54.0 kg'],
            ['5 ft 0 in', '43.0 kg', '53.2 kg', '57.8 kg'],
            ['5 ft 2 in', '45.9 kg', '56.8 kg', '61.8 kg'],
            ['5 ft 4 in', '48.9 kg', '60.5 kg', '65.8 kg'],
            ['5 ft 6 in', '52.0 kg', '64.4 kg', '70.0 kg'],
            ['5 ft 8 in', '55.2 kg', '68.3 kg', '74.3 kg'],
            ['5 ft 10 in', '58.5 kg', '72.4 kg', '78.7 kg'],
            ['6 ft 0 in', '61.9 kg', '76.6 kg', '83.3 kg'],
          ],
        },
      },
    ],
  },
  'ideal-weight-calculator': {
    steps: [
      'Set "Units" and "Sex".',
      'Enter your height. Weight is not needed.',
      'Read "Average of four formulas" and the spread written under it.',
      'Compare it with "Healthy BMI range (18.5–24.9)".',
    ],
    faq: [
      { q: 'Why do the formulas give different answers?', a: 'Each was fitted to different data, and none looks at muscle, frame or age. Treat them as a small range, not a target to hit exactly.' },
      { q: 'Do these formulas work below 5 feet?', a: 'Poorly. They were written for adults of 5 feet and more, and below that they subtract weight for each missing inch. The page tells you this and you should then go by the BMI range.' },
    ],
    more: [
      {
        h: 'The four ideal weight formulas',
        p: [
          'Each one starts from a base weight at 5 feet and adds a fixed amount for every inch above that.',
        ],
        table: {
          head: ['Formula', 'Men', 'Women'],
          rows: [
            ['Devine', '50 kg + 2.3 per inch', '45.5 kg + 2.3 per inch'],
            ['Robinson', '52 kg + 1.9 per inch', '49 kg + 1.7 per inch'],
            ['Miller', '56.2 kg + 1.41 per inch', '53.1 kg + 1.36 per inch'],
            ['Hamwi', '48 kg + 2.7 per inch', '45.5 kg + 2.2 per inch'],
          ],
        },
      },
      {
        h: 'Average ideal weight by height',
        p: [
          'The mean of the four, as the calculator shows it.',
        ],
        table: {
          head: ['Height', 'Men', 'Women'],
          rows: [
            ['155 cm', '53.7 kg', '50.2 kg'],
            ['160 cm', '57.8 kg', '53.9 kg'],
            ['165 cm', '61.9 kg', '57.7 kg'],
            ['170 cm', '65.9 kg', '61.4 kg'],
            ['175 cm', '70.0 kg', '65.1 kg'],
            ['180 cm', '74.1 kg', '68.8 kg'],
          ],
        },
      },
    ],
  },
  'lean-body-mass': {
    steps: [
      'Choose "Units" and "Sex".',
      'Enter weight and height.',
      'Read "Lean body mass (Boer)" and "Estimated fat mass".',
      'Check "Hume (1966)" and "James (1976)" to see how far the estimates spread.',
    ],
    faq: [
      { q: 'Is lean body mass the same as muscle mass?', a: 'No. Muscle is only part of it, usually around half. Bones, organs, skin and body water make up the rest.' },
      { q: 'How can I get a more exact lean mass?', a: 'Measure your body fat with a tape, calipers or a DEXA scan and calculate weight × (1 − body fat ÷ 100). At 80 kg and 20% fat the lean mass is 64 kg. The formulas here cannot tell a bodybuilder from an office worker of the same size.' },
    ],
    more: [
      {
        h: 'Boer formula for lean body mass',
        p: [
          'Men: 0.407 × kg + 0.267 × cm − 19.2. Women: 0.252 × kg + 0.473 × cm − 48.3. For a man of 75 kg and 175 cm that is 30.53 + 46.73 − 19.2, which the page rounds to 58.1 kg, or 77.4% of his weight.',
        ],
        table: {
          head: ['Person', 'Lean mass', 'Fat mass'],
          rows: [
            ['Woman, 50 kg, 155 cm', '37.6 kg', '12.4 kg'],
            ['Woman, 60 kg, 160 cm', '42.5 kg', '17.5 kg'],
            ['Woman, 70 kg, 165 cm', '47.4 kg', '22.6 kg'],
            ['Man, 60 kg, 165 cm', '49.3 kg', '10.7 kg'],
            ['Man, 70 kg, 170 cm', '54.7 kg', '15.3 kg'],
            ['Man, 80 kg, 175 cm', '60.1 kg', '19.9 kg'],
            ['Man, 90 kg, 180 cm', '65.5 kg', '24.5 kg'],
          ],
        },
      },
    ],
  },
  'waist-height-ratio': {
    title: 'Waist-to-Height Ratio Calculator and Chart',
    steps: [
      'Select "Metric" or "Imperial".',
      'Measure your waist and type it in "Waist". Use the same unit for the tape and the form.',
      'Enter your height.',
      'Read the ratio and compare your waist with "Half of your height".',
    ],
    faq: [
      { q: 'Is this better than BMI?', a: 'They answer different questions. NICE suggests using waist-to-height ratio together with BMI for adults with a BMI under 35, because it shows where fat is stored.' },
      { q: 'Where exactly should the tape go?', a: 'Find the bottom of your ribs and the top of your hip bone, and wrap the tape midway between them, just above the belly button. Breathe out normally before you read it.' },
    ],
    more: [
      {
        h: 'Waist to height ratio chart',
        p: [
          'Keep the tape reading under the number in the second or third column.',
        ],
        table: {
          head: ['Height', 'Half in cm', 'Half in inches'],
          rows: [
            ['150 cm', '75 cm', '29.5 in'],
            ['155 cm', '77.5 cm', '30.5 in'],
            ['160 cm', '80 cm', '31.5 in'],
            ['165 cm', '82.5 cm', '32.5 in'],
            ['170 cm', '85 cm', '33.5 in'],
            ['175 cm', '87.5 cm', '34.4 in'],
            ['180 cm', '90 cm', '35.4 in'],
          ],
        },
      },
      {
        h: 'NICE risk bands',
        p: [
          'A ratio of 0.40 to 0.49 is the healthy band, 0.50 to 0.59 means increased risk and 0.60 or more means high risk. For someone of 170 cm the last band begins at a waist of 102 cm. The bands are the same for both sexes.',
        ],
      },
    ],
  },
  'waist-hip-ratio': {
    steps: [
      'Choose "Units" and "Sex".',
      'Type "Waist", taken between the lowest rib and the hip bone.',
      'Type "Hips", taken around the widest part of the buttocks.',
      'Read the ratio, the threshold for your sex and "Waist on its own".',
    ],
    faq: [
      { q: 'What is a good waist-to-hip ratio?', a: 'WHO describes a substantially increased risk from 0.90 in men and 0.85 in women, so lower than that is the general goal.' },
      { q: 'Can I use my trouser size as the waist?', a: 'No. Trousers sit lower than the natural waist, and many brands label them smaller than they are. A person in size 34 can easily measure 92 cm or more with a tape.' },
    ],
    more: [
      {
        h: 'Waist and hip limits side by side',
        p: [
          'The page judges two things: the ratio and the waist alone. A slim-hipped man with a 92 cm waist and 98 cm hips gets 0.94, which is over the ratio limit, although 92 cm is under the WHO waist mark.',
        ],
        table: {
          head: ['Measure', 'Men', 'Women'],
          rows: [
            ['Ratio, substantially increased risk', '0.90 or more', '0.85 or more'],
            ['Waist, increased risk', 'over 94 cm', 'over 80 cm'],
            ['Waist, substantially increased risk', 'over 102 cm', 'over 88 cm'],
            ['Waist mark often used for South Asians', '90 cm', '80 cm'],
          ],
        },
      },
      {
        h: 'Common measuring mistakes',
        p: [
          'Pulling in the stomach makes the waist look smaller than it is. A tape that lies over clothes or slopes at the back makes it look larger. For the hips stand with your feet together, take off thick trousers and check in a mirror that the tape is level.',
        ],
      },
    ],
  },
  'baby-age-calculator': {
    title: 'Baby Age Calculator in Weeks and Months',
    steps: [
      'Enter the "Date of birth".',
      'Leave "Age on" at today, or set another date such as a doctor visit.',
      'Tick "Born early (premature)" and add the "Original due date" if that applies.',
      'Read the age in months, weeks and days, and the dates under "Coming up".',
    ],
    faq: [
      { q: 'What is corrected age?', a: 'It is the age counted from the due date instead of the birth date. It is commonly used for growth and development of babies born before 37 weeks, until about age 2.' },
      { q: 'Are vaccines given by corrected age?', a: 'Normally no. Vaccines follow the actual age since birth, also for babies born early, while growth and development are judged by corrected age. Your paediatrician may change the timing for a very small baby.' },
    ],
    more: [
      {
        h: 'Baby age in weeks and months',
        p: [
          'A calendar month has 4.35 weeks on average, so four weeks are not a month. By 12 months the difference has grown to four weeks, which is why vaccine cards count the first visits in weeks.',
        ],
        table: {
          head: ['Months', 'About how many weeks'],
          rows: [
            ['1', '4'],
            ['2', '9'],
            ['3', '13'],
            ['6', '26'],
            ['9', '39'],
            ['12', '52'],
          ],
        },
      },
      {
        h: 'Corrected age, an example',
        p: [
          'A baby born on 10 March 2026 was due on 28 April 2026, which is 7 weeks early. On 10 September 2026 the calendar age is 6 months, or 26 weeks and 2 days. The corrected age is counted from 28 April and is 4 months and 13 days. So for rolling over or sitting, compare this baby with four-month-olds.',
        ],
      },
    ],
  },
  'ovulation-calculator': {
    title: 'Ovulation Calculator with Fertile Window',
    steps: [
      'Enter the "First day of last period", meaning the first day of full bleeding.',
      'Type your "Cycle length (days)".',
      'Leave "Luteal phase" at 14 days unless you know yours.',
      'Read "Estimated ovulation" and "Fertile window", and the dates for the next six cycles.',
    ],
    faq: [
      { q: 'Can I use this to avoid pregnancy?', a: 'No. Ovulation can shift by several days even in regular cycles, so calendar estimates are not reliable contraception.' },
      { q: 'What if my cycles are irregular?', a: 'Run the tool twice, once with your shortest and once with your longest recent cycle, and treat all days between the two results as possible. Ovulation test strips show the hormone rise a day or so before and help more than a calendar.' },
    ],
    more: [
      {
        h: 'Ovulation day by cycle length',
        p: [
          'Count from the first day of the period, with a luteal phase of 14 days. Sperm can survive for up to five days, which is why the window opens before ovulation.',
        ],
        table: {
          head: ['Cycle length', 'Days until ovulation', 'Fertile days after the period starts'],
          rows: [
            ['24 days', '10', '5 to 10'],
            ['26 days', '12', '7 to 12'],
            ['28 days', '14', '9 to 14'],
            ['30 days', '16', '11 to 16'],
            ['32 days', '18', '13 to 18'],
            ['35 days', '21', '16 to 21'],
          ],
        },
      },
      {
        h: 'Example with dates',
        p: [
          'A period that began on 1 March with a 30-day cycle points to ovulation on 17 March and a fertile window from 12 to 17 March. The next period is expected on 31 March. With a 26-day cycle everything moves four days earlier, to ovulation on 13 March.',
        ],
      },
    ],
  },
  'pregnancy-week-calculator': {
    steps: [
      'Under "I know the" pick last period, due date, conception date or IVF transfer.',
      'Enter that date, and the "Cycle length (days)" if you start from the period.',
      'Leave "Show the week on" at today or choose another day.',
      'Read the weeks and days, and the dates in "Key dates".',
    ],
    faq: [
      { q: 'Why am I two weeks further along than I expected?', a: 'The count starts at your last period, before you conceived. Someone who conceived four weeks ago is about six weeks pregnant.' },
      { q: 'How likely is birth on the due date itself?', a: 'Only about 1 baby in 20 arrives on that exact day. Anything from 37 to 42 weeks is common, so treat the date as the middle of a period of several weeks.' },
    ],
    more: [
      {
        h: 'Pregnancy weeks to months chart',
        p: [
          'Months do not divide evenly into weeks, so charts differ by a week here and there. This is a common version.',
        ],
        table: {
          head: ['Weeks', 'Month', 'Trimester'],
          rows: [
            ['1 to 4', '1', 'First'],
            ['5 to 8', '2', 'First'],
            ['9 to 13', '3', 'First'],
            ['14 to 17', '4', 'Second'],
            ['18 to 22', '5', 'Second'],
            ['23 to 27', '6', 'Second'],
            ['28 to 31', '7', 'Third'],
            ['32 to 35', '8', 'Third'],
            ['36 to 40', '9', 'Third'],
          ],
        },
      },
      {
        h: 'How the due date is counted',
        p: [
          'Add 280 days to the first day of the last period. From 1 January 2027 that is 8 October 2027. With a cycle longer than 28 days the extra days are added too. After an IVF transfer it is 261 days for a day-5 embryo and 263 for a day-3 embryo.',
        ],
      },
    ],
  },
  'sleep-debt-calculator': {
    steps: [
      'Pick your "Age group", or "Set my own need" and move the slider.',
      'Enter the hours slept for each night from Monday to Sunday. Empty nights are skipped.',
      'Set "Extra sleep per night to catch up".',
      'Read "Sleep debt" and "Time to catch up".',
    ],
    faq: [
      { q: 'Can I fix sleep debt on the weekend?', a: 'Partly. Extra sleep helps you feel better, but going to bed a little earlier for several nights works better than one long lie-in.' },
      { q: 'Do naps reduce sleep debt?', a: 'They help. Add the nap to the hours of that night, for example 6.5 instead of 6 for a 30-minute nap. Keep naps short and before about 3 pm, or you may fall asleep later in the evening.' },
    ],
    more: [
      {
        h: 'Sleep debt after one week',
        p: [
          'For an adult who needs 8 hours. The last column adds one extra hour per night until the debt is gone.',
        ],
        table: {
          head: ['Sleep per night', 'Debt after 7 nights', 'Nights to catch up'],
          rows: [
            ['7 h 30 min', '3 h 30 min', '4'],
            ['7 h', '7 h', '7'],
            ['6 h 30 min', '10 h 30 min', '11'],
            ['6 h', '14 h', '14'],
            ['5 h', '21 h', '21'],
          ],
        },
      },
      {
        h: 'Recommended hours by age',
        p: [
          'Children of 6 to 13 years need 9 to 11 hours, teenagers of 14 to 17 need 8 to 10, adults 7 to 9 and people from 65 on 7 to 8. These are the National Sleep Foundation ranges. A few people do well just outside them, so go by how alert you feel in the late morning.',
        ],
      },
    ],
  },
  'calories-burned-calculator': {
    steps: [
      'Choose the "Activity" from groups such as walking, gym, sports or everyday.',
      'Enter your weight and the "Duration (minutes)".',
      'Read the total and "Extra over resting", which is the part the activity added.',
      'Scroll the table to compare all activities for the same time.',
    ],
    faq: [
      { q: 'Why does my fitness watch show a different number?', a: 'Watches use heart rate and their own formulas, and both methods are estimates. Differences of 20% or more are common.' },
      { q: 'Should I count total calories or only the extra ones?', a: 'For weight loss use "Extra over resting". Your daily maintenance figure already includes the calories you would have burned while sitting, so counting the total would count them twice.' },
    ],
    more: [
      {
        h: 'Calories burned in 30 minutes by body weight',
        p: [
          'The formula is MET × 3.5 × kg ÷ 200 × minutes. Skipping at 11.8 MET for 70 kg gives 434 kcal in half an hour, if you can keep it up.',
        ],
        table: {
          head: ['Activity', '55 kg', '70 kg', '85 kg'],
          rows: [
            ['Skipping rope, moderate', '341', '434', '527'],
            ['Running at 8 km/h', '240', '305', '370'],
            ['Dancing', '225', '287', '348'],
            ['Cycling at 16–19 km/h', '196', '250', '303'],
            ['Swimming, leisure', '173', '221', '268'],
            ['Badminton, social', '159', '202', '245'],
            ['Cricket, batting or bowling', '139', '176', '214'],
            ['Brisk walk, 5.6 km/h', '124', '158', '192'],
            ['Weight training, moderate', '101', '129', '156'],
            ['Surya namaskar', '95', '121', '147'],
            ['Sweeping floors', '95', '121', '147'],
            ['Hatha yoga', '72', '92', '112'],
          ],
        },
      },
    ],
  },
  'cycling-calories': {
    steps: [
      'Under "I know my" choose "Speed" or "Power (watts)".',
      'Pick the "Cycling speed", or enter "Average power (watts)" and "Body efficiency".',
      'Add your weight and the "Duration (minutes)".',
      'Read "Calories burned", and see other ride times in the table.',
    ],
    faq: [
      { q: 'Why are kJ and kcal nearly the same on my bike computer?', a: 'Riders turn only about 24% of food energy into pedal work, and 1 kcal is 4.184 kJ. The two factors almost cancel out.' },
      { q: 'How many calories does 10 km on a cycle burn?', a: 'At about 17.5 km/h a 10 km ride takes 34 minutes. For 70 kg that is roughly 285 kcal, of which about 240 come on top of resting. A headwind or a flyover adds more.' },
    ],
    more: [
      {
        h: 'Calories burned cycling for one hour',
        p: [
          'Speeds are averages on level roads, including slow parts and signals.',
        ],
        table: {
          head: ['Speed', '60 kg', '70 kg', '80 kg'],
          rows: [
            ['Under 16 km/h', '252', '294', '336'],
            ['16–19 km/h', '428', '500', '571'],
            ['19–22 km/h', '504', '588', '672'],
            ['22–25 km/h', '630', '735', '840'],
            ['25–30 km/h', '756', '882', '1,008'],
          ],
        },
      },
      {
        h: 'From watts to calories',
        p: [
          'Riding at 150 watts for one hour is 150 × 3,600 ÷ 1,000 = 540 kJ of work. Divided by 4.184 and by 24% efficiency this makes 538 kcal. Body weight does not enter here, because the pedals only see watts. A heavier rider needs more watts for the same climb, though.',
        ],
      },
    ],
  },
  'heart-rate-zones': {
    steps: [
      'Choose a formula under "Maximum heart rate", or "I know my maximum".',
      'Enter "Age (years)" or "My maximum (bpm)".',
      'Type your resting rate for Karvonen zones, or clear the field for a simple percentage.',
      'Copy the five ranges from "Your zones" into your watch.',
    ],
    faq: [
      { q: 'What is zone 2 training?', a: 'Easy, steady effort at about 60 to 70% where you can still hold a conversation. It builds endurance with little strain.' },
      { q: 'How do I measure my resting heart rate?', a: 'Count your pulse for 60 seconds after waking, before you get up or drink tea. Do it on three to five mornings and use the average. Many adults are between 60 and 80, and trained people are often lower.' },
    ],
    more: [
      {
        h: 'Zone 2 and zone 4 heart rate by age',
        p: [
          'Maximum from the Tanaka formula. The last column uses the Karvonen method with a resting rate of 70, which gives clearly higher numbers.',
        ],
        table: {
          head: ['Age', 'Zone 2, % of max', 'Zone 4, % of max', 'Zone 2, Karvonen'],
          rows: [
            ['20', '116–136', '155–175', '144–157'],
            ['30', '112–131', '150–168', '140–152'],
            ['40', '108–126', '144–162', '136–147'],
            ['50', '104–121', '138–156', '132–142'],
            ['60', '100–116', '133–149', '128–137'],
          ],
        },
      },
      {
        h: 'Karvonen formula example',
        p: [
          'Age 30 gives a maximum of 187. With a resting rate of 65 the reserve is 187 − 65 = 122 beats. The lower edge of zone 2 is 65 + 122 × 0.6 = 138 bpm. Do not mix the two methods from week to week, or your zones will jump.',
        ],
      },
    ],
  },
  'max-heart-rate': {
    steps: [
      'Enter your "Age (years)".',
      'Choose "Sex". For women the Gulati formula is added.',
      'Read "Maximum heart rate (Tanaka)" and the range of all formulas under it.',
      'Use "70% of maximum" and "85% of maximum" as marks for easy and hard work.',
    ],
    faq: [
      { q: 'Can I raise my maximum heart rate with training?', a: 'Not really. It is mostly set by age and genes. Training improves how much blood each beat moves and how long you can work at a high rate.' },
      { q: 'Which formula fits women best?', a: 'The Gulati formula comes from a study of more than 5,000 women and gives lower values, for example 171 at age 40. Tanaka was built from data on both sexes. If the two disagree for you, start with the lower number.' },
    ],
    more: [
      {
        h: 'Maximum heart rate chart by age',
        p: [
          'Fox and Tanaka meet at age 40, where both give 180. Before that Fox is higher, afterwards it is lower.',
        ],
        table: {
          head: ['Age', 'Fox (220 − age)', 'Tanaka', 'Nes', 'Gulati, women'],
          rows: [
            ['20', '200', '194', '198', '188'],
            ['30', '190', '187', '192', '180'],
            ['40', '180', '180', '185', '171'],
            ['50', '170', '173', '179', '162'],
            ['60', '160', '166', '173', '153'],
            ['70', '150', '159', '166', '144'],
          ],
        },
      },
      {
        h: 'What the spread means for training',
        p: [
          'A 60-year-old who trains at 80% gets a target of 128 with Fox but 133 with Tanaka. If an effort at the calculated limit still lets you speak in full sentences, your true maximum is probably higher than the formula says.',
        ],
      },
    ],
  },
  'one-rep-max': {
    title: 'One Rep Max (1RM) Calculator',
    steps: [
      'Set "Units" to kg or lb and enter the "Weight lifted", bar included.',
      'Move "Reps completed" to the number you did without help.',
      'Choose "Round to nearest" to match your smallest pair of plates.',
      'Read the estimate and take your loads from "Training loads".',
    ],
    faq: [
      { q: 'Which set gives the best estimate?', a: 'A hard set of 3 to 6 reps with good form. Above 10 reps endurance matters more and the formulas drift apart.' },
      { q: 'Does the estimate work for squat, bench press and deadlift?', a: 'Yes, but not equally well. Many people get more reps at the same percentage in the squat than in the bench press. Compare results only within one lift, and use a set where the last rep was hard but clean.' },
    ],
    more: [
      {
        h: '1RM formulas compared for 80 kg × 5 reps',
        p: [
          'The same set gives anything from 90 to 95.2 kg. The average, 92.4 kg, is what the page shows.',
        ],
        table: {
          head: ['Formula', 'Equation', 'Result'],
          rows: [
            ['Epley', 'w × (1 + r ÷ 30)', '93.3 kg'],
            ['Brzycki', 'w × 36 ÷ (37 − r)', '90.0 kg'],
            ['Lander', '100w ÷ (101.3 − 2.67r)', '91.0 kg'],
            ['Lombardi', 'w × r^0.1', '94.0 kg'],
            ['O\'Conner', 'w × (1 + 0.025r)', '90.0 kg'],
            ['Mayhew', 'exponential', '95.2 kg'],
            ['Wathan', 'exponential', '93.3 kg'],
          ],
        },
      },
      {
        h: 'Turning the number into a workout',
        p: [
          'For sets of five take about 87% of the maximum: 0.87 × 92.4 = 80 kg. For sets of ten take 75%, which is 70 kg after rounding to 2.5 kg steps. If you want to leave two reps in reserve, start one step lighter and see whether the last set still feels controlled.',
        ],
      },
    ],
  },
  'running-calories': {
    steps: [
      'Choose "Units" and enter your weight.',
      'Type the "Distance (km)" and the "Time (minutes)".',
      'Set "Average incline" for a hilly route or a treadmill, or leave it at 0%.',
      'Read the calories and your pace. The table converts them to common race distances.',
    ],
    faq: [
      { q: 'Does running faster burn more calories per km?', a: 'Hardly. Distance and body weight matter most, at roughly 1 kcal per kg per km on flat ground.' },
      { q: 'Does a 1% treadmill incline matter?', a: 'A little. At 10 km/h it raises the result for 70 kg over 5 km from 387 to 403 kcal, about 4%. Runners use it to make up for the missing air resistance indoors.' },
    ],
    more: [
      {
        h: 'Calories burned running by distance',
        p: [
          'At a steady 6 minutes per km on flat ground.',
        ],
        table: {
          head: ['Distance', '55 kg', '70 kg', '85 kg'],
          rows: [
            ['1 km', '61', '77', '94'],
            ['5 km', '304', '387', '470'],
            ['10 km', '608', '774', '939'],
            ['Half marathon', '1,282', '1,632', '1,982'],
            ['Marathon', '2,564', '3,264', '3,963'],
          ],
        },
      },
      {
        h: 'The ACSM running equation at work',
        p: [
          '5 km in 30 minutes is 166.7 metres a minute. Oxygen use is 0.2 × 166.7 + 3.5 = 36.8 ml per kg per minute. For 70 kg over 30 minutes that is 77.4 litres, and at 5 kcal per litre you get 387 kcal.',
        ],
      },
    ],
  },
  'steps-to-calories': {
    title: 'Steps to Calories Calculator (10,000 Steps)',
    steps: [
      'Enter the "Steps" from your phone or band.',
      'Add your weight and choose the "Walking pace".',
      'Leave "Step length" on "From height", or choose "I measured it".',
      'Read "Calories burned", and "Per 1,000 steps" for a quick rule of your own.',
    ],
    faq: [
      { q: 'Do faster steps burn more?', a: 'Per minute, yes. Per step the difference is smaller, because a faster walk also ends sooner.' },
      { q: 'How many steps burn 500 calories?', a: 'At 70 kg, 170 cm and a normal pace about 13,200 steps, because each 1,000 steps uses 38 kcal. A woman of 55 kg and 157 cm needs around 18,300.' },
    ],
    more: [
      {
        h: 'Calories burned by steps and weight',
        p: [
          'For a height of 170 cm at a normal pace of 4.8 km/h, resting energy included.',
        ],
        table: {
          head: ['Weight', '5,000 steps', '8,000 steps', '10,000 steps', '15,000 steps'],
          rows: [
            ['50 kg', '135', '216', '270', '405'],
            ['60 kg', '162', '259', '324', '486'],
            ['70 kg', '189', '302', '378', '567'],
            ['80 kg', '216', '346', '432', '648'],
            ['90 kg', '243', '389', '486', '729'],
          ],
        },
      },
      {
        h: 'What the steps are worth in food',
        p: [
          'One samosa has roughly 250 kcal. At 70 kg you use that much in about 6,600 steps. Counting only the part above resting, 27 kcal per 1,000 steps, it takes about 9,300 steps, or 1 hour 22 minutes of walking.',
        ],
      },
    ],
  },
  'steps-to-km': {
    title: 'Steps to KM Converter: 10,000 Steps in KM',
    steps: [
      'Choose "Steps to distance" or "Distance to steps" under "Convert".',
      'Type the number of steps, or the distance.',
      'Pick "From height" with sex and height, or "I measured it" with your step in cm.',
      'Read the result, with "Steps per km" next to it.',
    ],
    faq: [
      { q: 'How many km are 10,000 steps?', a: 'For someone 170 cm tall it is about 7 km (4.4 miles). Shorter people cover less and taller people more.' },
      { q: 'How many steps are 5 km?', a: 'About 7,090 for a man of 170 cm and about 7,810 for a woman of 155 cm. Set "Convert" to "Distance to steps" and enter your own height for your figure.' },
    ],
    more: [
      {
        h: 'Steps in a kilometre by height',
        p: [
          'Step length is taken as 41.5% of the height for men. For women it is 41.3%, which adds only 6 to 8 steps per km.',
        ],
        table: {
          head: ['Height', 'Step length', 'Steps per km', '10,000 steps'],
          rows: [
            ['150 cm', '62 cm', '1,606', '6.23 km'],
            ['155 cm', '64 cm', '1,555', '6.43 km'],
            ['160 cm', '66 cm', '1,506', '6.64 km'],
            ['165 cm', '68 cm', '1,460', '6.85 km'],
            ['170 cm', '71 cm', '1,417', '7.06 km'],
            ['175 cm', '73 cm', '1,377', '7.26 km'],
            ['180 cm', '75 cm', '1,339', '7.47 km'],
          ],
        },
      },
      {
        h: 'Measure your own step',
        p: [
          'Walk 20 normal steps along a wall, measure the distance and divide by 20. If you covered 13.6 m, your step is 68 cm. Phones count each foot as one step, so do not enter the length of a full stride with both feet.',
        ],
      },
    ],
  },
  'target-heart-rate': {
    steps: [
      'Pick a formula for the maximum and enter your age.',
      'Type your resting rate, or clear the field to work with a plain percentage.',
      'Move "My lower intensity" and "My upper intensity".',
      'Note the beats in 10 seconds from the first result for your next workout.',
    ],
    faq: [
      { q: 'How do I check my pulse without a watch?', a: 'Place two fingers on the inside of your wrist, count beats for 10 seconds and multiply by 6.' },
      { q: 'How long should I stay in the target range?', a: 'WHO advises adults to get 150 to 300 minutes of moderate or 75 to 150 minutes of vigorous activity a week. Five walks of 30 minutes in the moderate range reach the lower goal.' },
    ],
    more: [
      {
        h: 'Target heart rate chart by age',
        p: [
          'American Heart Association ranges with the Tanaka maximum, in beats per minute.',
        ],
        table: {
          head: ['Age', 'Moderate, 50–70%', 'Vigorous, 70–85%', 'Maximum'],
          rows: [
            ['20', '97–136', '136–165', '194'],
            ['30', '94–131', '131–159', '187'],
            ['40', '90–126', '126–153', '180'],
            ['50', '87–121', '121–147', '173'],
            ['60', '83–116', '116–141', '166'],
            ['70', '80–111', '111–135', '159'],
          ],
        },
      },
      {
        h: 'Check it without counting',
        p: [
          'At moderate effort you can talk but not sing. At vigorous effort you manage only a few words before the next breath. If this talk test and the numbers disagree, trust the talk test, because the maximum in the chart is only an average for your age.',
        ],
      },
    ],
  },
  'vo2-max-estimate': {
    title: 'VO2 Max Calculator: Cooper, 1.5 Mile, Walk',
    steps: [
      'Choose the "Test" you have done, or "No test: resting heart rate".',
      'Enter "Sex" and "Age (years)".',
      'Fill in the distance, the time or the heart rate that the test asks for.',
      'Read "Estimated VO₂ max" and compare it with the norms for your age group.',
    ],
    faq: [
      { q: 'Which test should a beginner use?', a: 'The Rockport 1 mile walk. You walk as fast as you comfortably can and need only a watch and your pulse at the finish.' },
      { q: 'How can I improve my VO2 max?', a: 'Regular endurance training raises it, and short hard intervals of 3 to 5 minutes raise it further. Beginners often see a change within two months. Age, genes and starting level set the limits.' },
    ],
    more: [
      {
        h: 'VO2 max from the Cooper and 1.5 mile test',
        p: [
          'Two runs that lead to about the same value stand near each other: 2,400 m in 12 minutes and 1.5 miles in 12 to 13 minutes.',
        ],
        table: {
          head: ['Test result', 'VO2 max (ml/kg/min)'],
          rows: [
            ['Cooper, 1,600 m', '24.5'],
            ['Cooper, 2,000 m', '33.4'],
            ['Cooper, 2,400 m', '42.4'],
            ['Cooper, 2,800 m', '51.3'],
            ['1.5 mile in 15 min', '35.7'],
            ['1.5 mile in 13 min', '40.7'],
            ['1.5 mile in 12 min', '43.8'],
            ['1.5 mile in 10 min', '51.8'],
          ],
        },
      },
      {
        h: 'Doing the test properly',
        p: [
          'Use a 400 m track: 2,400 m is exactly six rounds. Warm up for ten minutes, avoid the midday heat and run at an even speed, because a fast first round costs more than it gains. Repeat under the same conditions after six to eight weeks.',
        ],
      },
    ],
  },
  'walking-calories': {
    steps: [
      'Type your weight and how many minutes you walk under "Duration (minutes)".',
      'Set "Speed (km/h)". A normal walk is about 4.5 to 5.',
      'Move "Uphill incline" to the value on the treadmill, or keep 0% for level roads.',
      'Read the calories, the distance and the "Effect of incline" table.',
    ],
    faq: [
      { q: 'Does incline really make a big difference?', a: 'Yes. At 5 km/h, a 10% incline takes more than twice the energy of flat ground.' },
      { q: 'How many calories does a 5 km walk burn?', a: 'At 5 km/h it takes one hour and uses about 249 kcal at 70 kg, or 213 kcal at 60 kg. About 70% of that is on top of what you would burn sitting still.' },
    ],
    more: [
      {
        h: 'Calories burned walking 30 minutes',
        p: [
          'On flat ground. Double the figures for an hour: 70 kg at 5 km/h is 249 kcal.',
        ],
        table: {
          head: ['Speed', '50 kg', '60 kg', '70 kg', '80 kg'],
          rows: [
            ['4 km/h, slow', '76', '92', '107', '122'],
            ['5 km/h, normal', '89', '107', '124', '142'],
            ['6 km/h, fast', '101', '122', '142', '162'],
          ],
        },
      },
      {
        h: 'Where the energy goes',
        p: [
          'The equation has three parts: 0.1 × speed for moving forward, 1.8 × speed × incline for climbing, and 3.5 for resting. At 5 km/h, which is 83.3 metres a minute, moving costs 8.3, resting 3.5 and a 5% slope another 7.5. The slope alone nearly doubles the cost of moving. Holding the treadmill rail takes off part of it.',
        ],
      },
    ],
  },
  'blood-pressure-chart': {
    title: 'Blood Pressure Chart: Normal, High and Low BP',
    steps: [
      'Type the upper number in "Systolic, upper number" and the lower one in "Diastolic, lower number".',
      'Add a second reading taken a minute later. The page averages the two.',
      'Read the category and the tip under it.',
      'Note "Pulse pressure" and "Mean arterial pressure" if your doctor asks for them.',
    ],
    faq: [
      { q: 'How do I take a good reading at home?', a: 'Sit quietly for five minutes with your back supported, feet flat and arm at heart level. Avoid coffee, smoking and exercise for 30 minutes before, and take two readings a minute apart.' },
      { q: 'Is normal blood pressure different for older people?', a: 'The categories are the same for all adults. Blood pressure does tend to rise with age, and doctors may set a gentler treatment goal for frail or very old patients. That goal is personal, so ask for yours.' },
    ],
    more: [
      {
        h: 'Which category when the two numbers disagree',
        p: [
          'The worse of the two numbers decides. These readings show how that works.',
        ],
        table: {
          head: ['Reading', 'Upper number alone', 'Lower number alone', 'Result'],
          rows: [
            ['118/84', 'Normal', 'High, stage 1', 'High, stage 1'],
            ['128/76', 'Elevated', 'Normal', 'Elevated'],
            ['142/78', 'High, stage 2', 'Normal', 'High, stage 2'],
            ['124/92', 'Elevated', 'High, stage 2', 'High, stage 2'],
            ['88/58', 'Low', 'Low', 'Low'],
            ['185/95', 'Severe', 'High, stage 2', 'Severe'],
          ],
        },
      },
      {
        h: 'Why your doctor may use 140/90',
        p: [
          'The American chart calls 130/80 high. Many other guidelines, used in India as well, diagnose hypertension from 140/90 in a clinic. A result of 134/84 can therefore be "stage 1" here and "high normal" on your prescription. What counts is the average of several days.',
        ],
      },
    ],
  },
  'blood-sugar-converter': {
    title: 'Blood Sugar Converter: mmol/L to mg/dL',
    steps: [
      'Choose "mg/dL" or "mmol/L" under "My value is in".',
      'Enter the reading from your meter or lab report.',
      'Select "When was it measured?": fasting, 2 hours after a glucose drink or random.',
      'Read the converted value and the range it falls in.',
    ],
    faq: [
      { q: 'How do I convert in my head?', a: 'Divide mg/dL by 18 to get mmol/L, or multiply mmol/L by 18. For example, 126 mg/dL is 7.0 mmol/L.' },
      { q: 'Does the reading 2 hours after lunch count as the OGTT value?', a: 'No. The OGTT is done in a lab after a drink with 75 g of glucose. An ordinary meal has another amount of carbohydrate, so choose "Random, any time of day" for it and use the targets your doctor gave you.' },
    ],
    more: [
      {
        h: 'mmol/L to mg/dL table',
        p: [
          'For readings from a foreign meter or report. Values are rounded to whole mg/dL, and 7.8 mmol/L is usually quoted as 140.',
        ],
        table: {
          head: ['mmol/L', 'mg/dL', 'Where you meet it'],
          rows: [
            ['3.9', '70', 'Lower limit of normal'],
            ['4.0', '72', 'Meter reading before a meal'],
            ['5.0', '90', 'Normal fasting value'],
            ['5.6', '101', 'Start of the prediabetes range, fasting'],
            ['6.0', '108', 'Prediabetes range, fasting'],
            ['7.0', '126', 'Diabetes limit, fasting'],
            ['7.8', '141', 'Prediabetes limit 2 hours after glucose'],
            ['10.0', '180', 'Common upper target after meals in diabetes'],
            ['11.1', '200', 'Diabetes limit 2 hours after glucose'],
            ['15.0', '270', 'High'],
            ['20.0', '360', 'Very high, get medical advice'],
          ],
        },
      },
    ],
  },
  'cholesterol-converter': {
    title: 'Cholesterol Converter: mg/dL to mmol/L',
    steps: [
      'Select "mg/dL" or "mmol/L" under "My report uses", and your sex.',
      'Fill in total cholesterol and HDL.',
      'Add LDL and triglycerides if they are printed. Empty fields are fine.',
      'Read each value in the other unit, and all of them in the "Both units" table.',
    ],
    faq: [
      { q: 'Why is triglyceride conversion different?', a: 'Triglyceride molecules are heavier than cholesterol, so the factor is 88.57 instead of 38.67.' },
      { q: 'Why is my LDL not calculated?', a: 'The formula fails when triglycerides are 400 mg/dL (4.5 mmol/L) or higher, so the page leaves LDL out. Ask the lab for a direct LDL test. It also needs total cholesterol, HDL and triglycerides, all three.' },
      { q: 'Is a high HDL always good?', a: 'Low HDL is a risk factor: under 40 mg/dL for men and under 50 for women. A higher value is usually favourable, but doctors look at LDL and non-HDL first.' },
    ],
    more: [
      {
        h: 'Cholesterol and triglycerides in both units',
        p: [
          'The same number in mg/dL gives a different mmol/L value for the two fats, so check which row of the report you are reading.',
        ],
        table: {
          head: ['mg/dL', 'Cholesterol, mmol/L', 'Triglycerides, mmol/L'],
          rows: [
            ['100', '2.59', '1.13'],
            ['130', '3.36', '1.47'],
            ['160', '4.14', '1.81'],
            ['190', '4.91', '2.15'],
            ['200', '5.17', '2.26'],
            ['240', '6.21', '2.71'],
          ],
        },
      },
      {
        h: 'LDL calculated from a report',
        p: [
          'Total 190, HDL 50 and triglycerides 130 give 190 − 50 − 130 ÷ 5 = 114 mg/dL LDL. Non-HDL is 190 − 50 = 140, and the ratio of total to HDL is 3.8. In mmol/L the last term is triglycerides ÷ 2.2 instead of ÷ 5.',
        ],
      },
    ],
  },
  'hba1c-calculator': {
    title: 'HbA1c to Average Blood Sugar Calculator (eAG)',
    steps: [
      'Under "Convert from" pick HbA1c in % or mmol/mol, or an average glucose.',
      'Type the value from the report or from the memory of your meter.',
      'Read the main result and the same value in all other units.',
      'Find nearby values in "HbA1c to average glucose".',
    ],
    faq: [
      { q: 'Why does my meter average differ from the eAG?', a: 'Meters only see the moments you test, often before meals. HbA1c covers day and night, and conditions such as anaemia can also shift it.' },
      { q: 'At what HbA1c is diabetes diagnosed?', a: 'The American Diabetes Association uses 6.5% or more, normally confirmed by a second test. From 5.7 to 6.4% is called prediabetes. Only a lab test counts for a diagnosis, not a value calculated from a meter.' },
    ],
    more: [
      {
        h: 'HbA1c to average blood sugar chart',
        p: [
          'One more percentage point of HbA1c stands for about 29 mg/dL more on average.',
        ],
        table: {
          head: ['HbA1c', 'mmol/mol', 'Average in mg/dL', 'Average in mmol/L'],
          rows: [
            ['5.0%', '31', '97', '5.4'],
            ['5.7%', '39', '117', '6.5'],
            ['6.0%', '42', '125', '7.0'],
            ['6.5%', '48', '140', '7.8'],
            ['7.0%', '53', '154', '8.6'],
            ['7.5%', '58', '169', '9.4'],
            ['8.0%', '64', '183', '10.2'],
            ['9.0%', '75', '212', '11.7'],
            ['10.0%', '86', '240', '13.3'],
            ['12.0%', '108', '298', '16.5'],
          ],
        },
      },
      {
        h: 'The formula with an example',
        p: [
          'Average glucose in mg/dL = 28.7 × HbA1c − 46.7. For 7% that is 200.9 − 46.7 = 154. In the other direction add 46.7 to your average and divide by 28.7: an average of 140 points to 6.5%. For mmol/L divide the mg/dL figure by 18.',
        ],
      },
    ],
  },
  'alcohol-units-calculator': {
    title: 'Alcohol Units Calculator: Beer, Wine and Pegs',
    steps: [
      'Enter how many you had next to each drink. Set the sample numbers to 0 first.',
      'For another size use "Other drink: size (ml)", "strength (% ABV)" and "how many".',
      'Read "Alcohol units (UK)" and the share of the weekly guideline.',
      'Check "Pure alcohol" and "Calories from alcohol" as well.',
    ],
    faq: [
      { q: 'Can this tell me if I am safe to drive?', a: 'No. Alcohol affects people differently and no calculator can clear you to drive. If you have been drinking, do not drive.' },
      { q: 'How long does alcohol stay in the body?', a: 'The body breaks down roughly one unit an hour, and some people are slower. A quarter of whisky, 7.7 units, can take eight hours or more. Coffee, a cold shower or food afterwards do not speed it up.' },
    ],
    more: [
      {
        h: 'Units and grams of alcohol in common drinks',
        p: [
          'Units = ml × strength in % ÷ 1,000. Indian whisky, rum and vodka are mostly 42.8%.',
        ],
        table: {
          head: ['Drink', 'UK units', 'Alcohol', 'US drinks'],
          rows: [
            ['Beer can, 330 ml, 5%', '1.6', '13 g', '0.9'],
            ['Beer can, 500 ml, 5%', '2.5', '20 g', '1.4'],
            ['Beer bottle, 650 ml, 5%', '3.3', '26 g', '1.8'],
            ['Strong beer, 650 ml, 8%', '5.2', '41 g', '2.9'],
            ['Wine glass, 150 ml, 13%', '1.9', '15 g', '1.1'],
            ['Small peg, 30 ml, 42.8%', '1.3', '10 g', '0.7'],
            ['Large peg, 60 ml, 42.8%', '2.6', '20 g', '1.4'],
            ['Quarter, 180 ml, 42.8%', '7.7', '61 g', '4.3'],
            ['Full bottle, 750 ml, 42.8%', '32.1', '253 g', '18.1'],
          ],
        },
      },
    ],
  },
  'caffeine-half-life': {
    steps: [
      'Enter the caffeine in mg and the time for up to four drinks. The table lists typical amounts.',
      'Set your "Bedtime".',
      'Move "Half-life" if you smoke, are pregnant or know that you react slowly.',
      'Read "Still in your body at bedtime" and "Under 50 mg from".',
    ],
    faq: [
      { q: 'When should I have my last coffee?', a: 'Many sleep researchers suggest at least 6 to 8 hours before bed. Move your last drink earlier in the tool and watch how the bedtime amount changes.' },
      { q: 'How many cups of coffee or chai make 400 mg?', a: 'About four 240 ml cups of filter coffee, or 13 small cups of masala chai at 30 mg each. The limit given in pregnancy is lower, 200 mg a day.' },
    ],
    more: [
      {
        h: 'How much of one coffee is left',
        p: [
          'A 240 ml cup of filter coffee has about 95 mg. This is what remains after some hours for three half-lives.',
        ],
        table: {
          head: ['Hours later', 'Half-life 3 h (smokers)', 'Half-life 5 h (typical)', 'Half-life 7 h (slow)'],
          rows: [
            ['2', '60 mg', '72 mg', '78 mg'],
            ['4', '38 mg', '55 mg', '64 mg'],
            ['6', '24 mg', '41 mg', '52 mg'],
            ['8', '15 mg', '31 mg', '43 mg'],
            ['10', '9 mg', '24 mg', '35 mg'],
            ['12', '6 mg', '18 mg', '29 mg'],
          ],
        },
      },
      {
        h: 'Example: morning coffee and afternoon tea',
        p: [
          '95 mg at 8:00 and 60 mg at 15:00 leave 32 mg at 23:00. Only 12 mg of that comes from the morning cup. The later drink is smaller and still causes most of what is left, so moving it earlier changes more than giving up the first one.',
        ],
      },
    ],
  },
  'calorie-deficit-calculator': {
    steps: [
      'Enter sex, age, height, weight and "Goal weight".',
      'Choose your "Activity level" honestly. One step too high adds more than 200 kcal.',
      'Set the "Daily deficit" with the slider.',
      'Read "Eat about" and "Reach your goal in", then follow the table every four weeks.',
    ],
    faq: [
      { q: 'How big should my deficit be?', a: 'Around 300 to 500 kcal a day suits most adults and leads to roughly 0.3 to 0.5 kg a week. Larger cuts are harder to keep and can cost muscle.' },
      { q: 'Do I have to count calories to be in a deficit?', a: 'No. Smaller portions of rice, roti and oil, fewer sweet drinks and a daily walk create one too. Counting for a week or two helps to see where the calories come from. Your weight trend shows whether it works.' },
    ],
    more: [
      {
        h: 'How long it takes to lose 8 kg',
        p: [
          'A man of 30 years, 170 cm and light activity goes from 80 to 72 kg. The simple rule divides by 7,700 kcal per kg and ignores that a lighter body needs less.',
        ],
        table: {
          head: ['Daily deficit', 'Loss per week at first', 'Simple rule', 'Realistic time'],
          rows: [
            ['250 kcal', '0.23 kg', '36 weeks', '47 weeks'],
            ['300 kcal', '0.27 kg', '30 weeks', '37 weeks'],
            ['400 kcal', '0.36 kg', '22 weeks', '26 weeks'],
            ['500 kcal', '0.45 kg', '18 weeks', '20 weeks'],
            ['750 kcal', '0.68 kg', '12 weeks', '13 weeks'],
          ],
        },
      },
      {
        h: 'When the scale stops moving',
        p: [
          'Salt, a hard workout or the menstrual cycle can hide a kilogram of fat loss behind water for two or three weeks. Compare weekly averages. If those stay flat for a month, enter your present weight again, because your maintenance has dropped.',
        ],
      },
    ],
  },
  'macro-calculator': {
    steps: [
      'Choose "Estimate for me" and fill in your body data, or "I know them" and type "Calories per day".',
      'Pick a "Goal", for example "Lose fat (−20%)".',
      'Select a "Split", or "Custom" with three percentages that add up to 100.',
      'Set "Meals per day" and read the grams per day and per meal.',
    ],
    faq: [
      { q: 'Which macro split is best for losing weight?', a: 'Total calories matter most. A higher protein share helps you stay full and keep muscle, and the best split of carbs and fat is the one you can keep up.' },
      { q: 'Do I have to hit the macros exactly every day?', a: 'No. Within about 10 g for protein and fat is close enough, and the weekly average matters more than one day. If one target has to slip, let it be carbs or fat, since protein affects fullness and muscle most.' },
    ],
    more: [
      {
        h: 'Macros for 2,000 kcal in five splits',
        p: [
          'Protein and carbs have 4 kcal per gram and fat has 9, so the fat column looks small for its share.',
        ],
        table: {
          head: ['Split', 'Protein', 'Carbs', 'Fat'],
          rows: [
            ['Balanced 25/45/30', '125 g', '225 g', '67 g'],
            ['High protein 35/35/30', '175 g', '175 g', '67 g'],
            ['Lower carb 30/25/45', '150 g', '125 g', '100 g'],
            ['Endurance 20/55/25', '100 g', '275 g', '56 g'],
            ['Keto style 25/5/70', '125 g', '25 g', '156 g'],
          ],
        },
      },
      {
        h: 'Grams of a macro are not grams of food',
        p: [
          '100 g of cooked rice holds about 28 g of carbs, because the rest is mostly water. 100 g of paneer has roughly 18 g of protein and also about 20 g of fat. Weigh food raw or cooked, but use the matching line of the food table.',
        ],
      },
    ],
  },
  'protein-calculator': {
    title: 'Protein Calculator: Grams per Day by Weight',
    steps: [
      'Pick "Units" and enter your weight. With a high body weight use your goal weight.',
      'Choose the "Goal" that fits you, including "Age 65 and over" and "Pregnant or breastfeeding".',
      'Set "Meals per day".',
      'Read "Daily protein" and "Per meal", and see the amount as single foods in the table.',
    ],
    faq: [
      { q: 'Can vegetarians reach these numbers?', a: 'Yes, by combining dal, soya, paneer, curd, milk, nuts and whole grains over the day. Soya chunks and paneer are the most protein-dense choices in the table.' },
      { q: 'Do I need protein powder?', a: 'Not if your meals reach the range. A scoop usually has 20 to 25 g, about as much as four eggs or 120 to 140 g of paneer. It is a convenience after training, not something extra your body needs.' },
    ],
    more: [
      {
        h: 'Protein per day by body weight and goal',
        p: [
          'Grams a day, lower and upper end of the range.',
        ],
        table: {
          head: ['Weight', 'General health', 'Regular light exercise', 'Endurance', 'Building muscle or losing fat'],
          rows: [
            ['50 kg', '42–50', '50–70', '60–80', '80–110'],
            ['60 kg', '50–60', '60–84', '72–96', '96–132'],
            ['70 kg', '58–70', '70–98', '84–112', '112–154'],
            ['80 kg', '66–80', '80–112', '96–128', '128–176'],
            ['90 kg', '75–90', '90–126', '108–144', '144–198'],
          ],
        },
      },
      {
        h: 'A vegetarian day with about 75 g',
        p: [
          'Two bowls of dal (11 g), 100 g paneer (18 g), 100 g cooked soya chunks (17 g), one glass of milk (8 g), a 100 g bowl of curd (3.5 g) and six rotis (about 18 g) add up to 75.5 g. Without the soya and paneer the same day has only about 40 g.',
        ],
      },
    ],
  },
  'smoking-cost-calculator': {
    steps: [
      'Choose the "Currency" and enter "Cigarettes per day".',
      'Type the "Price of a pack" you pay and "Cigarettes in a pack", which is often 10 in India.',
      'Add "Years smoked so far" and the "Price rise per year".',
      'Read the yearly cost and go through the table "If you quit today".',
    ],
    faq: [
      { q: 'Where does the 20 minutes per cigarette come from?', a: 'From a 2024 University College London estimate based on long-term British studies. It is an average for smokers as a group, not a prediction for one person.' },
      { q: 'Can I use this for bidis or loose cigarettes?', a: 'Yes. Put the price of a bundle in "Price of a pack" and the number of bidis in it in "Cigarettes in a pack". For loose cigarettes enter the price of one and a pack size of 1. The life expectancy column was studied for cigarettes only.' },
    ],
    more: [
      {
        h: 'Cost of smoking per month and year',
        p: [
          'With a pack of 20 at ₹480, which is ₹24 a cigarette. The last column assumes that prices rise by 5% a year.',
        ],
        table: {
          head: ['Cigarettes a day', 'Per month', 'Per year', 'Saved in 10 years'],
          rows: [
            ['5', '₹3,653', '₹43,830', '₹5,51,289'],
            ['10', '₹7,305', '₹87,660', '₹11,02,578'],
            ['20', '₹14,610', '₹1,75,320', '₹22,05,156'],
          ],
        },
      },
      {
        h: 'What changes after you stop',
        p: [
          'According to the World Health Organization, heart rate and blood pressure fall within 20 minutes. Carbon monoxide in the blood is back to normal after 12 hours, circulation and breathing improve within 2 to 12 weeks, and after one year the added risk of coronary heart disease is about half that of a smoker.',
        ],
      },
    ],
  },
  'water-intake-calculator': {
    title: 'Water Intake Calculator by Weight',
    steps: [
      'Enter "Units", sex and weight.',
      'Type "Exercise per day (minutes)" and choose the "Weather".',
      'For women, set "Pregnancy" if it applies.',
      'Choose the "Glass size" you use and read the number of glasses.',
    ],
    faq: [
      { q: 'Do tea and coffee count?', a: 'Yes. Tea, coffee, milk and buttermilk all add to your fluid intake. Plain water is still the best main choice because it has no sugar.' },
      { q: 'Can you drink too much water?', a: 'Yes. Several litres in a short time can dilute the sodium in the blood, which is dangerous. The kidneys clear roughly one litre an hour, so spread your drinks over the day. After long sweating take some salt too, for example with ORS or nimbu pani.' },
    ],
    more: [
      {
        h: 'How much water to drink by weight',
        p: [
          'Drinks only, with water from food already taken off. The second pair adds 30 minutes of exercise in hot weather.',
        ],
        table: {
          head: ['Weight', 'Mild day', '250 ml glasses', 'Hot day with exercise', '250 ml glasses'],
          rows: [
            ['45 kg', '1.3 L', '5', '1.9 L', '8'],
            ['50 kg', '1.4 L', '6', '2.0 L', '8'],
            ['60 kg', '1.7 L', '7', '2.3 L', '9'],
            ['70 kg', '2.0 L', '8', '2.6 L', '10'],
            ['80 kg', '2.2 L', '9', '2.9 L', '12'],
            ['90 kg', '2.5 L', '10', '3.2 L', '13'],
          ],
        },
      },
    ],
  },
  'breathing-exercise': {
    title: 'Breathing Exercise: Box, 4-7-8 and More',
    faq: [
      { q: 'Which pattern should I start with?', a: 'Try the long exhale pattern, 4 seconds in and 6 seconds out. It has no breath holds and is easy for beginners.' },
      { q: 'How long should I practise?', a: 'Three to five minutes are enough to notice a difference, and a short daily session is easier to keep than a long one now and then. The slider goes from 1 to 20 minutes.' },
      { q: 'Is 4-7-8 breathing good for falling asleep?', a: 'Many people use it in bed because the long exhale is calming. The 7-second hold is hard at first. Stop if you get dizzy and breathe normally.' },
    ],
    more: [
      {
        h: 'Breathing patterns compared',
        p: [
          'Numbers are seconds for breathing in, holding, breathing out and holding again. Most adults breathe 12 to 20 times a minute at rest, so every pattern here is a clear slowdown.',
        ],
        table: {
          head: ['Pattern', 'Rhythm', 'One cycle', 'Breaths a minute', 'Cycles in 3 min'],
          rows: [
            ['Box breathing', '4-4-4-4', '16 s', '3.8', '11'],
            ['Long exhale', '4-0-6-0', '10 s', '6', '18'],
            ['Coherent', '5.5-0-5.5-0', '11 s', '5.5', '16'],
            ['4-7-8', '4-7-8-0', '19 s', '3.2', '9'],
          ],
        },
      },
      {
        h: 'If you feel short of air',
        p: [
          'Then the pattern is too slow for you today. Choose "Custom", set 3 seconds in and 4 out with both holds at 0, and add a second after a few sessions. Let the belly move first and the chest little.',
        ],
      },
    ],
  },
  'eye-break-timer': {
    steps: [
      'Set "Screen time before a break" and "Break length".',
      'Tick "Sound", or "Show a desktop notification" and allow it in the browser.',
      'Press "Start" and go on working in another tab.',
      'When it calls, look into the distance until the countdown ends. "Take a break now" starts one early.',
    ],
    faq: [
      { q: 'Does it work when I am in another tab?', a: 'Yes, as long as the page stays open and the computer is awake. Turn on the notification option to see a message on top of other windows.' },
      { q: 'Does the 20-20-20 rule cure eye strain?', a: 'It eases tiredness from staring at one distance. It does not replace glasses. Headaches, blurred vision or red eyes that last for days are a reason to see an eye doctor.' },
    ],
    more: [
      {
        h: 'How many breaks you take in a working day',
        p: [
          'For 8 hours at the screen with the timer running all the time.',
        ],
        table: {
          head: ['Work time', 'Break length', 'Breaks in 8 hours', 'Total rest'],
          rows: [
            ['20 min', '20 s', '23', 'about 8 min'],
            ['30 min', '30 s', '15', 'about 8 min'],
            ['45 min', '60 s', '10', '10 min'],
            ['60 min', '120 s', '7', '14 min'],
          ],
        },
      },
      {
        h: 'Where to look, and what else helps',
        p: [
          'Twenty feet is about 6 metres, more than most rooms allow. Look out of a window at a tree or a roof, or at the far end of a corridor. Blink fully several times while you do. Put the fan or AC so that it does not blow into your face, and match the brightness of the screen to the room.',
        ],
      },
    ],
  },
  'interval-timer': {
    title: 'Interval Timer: HIIT, Tabata and Boxing',
    faq: [
      { q: 'I hear no beeps. What can I do?', a: 'Turn up the media volume, switch off silent mode on iPhones and check that the Beeps option is ticked. Browsers only allow sound after you press Start.' },
      { q: 'What do the different beeps mean?', a: 'Three short beeps count down the last seconds. A long high beep starts work and a long low one starts rest. You can switch them off with "Beeps" and follow the colours.' },
      { q: 'Does the phone screen stay on during the workout?', a: 'Yes, where the browser allows a page to keep the screen awake. If yours goes dark, raise the screen timeout in the phone settings before you start.' },
    ],
    more: [
      {
        h: 'Total time of each preset',
        p: [
          'All presets start with 10 seconds to get ready. There is no rest after the last round.',
        ],
        table: {
          head: ['Preset', 'Work', 'Rest', 'Rounds', 'Total'],
          rows: [
            ['HIIT 40/20', '40 s', '20 s', '8', '7:50'],
            ['Tabata 20/10', '20 s', '10 s', '8', '4:00'],
            ['Intervals 30/30', '30 s', '30 s', '10', '10:40 with cool down'],
            ['Seven-minute circuit', '30 s', '10 s', '12', '8:00'],
            ['Boxing rounds', '3 min', '1 min', '3', '11:10'],
          ],
        },
      },
      {
        h: 'Choosing work and rest times',
        p: [
          'Beginners do better with rest as long as the work, for example 30 and 30 seconds. Rest that is half the work, like 40/20, is hard after the fifth round. For several exercises in a row, set the rounds to the number of exercises and repeat the block with "Sets".',
        ],
      },
    ],
  },
  'screen-distance-calculator': {
    title: 'TV and Monitor Viewing Distance Calculator',
    steps: [
      'Under "Screen is a" choose monitor or laptop, or TV or projector.',
      'Enter the "Screen size (inches, diagonal)", the "Shape" and the "Horizontal resolution".',
      'Type "My distance now (cm)", measured from eyes to screen.',
      'Read the range and the advice to move closer or back.',
    ],
    faq: [
      { q: 'How far should I sit from a 55-inch TV?', a: 'About 1.7 to 2.3 metres for a 16:9 screen, which fills 40° to 30° of your view.' },
      { q: 'Which TV size fits a sofa 10 feet away?', a: 'The 30 degree guideline leads to about 74 inches at 10 feet, so 75 inch for films. For news and serials a 55 inch is comfortable at that distance too, it only fills less of your view.' },
      { q: 'How far should a 24-inch monitor be?', a: 'Between 50 and 75 cm, about an arm\'s length. If you lean in to read at that distance, make the text larger instead of moving the screen closer.' },
    ],
    more: [
      {
        h: 'TV size and viewing distance in feet',
        p: [
          'For 16:9 screens. Beyond the distance in the last column you no longer see the difference between 4K and a perfect picture. For Full HD double it.',
        ],
        table: {
          head: ['TV size', 'Best distance', 'In metres', '4K pixels vanish beyond'],
          rows: [
            ['32 inch', '3.2 to 4.3 ft', '1.0 to 1.3 m', '0.6 m'],
            ['43 inch', '4.3 to 5.8 ft', '1.3 to 1.8 m', '0.9 m'],
            ['50 inch', '5.0 to 6.8 ft', '1.5 to 2.1 m', '1.0 m'],
            ['55 inch', '5.5 to 7.5 ft', '1.7 to 2.3 m', '1.1 m'],
            ['65 inch', '6.5 to 8.8 ft', '2.0 to 2.7 m', '1.3 m'],
            ['75 inch', '7.5 to 10.2 ft', '2.3 to 3.1 m', '1.5 m'],
          ],
        },
      },
    ],
  },
  'image-convert': {
    title: 'Image Converter: JPG, PNG, WebP, AVIF, HEIC',
    steps: [
      'Drop your pictures, HEIC photos included, or paste one with Ctrl+V.',
      'Choose the "Output format".',
      'Set "Quality" for JPG, WebP or AVIF, and a background colour if the original has clear areas.',
      'Press "Download" for the picture on show or "Download all (ZIP)" for the set.',
    ],
    more: [
      {
        h: 'JPG, PNG, WebP, AVIF, GIF or BMP: which format',
        p: [
          'Converting a JPG to PNG does not bring back lost detail; it only makes the file larger. Go to PNG when you want to edit further without new losses.',
        ],
        table: {
          head: ['Format', 'Compression', 'Transparency', 'Choose it for'],
          rows: [
            ['JPG', 'Lossy', 'No', 'Photos, online forms, email'],
            ['PNG', 'Lossless', 'Yes', 'Logos, screenshots, drawings with text'],
            ['WebP', 'Lossy or lossless', 'Yes', 'Website pictures'],
            ['AVIF', 'Lossy or lossless', 'Yes', 'Very small photos for recent browsers'],
            ['GIF', '256 colours', 'On or off, no soft edges', 'Old chats and simple graphics'],
            ['BMP', 'Usually none', 'No', 'Old Windows programs that open nothing else'],
          ],
        },
      },
    ],
  },
  'image-resize': {
    steps: [
      'Add one or more photos.',
      'Under "Resize by" choose "Size (px)", "Percent" or "Longest side".',
      'Type the size, pick a "Preset", or press one of the "Quick scale" buttons.',
      'Tick "Don\'t enlarge smaller images" for mixed folders and download.',
    ],
    more: [
      {
        h: 'What each setting does to a 4000 × 3000 photo',
        p: [
          'Half the width and height means a quarter of the pixels, which is why resizing shrinks a file so strongly.',
        ],
        table: {
          head: ['Setting', 'Result', 'What happens'],
          rows: [
            ['Percent, 50%', '2000 × 1500', '3 of 12 million pixels are left'],
            ['Longest side, 1920 px', '1920 × 1440', 'Shape kept'],
            ['Size, width 800, ratio kept', '800 × 600', 'Height follows'],
            ['1080 × 1080, fill and crop', '1080 × 1080', '180 px cut off at the left and right'],
            ['1080 × 1080, fit and pad', '1080 × 1080', 'Bars of 135 px above and below'],
            ['1080 × 1080, stretch', '1080 × 1080', 'People look thinner'],
          ],
        },
      },
    ],
  },
  'exif-date-stamper': {
    steps: [
      'Drop the original photos, not copies from a chat app.',
      'Choose the "Date to print" and the "Date format".',
      'Add "Extra text (optional)" such as a place, then set font, colour, size and "Position".',
      'Check a bright and a dark photo, change "Readability" if needed, and download.',
    ],
    faq: [
      { q: 'Why is the date missing or wrong?', a: 'Messaging apps and social networks usually delete the photo data, and the file date then shows when you saved the picture. Use the original file, or choose "My own date".' },
      { q: 'Does the stamp change my original photo?', a: 'No. You download a copy with "-dated" added to its name, and the original stays as it was. The date is drawn into the pixels of that copy and cannot be removed cleanly later.' },
    ],
    more: [
      {
        h: 'Date formats for the same photo',
        p: [
          'Taken on 15 July 2024 at 18:30. Choose a format without room for doubt if the picture is proof of something: 05/07/2024 is July in India and May in the US.',
        ],
        table: {
          head: ['Choice', 'Printed on the photo'],
          rows: [
            ['Film camera', '\'24  7  15'],
            ['Day first', '15/07/2024'],
            ['Month first', '07/15/2024'],
            ['Year first', '2024-07-15'],
            ['Long', '15 July 2024'],
            ['Day first with time', '15/07/2024 18:30'],
          ],
        },
      },
      {
        h: 'If the date is out by hours or a year',
        p: [
          'The stamp prints what the camera clock said. A camera that was never set after a battery change often starts at 1 January, and a phone abroad may have stored the local time there. Correct such pictures with "My own date" one by one, since that setting prints one date on all loaded photos.',
        ],
      },
    ],
  },
  'svg-to-jpg': {
    steps: [
      'Drop one or many SVG files.',
      'Under "Output size" choose "Scale" from 0.5× to 8×, or "Width" and type the pixels.',
      'Pick the "Background color".',
      'Set "Quality" and download the JPG, or all of them as a ZIP.',
    ],
    faq: [
      { q: 'Why is there a background color?', a: 'JPG has no transparency. Empty areas of the SVG are filled with the color you pick, which is white by default. Use SVG to PNG or SVG to WebP to keep them clear.' },
      { q: 'Is JPG a good format for a logo?', a: 'Only when a form or printer asks for it. JPG draws faint smudges around sharp edges and always has a background. Keep the quality at 90% or more for logos, and use SVG or PNG wherever they are accepted.' },
    ],
    more: [
      {
        h: 'Width in pixels for common uses',
        p: [
          'An SVG has no fixed resolution, so choose the pixels for the place where the JPG will go. Print sizes are for 300 dpi.',
        ],
        table: {
          head: ['Use', 'Width to enter'],
          rows: [
            ['A4 print, 210 mm', '2480 px'],
            ['Photo print, 10 cm', '1181 px'],
            ['Visiting card, 90 mm', '1063 px'],
            ['Website picture', '1200 px'],
            ['Email signature logo, shown at 200 px', '400 px'],
          ],
        },
      },
      {
        h: 'When the JPG looks wrong',
        p: [
          'Text in another typeface means the SVG names a font that is not on your device: convert the text to paths in the drawing program first. Missing pictures are linked from another place and are not loaded. A very thin line can turn grey at a small width, so export larger. The largest side the browser can draw is 16,384 px.',
        ],
      },
    ],
  },
  'svg-to-webp': {
    steps: [
      'Add your SVG files.',
      'Choose "Scale" or "Width". The width can be up to 16,000 px.',
      'Leave "Keep transparency" on, or turn it off and choose a background.',
      'Lower "Quality" until the preview suffers, go one step back and download.',
    ],
    faq: [
      { q: 'Should I always convert SVG to WebP for my website?', a: 'No. Simple icons and logos are often smaller and sharper as SVG. Converting pays off for detailed artwork and for places that do not accept SVG uploads.' },
      { q: 'Can every browser show WebP?', a: 'All current versions of Chrome, Edge, Firefox and Safari can. Very old iPhones and some desktop programs cannot, so keep the SVG as your master file.' },
    ],
    more: [
      {
        h: 'SVG, WebP or PNG for a website graphic',
        p: [
          'Compare the size of both files after converting. The smaller one that still looks right wins.',
        ],
        table: {
          head: ['Graphic', 'Better format', 'Reason'],
          rows: [
            ['Icon or simple logo', 'SVG', 'A few hundred bytes and sharp at any zoom'],
            ['Map or drawing with thousands of paths', 'WebP', 'The browser no longer has to draw every path'],
            ['Illustration with blur or texture', 'WebP', 'Such effects are slow in SVG'],
            ['Picture for a marketplace or email', 'PNG or JPG', 'WebP is still refused in places'],
          ],
        },
      },
      {
        h: 'Which width to export',
        p: [
          'A picture shown 600 px wide needs 1200 px on a phone or laptop with a 2x screen. For a banner of 1200 px enter 2400. Going to 3x adds more than twice the pixels and hardly anyone sees the difference.',
        ],
      },
    ],
  },
  'tiff-to-jpg': {
    steps: [
      'Drop your .tif or .tiff files.',
      'Choose JPG or PNG under "Format".',
      'For JPG set the "Quality", and reduce the "Longest side" if a form has a limit.',
      'Press "Convert" and download the pages one by one or as a ZIP.',
    ],
    faq: [
      { q: 'Which TIFF files are not supported?', a: 'Files with fax (CCITT) or JPEG compression inside, 32-bit floating point data and BigTIFF. The tool names the problem; saving the file again with LZW or no compression solves it.' },
      { q: 'Why can I not open a TIFF on my phone?', a: 'Most phone browsers and many gallery apps have no TIFF decoder, because the format was made for printing and scanning. After conversion to JPG the page opens everywhere.' },
    ],
    more: [
      {
        h: 'Why TIFF scans are so large',
        p: [
          'These are the sizes of one A4 page at 300 dpi before any compression. JPG stores the same page in a fraction of that.',
        ],
        table: {
          head: ['Scan mode', 'Uncompressed size'],
          rows: [
            ['Black and white, 1 bit', '1.0 MB'],
            ['Gray, 8 bit', '8.3 MB'],
            ['Colour, 24 bit', '24.9 MB'],
          ],
        },
      },
      {
        h: 'What you get from a file with several pages',
        p: [
          'A TIFF called deed.tif with three pages becomes deed-page-1.jpg, deed-page-2.jpg and deed-page-3.jpg. Pages stored sideways are turned upright if the scanner saved the rotation. For typed text choose PNG, because JPG leaves a light shadow around letters. For photos and stamped papers JPG at 90% is fine.',
        ],
      },
    ],
  },
  'webp-to-gif': {
    steps: [
      'Drop animated or still WebP files.',
      'Choose the "Longest side" and the number of "Colors".',
      'Change "Speed" if the animation should run faster or slower.',
      'Keep "Keep transparency" on for stickers, then press "Convert to GIF".',
    ],
    faq: [
      { q: 'Why was only the first frame converted?', a: 'Reading animation frames needs a browser feature found in current Chrome, Edge and other Chromium browsers. Where it is missing, the tool converts the first frame and tells you so.' },
      { q: 'Can I turn a WhatsApp sticker into a GIF?', a: 'Yes, if you have the sticker as a .webp file. Animated stickers keep their motion in Chrome and Edge. The clear area stays clear, but its soft white edge becomes a hard one.' },
    ],
    more: [
      {
        h: 'How the speed slider works',
        p: [
          'For an animation with 40 ms per frame, which is 25 pictures a second. GIF players slow down anything shorter than 20 ms, so the tool stops there.',
        ],
        table: {
          head: ['Speed', 'Time per frame', 'Pictures a second'],
          rows: [
            ['50%', '80 ms', '12.5'],
            ['100%', '40 ms', '25'],
            ['200%', '20 ms', '50'],
            ['400%', '20 ms', '50, limit reached'],
          ],
        },
      },
      {
        h: 'Making the GIF smaller',
        p: [
          'Reduce the picture before the colours. From 800 to 480 px on the longest side leaves about a third of the pixels in every frame. Then try 128 or 64 colours: cartoons and stickers survive this, while skin and sky start to show bands. Long animations are cut at 600 frames.',
        ],
      },
    ],
  },
  'auto-enhance-image': {
    steps: [
      'Drop a photo or a whole folder.',
      'Compare before and after with the slider over the preview.',
      'Lower "Contrast and brightness" if the result looks too hard, or change "Vibrance" and "Sharpness".',
      'Press "Download", or "Download all (ZIP)" for the set.',
    ],
    faq: [
      { q: 'Can it sharpen a blurry photo or add detail?', a: 'It makes existing edges crisper, but it does not invent detail that the camera did not record. Strong blur cannot be repaired this way.' },
      { q: 'Will it rescue a very dark photo?', a: 'It lifts the middle tones, but only to a natural limit, and noise becomes visible in the shadows. Areas that are pure black or pure white contain no detail to bring back.' },
    ],
    more: [
      {
        h: 'Settings for typical problem photos',
        p: [
          'Start with the automatic result and move only the slider named here.',
        ],
        table: {
          head: ['Photo', 'Change'],
          rows: [
            ['Sunset or candle light', 'Turn "Correct color cast" off, or the warm light is taken away'],
            ['Grey winter or fog shot', '"Contrast and brightness" at 100%'],
            ['Portrait', '"Sharpness" down to 20%, "Vibrance" at 15%'],
            ['Food', '"Vibrance" at 40%'],
            ['Scan of an old print', '"Contrast and brightness" at 100%, "Sharpness" at 20%'],
          ],
        },
      },
      {
        h: 'Why vibrance and not saturation',
        p: [
          'Saturation pushes all colours equally, so a red shirt turns neon before a pale sky changes. Vibrance gives dull colours more and strong ones less. That keeps skin believable. If you want strong colours everywhere, for a poster or a product shot, raise the slider in small steps and stop when the brightest object loses its texture.',
        ],
      },
    ],
  },
  'heart-shape-crop': {
    steps: [
      'Add your photo.',
      'Use "Photo zoom", "Move left / right" and "Move up / down" to place the faces.',
      'Add an "Outline" with its colour if the heart will lie on a busy background.',
      'Keep the output format on PNG and download.',
    ],
    faq: [
      { q: 'Why does my heart have a white background?', a: 'JPG files cannot be transparent. Keep the export format on PNG or WebP, and make sure "Fill the background" is off.' },
      { q: 'How do I put the heart on another picture?', a: 'Download it as PNG and insert it in Canva, Word, PowerPoint or a collage app. Only the heart is visible there, because everything around it is transparent.' },
    ],
    more: [
      {
        h: 'Size of the heart in pixels',
        p: [
          'The file is a square whose side equals the shorter side of your photo. Zooming in uses fewer original pixels, so the heart gets softer.',
        ],
        table: {
          head: ['Photo', 'Heart file', 'Prints sharply at 300 dpi up to'],
          rows: [
            ['1080 × 1350', '1080 × 1080', '9 cm'],
            ['2000 × 3000', '2000 × 2000', '17 cm'],
            ['3000 × 4000', '3000 × 3000', '25 cm'],
          ],
        },
      },
      {
        h: 'Placing two faces',
        p: [
          'The widest part of a heart lies a little more than a quarter of the way down, and the lower half narrows quickly. Put the faces side by side at that height and leave shoulders and hands for the tip. The notch in the middle cuts into tall hair, so move the photo down a little if someone stands in the centre.',
        ],
      },
    ],
  },
  'hexagon-shape-crop': {
    steps: [
      'Drop one or several portraits.',
      'Set "Sides" to 6 and choose the "Rotation".',
      'Adjust the zoom and the position so that eyes are at the same height in all photos.',
      'Add an "Outline" if you like and download as PNG or WebP.',
    ],
    faq: [
      { q: 'Can I crop several team photos the same way?', a: 'Yes. Drop all photos at once, set the shape and use "Download all" to get a ZIP with identical crops.' },
      { q: 'Can I make a round photo with this?', a: 'Twelve sides come close, but the edges stay visible. For a true circle use the Circle Crop tool.' },
    ],
    more: [
      {
        h: 'Sides and rotation for each shape',
        p: [
          'With "Rotation" at 0° one corner always points up. These angles give a flat edge at the top.',
        ],
        table: {
          head: ['Sides', 'Shape', 'Rotation for a flat top'],
          rows: [
            ['3', 'Triangle, tip down', '60°'],
            ['4', 'Square', '45°'],
            ['5', 'Pentagon, tip down', '36°'],
            ['6', 'Hexagon', '30°'],
            ['8', 'Octagon, like a stop sign', '22° or 23°'],
            ['12', 'Twelve-sided coin shape', '15°'],
          ],
        },
      },
      {
        h: 'Building a honeycomb gallery',
        p: [
          'A pointed hexagon that is 400 px high is 346 px wide. Place the next one 346 px to the right. Start the second row 300 px lower and shift it by 173 px, half a width, and the edges meet. Add 10 px to each distance for an even gap.',
        ],
      },
    ],
  },
  'image-frame-stamp': {
    steps: [
      'Add a photo, cropped to the shape you want.',
      'Set "Paper border" and "Perforation size".',
      'Type a "Value or text", choose its "Text position" and the "Ink color".',
      'Decide on "Drop shadow" and download the PNG.',
    ],
    faq: [
      { q: 'Can I use it as real postage?', a: 'No. This is a decorative picture for cards and designs. Mail needs stamps or labels issued by your postal service.' },
      { q: 'Can the text be in Hindi?', a: 'Yes. "Value or text" takes any script your device can show, for example भारत or ५०. Long words are squeezed to fit the width of the stamp.' },
    ],
    more: [
      {
        h: 'How many teeth the stamp gets',
        p: [
          'For a square photo of 1200 px with a 9% border, so 1416 px with the paper. The count is rounded so that the corners match.',
        ],
        table: {
          head: ['Perforation size', 'Teeth on each side', 'Look'],
          rows: [
            ['4%', '30', 'Fine, like a real small stamp'],
            ['6%', '20', 'The default, clear on a phone'],
            ['10%', '12', 'Bold, good for tiny pictures'],
          ],
        },
      },
      {
        h: 'Details that make it look old',
        p: [
          'Use a cream paper colour instead of white and a dark red or green ink. Keep the value short, such as 25 or 50 p, and leave "Thin inner line" on. A photo with faded colours fits better than a bright one, so run it through a sepia filter before you add the frame.',
        ],
      },
    ],
  },
  'image-glitch': {
    steps: [
      'Add a photo.',
      'Raise "Glitch amount" and "Color split" step by step.',
      'Set "Scan lines" and switch "Color blocks" on or off.',
      'Try other numbers under "Variation", then download.',
    ],
    faq: [
      { q: 'How do I get only the red and blue color split?', a: 'Set Glitch amount and Scan lines to 0, then raise Color split.' },
      { q: 'Can I make a moving glitch from this?', a: 'Yes. Download three or four versions with different "Variation" numbers and join them in the GIF Maker at about 100 ms per frame.' },
    ],
    more: [
      {
        h: 'Settings for four glitch looks',
        p: [
          'The numbers are for "Glitch amount", "Color split" and "Scan lines". Change "Variation" until the slices miss the face.',
        ],
        table: {
          head: ['Look', 'Amount', 'Split', 'Scan lines', 'Color blocks'],
          rows: [
            ['Light 3D shift', '0%', '10', '0%', 'Off'],
            ['Old television', '15%', '8', '70%', 'Off'],
            ['Broken signal', '60%', '20', '30%', 'On'],
            ['Album cover', '85%', '40', '10%', 'On'],
          ],
        },
      },
      {
        h: 'Which photos suit it',
        p: [
          'Portraits against a dark or plain wall show the red and blue edges best. A crowded street already has so many edges that the effect gets lost. If the picture is to be posted small, use fewer scan lines, since they turn into a grey veil when the app shrinks it.',
        ],
      },
    ],
  },
  'image-mosaic': {
    steps: [
      'Add your picture.',
      'Choose the "Tile shape" and the number of "Tiles across".',
      'Set "Grout width" and the "Grout color", or tick "Transparent grout".',
      'Raise "Tile color variation" for a handmade look and download.',
    ],
    faq: [
      { q: 'How is this different from pixelating an image?', a: 'Pixelating only makes square blocks. Here you can use hexagons, triangles or dots, add grout and vary the tile colors. To hide faces or private data, use the Pixelate or Redact tool instead.' },
      { q: 'Can I use the result as a pattern for a real mosaic?', a: 'As a rough guide, yes. Set "Tile color variation" to 0, count the tiles across and divide the width of your board by that number to get the tile size. For counted colours use the Cross-Stitch & Bead Pattern Maker.' },
    ],
    more: [
      {
        h: 'How many tiles to use',
        p: [
          'The slider counts tiles across the width. On a photo 1,600 px wide, 56 tiles are about 29 px each.',
        ],
        table: {
          head: ['Tiles across', 'Effect', 'Suits'],
          rows: [
            ['12 to 25', 'Only colour patches', 'Backgrounds, abstract prints'],
            ['40 to 60', 'Shapes are clear, faces roughly', 'Posters seen from a few metres'],
            ['80 to 120', 'Faces are recognisable', 'Portraits'],
            ['160', 'Almost the photo again', 'Large prints'],
          ],
        },
      },
      {
        h: 'Which tile shape to pick',
        p: [
          'Squares look like bathroom tiles or pixel art. Hexagons hide straight lines in the picture and look calmer. Triangles catch diagonal edges such as roofs and mountains. Round dots with dark grout resemble an LED board, above all when the original is a night shot with bright signs.',
        ],
      },
    ],
  },
  'image-noise-remover': {
    steps: [
      'Add the photo and look at a dark area in the preview.',
      'Pick the "Method": smooth grain, remove specks or both.',
      'Set "Strength" and "Radius" until the grain is just gone.',
      'Bring back some texture with "Blend with original" and download.',
    ],
    faq: [
      { q: 'Why does the download take a few seconds?', a: 'Every pixel is compared with its neighbors at full resolution on your own device. Large photos from modern phones contain 12 million pixels or more.' },
      { q: 'Should I remove noise before or after sharpening?', a: 'Before. Sharpening makes every grain stand out, and the filter then has a harder time telling grain from detail. The same goes for enlarging: clean first, enlarge second.' },
    ],
    more: [
      {
        h: 'Settings by type of noise',
        p: [
          'Raise the strength before the radius. A larger radius costs more time and smears fine texture.',
        ],
        table: {
          head: ['Problem', 'Method', 'Setting'],
          rows: [
            ['Coloured grain in a night photo', 'Smooth grain', 'Strength 40 to 60%, radius 2'],
            ['Slight grain in a portrait', 'Smooth grain', 'Strength 25%, blend 30%'],
            ['Dust and dots on a scanned print', 'Remove specks', 'Radius 1 or 2'],
            ['Old newspaper scan', 'Both', 'Strength 30%, radius 2'],
          ],
        },
      },
      {
        h: 'Less noise when you take the photo',
        p: [
          'Noise comes from too little light. Rest the phone against a wall or a glass so that night mode can expose longer, and tap on the main subject to focus. Digital zoom enlarges the grain, so go closer instead. A burst of light from a lamp behind the camera often does more than any filter.',
        ],
      },
    ],
  },
  'image-tilt-shift': {
    steps: [
      'Add a photo taken from above.',
      'Choose "Band" or "Circle" and place it with the two focus sliders.',
      'Set "Sharp area size", "Transition" and, for a band, the "Band angle".',
      'Adjust "Blur strength" and "Color boost", then download.',
    ],
    faq: [
      { q: 'Which photos work best?', a: 'Shots taken from above, such as from a balcony, bridge or drone, with small people, cars or buildings. Place the sharp band over the main subject.' },
      { q: 'Can I use this as portrait mode for a person?', a: 'Only roughly. Choose the circle and place it over the face. A real portrait mode cuts out the person, while this blur also covers the hands and hair outside the circle.' },
    ],
    more: [
      {
        h: 'Starting values for different scenes',
        p: [
          '"Focus up / down" is measured from the top of the picture.',
        ],
        table: {
          head: ['Scene', 'Focus area', 'Sharp area size', 'Blur strength'],
          rows: [
            ['Street from a balcony', 'Band, focus at 60%', '12%', '10'],
            ['Railway or river running diagonally', 'Band, angle 20° to 40°', '15%', '8'],
            ['Stadium or temple tank', 'Circle', '25%', '8'],
            ['Food on a table', 'Band, focus at 55%', '20%', '5'],
          ],
        },
      },
      {
        h: 'Why a tall tower spoils the effect',
        p: [
          'The band blurs by height in the picture, not by real distance. A tower that starts in the sharp band and rises into the blur looks cut in two. Choose a view where everything in the band is about equally far away, or put the tower outside it completely.',
        ],
      },
    ],
  },
  'image-to-coloring-page': {
    steps: [
      'Add a photo with a clear main subject.',
      'Lower or raise "Detail" and choose the "Line thickness".',
      'Clean up with "Smooth small texture" and "Remove specks".',
      'Set "Page" to "A4 page", download the PNG and print it.',
    ],
    faq: [
      { q: 'The page has too many small lines. What should I change?', a: 'Raise "Smooth small texture" and "Remove specks", and lower "Detail". Photos with a plain background and good light give the cleanest pages.' },
      { q: 'Which paper is best for colouring?', a: 'Normal 80 gsm paper is fine for crayons and pencils. For sketch pens or water colours take 120 gsm or more, or the ink shows through on the back.' },
    ],
    more: [
      {
        h: 'Settings by age',
        p: [
          'Print one test page first. Lines look thinner on paper than on the screen.',
        ],
        table: {
          head: ['Age', 'Detail', 'Line thickness', 'Smooth small texture'],
          rows: [
            ['3 to 5 years', '35%', '6', '70%'],
            ['6 to 8 years', '50%', '4', '50%'],
            ['9 to 12 years', '65%', '3', '30%'],
            ['Adults', '85%', '2', '10%'],
          ],
        },
      },
      {
        h: 'Photos that turn into good line art',
        p: [
          'The tool follows differences in brightness, not objects. A dark dog on a light floor gives a clean outline, a green parrot in green leaves does not. Toys, vehicles, flowers and faces lit from the front work well. Remove a busy background first with the background remover.',
        ],
      },
    ],
  },
  'kaleidoscope-image': {
    steps: [
      'Add a photo with strong colours.',
      'Choose the number of "Segments".',
      'Explore with "Source left / right", "Source up / down" and "Zoom".',
      'Fine-tune with "Turn the photo", pick the "Output shape" and download.',
    ],
    faq: [
      { q: 'Why must the number of segments be even?', a: 'Neighboring wedges are mirror images of each other. With an odd number, two wedges would meet without mirroring and leave a visible seam.' },
      { q: 'Can the pattern repeat as a seamless tile?', a: 'Not in general. It is symmetrical around its centre, but the left and right edges only meet when mirrored. Placed side by side with every second copy flipped, the square version joins without a break.' },
    ],
    more: [
      {
        h: 'Segments and the pattern they make',
        p: [
          'Two neighbouring wedges form one mirrored petal, so the number of petals is half the number of segments.',
        ],
        table: {
          head: ['Segments', 'Angle of a wedge', 'Petals'],
          rows: [
            ['4', '90°', '2'],
            ['6', '60°', '3'],
            ['8', '45°', '4'],
            ['12', '30°', '6, like a snowflake'],
            ['16', '22.5°', '8, like a rangoli'],
            ['24', '15°', '12'],
            ['32', '11.25°', '16, fine lace'],
          ],
        },
      },
      {
        h: 'Ideas for using the pattern',
        p: [
          'Take a photo of marigolds or a printed saree, set 16 segments and the circle shape, and you have a mandala for a card. The square shape works as a phone wallpaper. For table mats or cushions export the largest photo you have, because the pattern gets the resolution of the shorter side.',
        ],
      },
    ],
  },
  'star-shape-crop': {
    steps: [
      'Add a photo.',
      'Choose the number of "Points" and the "Point depth".',
      'Turn the star with "Rotation" and place the photo with zoom and the two move sliders.',
      'Set an "Outline" and download the PNG.',
    ],
    faq: [
      { q: 'How do I make a badge or burst shape?', a: 'Set Points to 14 or more and Point depth to about 85%, then add an outline in your brand color.' },
      { q: 'Why are my star corners cut off when printed?', a: 'The points reach the very edge of the square file, and printers trim or cannot print the outermost millimetres. Place the star on a larger page with some space around it.' },
    ],
    more: [
      {
        h: 'Star shapes and their settings',
        p: [
          '"Point depth" is the distance of the inner corners from the centre. Low values make long, thin points.',
        ],
        table: {
          head: ['Shape', 'Points', 'Point depth'],
          rows: [
            ['Sparkle', '4', '25%'],
            ['Star as on many flags', '5', '38%'],
            ['Rounder star for photos', '5', '55%'],
            ['Six-pointed star', '6', '58%'],
            ['Badge', '12', '75%'],
            ['Price burst', '16', '85%'],
          ],
        },
      },
      {
        h: 'Getting a face into a star',
        p: [
          'A thin star leaves little room in the middle: at 38% depth the largest circle inside is only about 40% as wide as the star. Raise the depth to 55 or 60%, zoom so that the face fills the centre and let hair and shoulders run into the points.',
        ],
      },
    ],
  },
  'whiteboard-cleaner': {
    steps: [
      'Add the photo of the board, flip chart or notebook page.',
      'Choose "Color", "Gray" or "Black & white" under "Result".',
      'Raise "Background cleaning" until the grey smudges are gone.',
      'Set "Ink darkness" and "Marker color boost", then download.',
    ],
    faq: [
      { q: 'Can it clean a blackboard photo?', a: 'It expects dark writing on a light surface. For a blackboard, run the photo through the Invert Image tool first and then clean the result.' },
      { q: 'Can I turn several board photos into one PDF?', a: 'Yes, in two steps. Clean all photos here, download the ZIP, and add the files to the JPG to PDF tool in the right order.' },
    ],
    more: [
      {
        h: 'Which result to choose',
        p: [
          'If faint strokes vanish, lower "Background cleaning" before you darken the ink.',
        ],
        table: {
          head: ['Result', 'Good for', 'File'],
          rows: [
            ['Color', 'Boards with red, blue and green markers', 'Largest'],
            ['Gray', 'Pencil notes and shaded sketches', 'Medium'],
            ['Black & white', 'Text to print or to send by email', 'Smallest as PNG'],
          ],
        },
      },
      {
        h: 'Taking the photo',
        p: [
          'Stand a little to the side, so that the lamp or window does not mirror in the board, and switch the flash off. Fill the frame with the board and hold the phone level. A crooked photo should be straightened first with a perspective tool, because this page only repairs light and colour.',
        ],
      },
    ],
  },
  'color-replace-image': {
    steps: [
      'Add the picture and click the colour you want to change. It appears in "Color to replace".',
      'Choose the "New color", or tick "Make it transparent instead".',
      'Adjust "Tolerance" and "Soft edge" until only the right area changes.',
      'Pick the format and download.',
    ],
    faq: [
      { q: 'Other parts of the picture change too. How do I avoid that?', a: 'Lower the tolerance and the soft edge. The tool matches color across the whole picture, so objects with the same color change together.' },
      { q: 'Can I change two colours in one picture?', a: 'Yes, one after the other. Download the first result as PNG, load it again and click the second colour. PNG avoids new compression marks between the two rounds.' },
    ],
    more: [
      {
        h: 'Tolerance settings to start with',
        p: [
          'The default is 12%. Move in small steps and watch the edges of the object.',
        ],
        table: {
          head: ['Picture', 'Tolerance', 'Keep light and shadow'],
          rows: [
            ['Flat logo or icon', '3 to 8%', 'Off'],
            ['Logo saved as JPG', '10 to 15%', 'Off'],
            ['Car, wall or shirt in even light', '15 to 25%', 'On'],
            ['Fabric with deep folds', '25 to 35%', 'On'],
          ],
        },
      },
      {
        h: 'Colours that are hard to change',
        p: [
          'White, grey and black carry no hue. Clicking a white shirt also selects paper, clouds and teeth. With shading on, the spot you click gets exactly the new colour, and lighter or darker spots keep their distance from it. So click a middle tone, not a highlight or a deep fold. Skin is close to orange and wood, which makes them change together.',
        ],
      },
    ],
  },
  'image-color-picker': {
    steps: [
      'Drop a picture, or paste a screenshot with Ctrl+V.',
      'Move the pointer and watch the "Zoom lens" to hit the right pixel.',
      'Click to copy the HEX code and add it to "Picked colors".',
      'For grainy photos raise the "Sample size", and use "Copy all" for the whole palette.',
    ],
    faq: [
      { q: 'Why do neighboring pixels have slightly different colors?', a: 'JPG compression and camera noise change colors a little from pixel to pixel. Choose a 5 × 5 or 11 × 11 sample to get the average of an area.' },
      { q: 'How do I find the colour of a website or an app?', a: 'Take a screenshot, paste it here and click the spot. Colours can be off by a point or two if the display uses a night mode or a colour profile, so switch night mode off first.' },
    ],
    more: [
      {
        h: 'How HEX, RGB and HSL belong together',
        p: [
          'A HEX code is three pairs of digits for red, green and blue. In #1F6FEB the pair 1F means 1 × 16 + 15 = 31, so the RGB value starts with 31. HSL describes the same colour as an angle on the colour circle plus saturation and lightness.',
        ],
        table: {
          head: ['Colour', 'HEX', 'RGB', 'HSL'],
          rows: [
            ['Blue', '#1F6FEB', '31, 111, 235', '216°, 84%, 52%'],
            ['Orange', '#FF8A1F', '255, 138, 31', '29°, 100%, 56%'],
            ['Green', '#15803D', '21, 128, 61', '142°, 72%, 29%'],
            ['Red orange', '#E4572E', '228, 87, 46', '14°, 77%, 54%'],
          ],
        },
      },
    ],
  },
  'image-curves': {
    steps: [
      'Add a photo and pick a preset, or start from the straight line.',
      'Click the curve to add a point and drag it. Double-click a point to remove it.',
      'Switch from RGB to Red, Green or Blue to shift the colours.',
      'Choose the format under "Export" and press "Download".',
    ],
    faq: [
      { q: 'What does each channel do?', a: 'Raising red, green or blue adds that color; lowering it adds the opposite: cyan, magenta or yellow. Lifting blue in the shadows and lowering it in the highlights gives a classic film look.' },
      { q: 'When should I use curves and not levels?', a: 'Levels move three points: black, middle and white. Curves let you change one range, for example only the dark hair in a portrait, and leave the rest alone. If the whole photo is just dull, levels are quicker.' },
    ],
    more: [
      {
        h: 'What the presets do to a mid grey',
        p: [
          'Mid grey has the value 128 of 255. A curve point is written as input and output.',
        ],
        table: {
          head: ['Preset', 'Main points', 'Effect'],
          rows: [
            ['Contrast', '64 to 48, 192 to 210', 'Shadows darker, highlights lighter'],
            ['Brighten', '110 to 150', 'Middle tones up, black and white stay'],
            ['Darken', '145 to 105', 'Middle tones down'],
            ['Matte fade', '0 to 38, 255 to 240', 'Black turns grey, white turns soft'],
            ['Warm', 'Red 128 to 144, blue 128 to 112', 'Golden light'],
            ['Negative', '0 to 255, 255 to 0', 'Everything reversed'],
          ],
        },
      },
      {
        h: 'Reading the line',
        p: [
          'A steep part of the curve adds contrast there, a flat part removes it. If the line touches the top before the right edge, light areas burn out to pure white. A curve that falls at any place reverses tones and looks solarised.',
        ],
      },
    ],
  },
  'image-levels': {
    steps: [
      'Add a photo and look at the graph.',
      'Press "Auto levels", or drag "Black point" and "White point" to the ends of the hill.',
      'Set "Midtones (gamma)" above 1 to brighten and below 1 to darken.',
      'Work on single colours with Red, Green and Blue, then download.',
    ],
    faq: [
      { q: 'What is the difference between the two auto buttons?', a: '"Auto levels" stretches all colors together and keeps the mood of the light. "Auto per channel" stretches red, green and blue separately, which also removes many color casts.' },
      { q: 'What are output black and output white for?', a: 'They limit how dark or light the result may get. For a photo behind text set "Output black" to about 120, and the picture turns pale enough to read over. For newspaper print, slightly raised blacks keep detail from filling with ink.' },
    ],
    more: [
      {
        h: 'What the gamma slider does to brightness',
        p: [
          'Output values for a dark, a middle and a light tone. Black (0) and white (255) never move.',
        ],
        table: {
          head: ['Gamma', 'Dark tone 64', 'Middle tone 128', 'Light tone 192'],
          rows: [
            ['0.50', '16', '64', '145'],
            ['0.80', '45', '108', '179'],
            ['1.00', '64', '128', '192'],
            ['1.20', '81', '144', '201'],
            ['1.50', '101', '161', '211'],
            ['2.00', '128', '181', '221'],
          ],
        },
      },
      {
        h: 'Reading the histogram',
        p: [
          'The left end shows black, the right end white. A hill that stops at 200 means that nothing in the photo is brighter than light grey, so set the white point to 200. A tall bar pressed against one edge means that detail was lost when the photo was taken, and moving the points further makes it worse.',
        ],
      },
    ],
  },
  'image-red-eye-remover': {
    faq: [
      { q: 'Does it work on pets?', a: 'Only when the reflection is red. Eyes that glow green, yellow or white are not detected as red; use the Replace Color tool for those.' },
      { q: 'Do I have to zoom in to hit the eyes?', a: 'No. The circle under the pointer shows what will be changed. On a phone tap the pupil, look at the result and press "Undo" if you missed.' },
    ],
    more: [
      {
        h: 'If a click changes too little or too much',
        p: [
          'The circle must cover the whole pupil. Its size is a percentage of the photo width, so a group photo needs a much smaller brush than a portrait.',
        ],
        table: {
          head: ['What you see', 'What to change'],
          rows: [
            ['A red ring is left', 'Larger "Brush size", or click once more'],
            ['Pink rest in the middle', '"Red sensitivity" up to 75% or more'],
            ['Eyelid or skin loses colour', 'Smaller brush, "Red sensitivity" down'],
            ['Pupil looks flat grey', '"Darken pupil" up to 50%'],
            ['Pupil looks like a black hole', '"Darken pupil" down to 20%'],
          ],
        },
      },
      {
        h: 'Avoiding red eyes next time',
        p: [
          'The flash sits close to the lens and lights the blood-rich back of a wide open eye. Switch on more room light, let people look slightly past the camera, or use night mode without flash. A lamp behind the photographer makes the pupils smaller, and less red light comes back.',
        ],
      },
    ],
  },
  'transparent-background-checker': {
    steps: [
      'Drop one or several PNG, WebP, AVIF, GIF or SVG files.',
      'Read the badge and the sentence next to the file name.',
      'Compare "Fully transparent" with "Semi-transparent".',
      'Switch between white, black, pink and "Alpha map" to inspect the edges.',
    ],
    faq: [
      { q: 'What does the alpha map show?', a: 'Red is fully transparent, green is solid, and yellow is partly transparent. Yellow should appear only as a thin line along edges; large yellow areas mean the background was not removed cleanly.' },
      { q: 'Why does my transparent PNG turn white or black in WhatsApp?', a: 'WhatsApp turns pictures sent as photos into JPG, which has no transparency. Send the PNG as a document and it arrives unchanged.' },
    ],
    more: [
      {
        h: 'What the verdicts mean',
        p: [
          'The check looks at every pixel and at the four corners.',
        ],
        table: {
          head: ['Badge', 'Finding', 'What to do'],
          rows: [
            ['Transparent', 'All four corners are clear', 'Use the file as it is'],
            ['Partly transparent', 'Some clear pixels, but not all corners', 'Look for a frame or a leftover background'],
            ['Opaque', 'Every pixel is solid', 'Remove the background first'],
            ['Opaque, checkerboard found', 'The grey squares are part of the picture', 'Search for the original PNG'],
          ],
        },
      },
      {
        h: 'Halos and empty borders',
        p: [
          'Look at the black and the pink preview. A light rim around hair or letters comes from an object that was cut out of a white background. "Visible area" tells you how much of the canvas is really used: 400 × 380 of 1000 × 1000 px means wide empty borders that make a logo look tiny on a website.',
        ],
      },
    ],
  },
  'white-balance-fixer': {
    steps: [
      'Add the photo. The automatic grey balance is applied at once.',
      'Click something that was white or grey in reality, or choose another "Method".',
      'Reduce "Correction strength" if the result looks cold.',
      'Fine-tune "Temperature" and "Tint", then download.',
    ],
    faq: [
      { q: 'Which spot should I click?', a: 'Choose a light gray or white object that is lit like your subject and not blown out to pure white. Skin, wood and colored walls are not neutral and will shift the colors.' },
      { q: 'Why does the automatic mode fail with a green lawn?', a: 'It assumes that all colours together average to grey. A picture full of grass, sea or one bright wall breaks this rule and is pushed to the opposite colour. Click a neutral spot in such photos.' },
    ],
    more: [
      {
        h: 'Light sources and the tint they leave',
        p: [
          'Colour temperature is given in kelvin. Low numbers look orange, high numbers blue.',
        ],
        table: {
          head: ['Light', 'About', 'Tint in the photo', '"Temperature" slider'],
          rows: [
            ['Candle, diya', '1,900 K', 'Strong orange', 'To the left'],
            ['Warm bulb', '2,700 K', 'Yellow', 'To the left'],
            ['Cool white tube light', '4,000 K', 'Slightly green', '"Tint" to the right'],
            ['Midday sun', '5,500 K', 'Neutral', 'Leave it'],
            ['Open shade', '7,500 K', 'Blue', 'To the right'],
          ],
        },
      },
      {
        h: 'When not to correct',
        p: [
          'Sunset, festival lights and a stage lose their mood when they become neutral. Set "Correction strength" to 40 or 50% there. With two kinds of light in one room, balance the face and let the background keep its tint. Product photos are the opposite case: there the colour must match the real item.',
        ],
      },
    ],
  },
  'banner-maker': {
    steps: [
      'Choose the "Size", or "Custom size" with width and height up to 8000 px.',
      'Type "Headline", "Second line" and "Button text". Empty fields are left out.',
      'Set colours, gradient and "Decoration", or add a background photo with "Color over photo".',
      'Save it with "PNG" or "JPG".',
    ],
    faq: [
      { q: 'Is the resolution high enough for printing?', a: 'The largest canvas is 8000 px per side. For a printed banner seen from a few steps away, 100 px per inch is usually fine, so 8000 px covers about 80 inches.' },
      { q: 'Which size do I need for a flex banner in a shop?', a: 'Use the shape of the board. For 6 × 2 feet that is 3:1, so the print size of 3000 × 1000 px fits, or 6000 × 2000 px as custom size for a sharper look. Ask the printer whether he wants JPG or PDF and how much edge he folds over.' },
    ],
    more: [
      {
        h: 'Banner sizes and where they are used',
        p: [
          'All of these are in the "Size" list.',
        ],
        table: {
          head: ['Banner', 'Size in px', 'Shape'],
          rows: [
            ['Website header', '1920 × 600', 'Wide'],
            ['Link preview for WhatsApp and Facebook', '1200 × 628', 'About 1.9:1'],
            ['Email header', '1200 × 400', '3:1'],
            ['Ad leaderboard', '728 × 90', 'Very flat'],
            ['Ad billboard', '970 × 250', 'Flat'],
            ['Ad rectangle', '300 × 250', 'Almost square'],
            ['Ad skyscraper', '160 × 600', 'Tall and narrow'],
            ['Print banner', '3000 × 1000', '3:1'],
          ],
        },
      },
      {
        h: 'How much text fits',
        p: [
          'A leaderboard has room for five or six words and a button. Drop the second line there. On a header keep the headline under eight words, because phones show it at a quarter of its size. For the small rectangle use one short offer, a price or a date, and let the button do the rest.',
        ],
      },
    ],
  },
  'before-after-image': {
    steps: [
      'Choose the "before" and the "after" photo, or drop both at once.',
      'Pick the "Layout" and, for a split, the "Split position".',
      'Edit the two labels and set the divider width and colour.',
      'Press "Swap photos" if they are the wrong way round, then save with "JPG" or "PNG".',
    ],
    faq: [
      { q: 'How do I make the two photos match?', a: 'Take both from the same position and distance, with the same zoom. For split layouts even a small shift is visible, so use a tripod or mark where you stood.' },
      { q: 'Which layout works on Instagram?', a: 'For a square or portrait post use "Side by side" with two upright photos. "One above the other" suits stories, because two wide pictures together come close to the tall format.' },
    ],
    more: [
      {
        h: 'Which layout suits which pair',
        p: [
          'The first photo decides the shape. The file is as wide as you set under "Output width".',
        ],
        table: {
          head: ['Layout', 'Best for', 'Two photos of 4:3 at 1600 px give'],
          rows: [
            ['Side by side', 'Portrait photos, weight loss, make-up', '1600 × 597'],
            ['One above the other', 'Wide rooms, phone screens', '1600 × 2408'],
            ['Split in one picture', 'Photo edits, wall paint', '1600 × 1200'],
            ['Diagonal split', 'Posters, thumbnails', '1600 × 1200'],
          ],
        },
      },
      {
        h: 'Keep the comparison fair',
        p: [
          'Use the same light, the same pose and no filter on either side. Advertising rules in many countries treat an edited "after" picture as misleading, above all for skin, hair and weight. Write the time between the photos into the second label, for example "After 6 weeks".',
        ],
      },
    ],
  },
  'instagram-highlight-cover': {
    steps: [
      'Under "Content" choose "Icon", or "Text or emoji".',
      'Set the background, the icon colour, "Size" and "Icon line width". A photo is optional.',
      'Select several icons in "Matching set".',
      'Press "Download set (ZIP)", or save one cover with "PNG".',
    ],
    faq: [
      { q: 'How do I use the cover on my profile?', a: 'In the Instagram app, hold the highlight on your profile, choose Edit highlight, then Edit cover, and pick the image from your gallery. You do not have to post it as a story first. Menu names can change between app versions.' },
      { q: 'Will followers see the cover as a new story?', a: 'Not if you pick it from the gallery through "Edit cover". It then only replaces the round picture on your profile. Posting it as a story first shows it to everyone for 24 hours.' },
    ],
    more: [
      {
        h: 'Cover size and the safe circle',
        p: [
          'The profile shows a round cut from the middle, about as wide as the picture. On a story-size cover that leaves 420 px above and below that nobody sees. The design here stays inside the visible part.',
        ],
        table: {
          head: ['Setting', 'Size', 'When to use it'],
          rows: [
            ['Story', '1080 × 1920', 'To post it as a story first'],
            ['Square', '1080 × 1080', 'To choose it straight from the gallery'],
          ],
        },
      },
      {
        h: 'A set that looks like one family',
        p: [
          'Choose one line width and one size for all icons, and change only the background shade. Common groups are menu, reviews, offers, FAQ and contact for a shop, or travel, food, family and fitness for a personal page. Long names under the circle are cut off, so keep them to one short word.',
        ],
      },
    ],
  },
  'quote-image-maker': {
    steps: [
      'Type the "Quote" and the "Author".',
      'Choose a "Size", a "Font" and the "Alignment".',
      'Set the colours, a "Frame" and the "Large quotation mark", and add a photo if you like.',
      'Save with "PNG" for sharp text or "JPG" for a smaller file.',
    ],
    faq: [
      { q: 'Can I write in Hindi or other scripts?', a: 'Yes. The picture uses the fonts installed on your device, so any script you can read in the browser will also appear in the image.' },
      { q: 'May I post a quote by a famous person?', a: 'Short quotes with the name of the author are widely shared, but check the source, since many online quotes are wrongly attributed. Song lyrics and longer passages are usually protected by copyright.' },
    ],
    more: [
      {
        h: 'Sizes and how long the quote can be',
        p: [
          'The text shrinks to fit, but a quote is only read when the letters stay large.',
        ],
        table: {
          head: ['Size', 'Pixels', 'Comfortable length'],
          rows: [
            ['Square post', '1080 × 1080', 'up to 30 words'],
            ['Portrait post', '1080 × 1350', 'up to 40 words'],
            ['Story or status', '1080 × 1920', 'up to 50 words'],
            ['Wide, for slides and X', '1600 × 900', 'up to 25 words'],
            ['A4 print at 200 dpi', '1654 × 2339', 'up to 80 words'],
          ],
        },
      },
      {
        h: 'Contrast on a photo',
        p: [
          'Set "Color over photo" to 60% or more when the picture has bright and dark areas behind the words. Half close your eyes: if the text disappears, the contrast is too low. Leave the lower 15% of a story empty, since the reply bar covers it.',
        ],
      },
    ],
  },
  'image-puzzle-maker': {
    steps: [
      'Add a photo and choose "Pieces across" and "Pieces down".',
      'Adjust "Tab size", "Line width" and "Line color".',
      'Try other cuts with "Cut variation".',
      'Press "PDF (A4)" to print it, or "Loose pieces (ZIP)" for single PNG files.',
    ],
    faq: [
      { q: 'How many pieces should I choose?', a: 'As a rough guide, start with 6 to 24 pieces for ages 3 to 5 and 24 to 60 for ages 5 to 8, then more for older children. On an A4 sheet, more than about 100 pieces are hard to cut by hand.' },
      { q: 'Does every puzzle get the same cut?', a: 'Only if you keep the settings. The same number under "Cut variation" gives the same pieces, so two photos with one setting have interchangeable shapes. Change the number for each child.' },
    ],
    more: [
      {
        h: 'Piece size on an A4 print',
        p: [
          'For a landscape photo in 3:2 shape, printed 277 × 185 mm with 10 mm margins.',
        ],
        table: {
          head: ['Across × down', 'Pieces', 'Size of a piece'],
          rows: [
            ['4 × 3', '12', '69 × 62 mm'],
            ['6 × 4', '24', '46 × 46 mm'],
            ['8 × 6', '48', '35 × 31 mm'],
            ['10 × 7', '70', '28 × 26 mm'],
            ['12 × 8', '96', '23 × 23 mm'],
          ],
        },
      },
      {
        h: 'Cutting pieces that hold together',
        p: [
          'Glue the print on 2 mm card and press it under books overnight. Cut the long lines from edge to edge first with a sharp craft knife, then divide the strips. A larger "Tab size" gives a firmer hold but is harder to cut. For a clean picture print "Cut lines only (no picture)" and glue it on the back.',
        ],
      },
    ],
  },
  'canada-visa-photo-maker': {
    faq: [
      { q: 'Is this the right size for a Canadian passport or PR card?', a: 'No. Canadian passport and permanent resident photos are 50 × 70 mm. This tool is for temporary resident visas.' },
      { q: 'What happens if the photo does not meet the rules?', a: 'IRCC then asks you for a new photo and does not go on with the application until it arrives. That costs weeks, so measure the head height before you upload. For a paper application read the specification sheet on the IRCC page for the number of prints.' },
    ],
    more: [
      {
        h: 'Canada visa photo requirements',
        p: [
          'The values follow the IRCC visa photo page. The pixel and KB limits come from IRCC pages for other online applications.',
        ],
        table: {
          head: ['Point', 'Requirement'],
          rows: [
            ['Print size', 'at least 35 × 45 mm'],
            ['Head, chin to crown', '31 to 36 mm'],
            ['Digital size here', '840 × 1080 px'],
            ['Smallest digital size', '420 × 540 px'],
            ['File size here', '60 to 240 KB, JPG'],
            ['Age of the photo', 'not older than 6 months'],
            ['Background', 'plain white or light'],
          ],
        },
      },
      {
        h: 'How the head height is checked',
        p: [
          'On the 1080 px high picture 31 mm is 744 px and 36 mm is 864 px. Set chin and crown on the two dashed lines and you are inside. The crown is the top of the skull, not the top of the hair or turban.',
        ],
      },
    ],
  },
  'ctet-photo-signature-resizer': {
    faq: [
      { q: 'Can I reuse my UGC NET photo for CTET?', a: 'Only if it is 100 KB or less. Drop it here and the tool will re-save it inside the CTET limit.' },
      { q: 'Which background should the CTET photo have?', a: 'Use a plain white or very light one. The check on the photo tab warns you when the wall behind you is too dark, and "Replace plain background" can turn an even wall white.' },
    ],
    more: [
      {
        h: 'CTET photo and signature size',
        p: [
          'From the CTET September 2026 information bulletin of the CBSE. Only JPG or JPEG files are accepted.',
        ],
        table: {
          head: ['File', 'Size in cm', 'Pixels at 300 DPI', 'File size'],
          rows: [
            ['Photo', '3.5 × 4.5', '413 × 531', '10 to 100 KB'],
            ['Signature', '3.5 × 1.5', '413 × 177', '3 to 30 KB'],
          ],
        },
      },
      {
        h: 'Why CTET uploads are refused',
        p: [
          'Three causes come up most: the file is a PNG or PDF, the photo is over 100 KB because it was made for another exam, or the photo and the signature were swapped. A renamed file does not help. A picture called photo.jpg that is really a PNG still fails, while the files from this page are true JPGs.',
        ],
      },
    ],
  },
  'cuet-photo-signature-resizer': {
    faq: [
      { q: 'Is the CUET signature limit 30 KB or 50 KB?', a: 'The CUET UG 2026 bulletin says 10–50 KB, while guides to earlier cycles said 4–30 KB. A file between 10 and 30 KB satisfies both.' },
      { q: 'Is the CUET PG photo size the same as CUET UG?', a: 'We have not checked the PG bulletin. NTA often uses the same limits for both, but read the PG page and change "Min KB" and "Max KB" if they differ.' },
    ],
    more: [
      {
        h: 'CUET photo and signature size in KB and pixels',
        p: [
          'The KB limits are in the CUET UG 2026 bulletin. It gives no size in cm, so the usual NTA shapes are used.',
        ],
        table: {
          head: ['File', 'Shape', 'Pixels at 300 DPI', 'File size'],
          rows: [
            ['Photo', '3.5 × 4.5 cm', '413 × 531', '10 to 200 KB'],
            ['Signature', '3.5 × 1.5 cm', '413 × 177', '10 to 50 KB'],
          ],
        },
      },
      {
        h: 'Before you upload',
        p: [
          'Use the same photo for every step of CUET and for the admission forms of the universities after it, and keep some prints of it for counselling. NTA asks for about 80% face, both ears visible and a white background. Sign in running letters, the way you will sign in the exam hall.',
        ],
      },
    ],
  },
  'gate-photo-signature-resizer': {
    faq: [
      { q: 'What signature shape does GATE accept?', a: 'The GATE 2027 page asks for a signature 2.75 to 3.75 times as wide as it is tall, between 250 × 80 and 580 × 180 pixels.' },
      { q: 'Which pen should I use for the GATE signature?', a: 'Black or dark blue ink on plain white paper. Sign fairly large, because the signature should fill 70 to 80% of the picture, and photograph it in daylight without a shadow of your hand.' },
    ],
    more: [
      {
        h: 'GATE 2027 photo and signature limits',
        p: [
          'Taken from the photograph and signature page of GATE 2027, IIT Madras.',
        ],
        table: {
          head: ['Rule', 'Photo', 'Signature'],
          rows: [
            ['Smallest', '200 × 260 px', '250 × 80 px'],
            ['Largest', '530 × 690 px', '580 × 180 px'],
            ['Width ÷ height', '0.66 to 0.89', '2.75 to 3.75'],
            ['File size', '5 to 600 KB', '3 to 300 KB'],
            ['Preset here', '480 × 620 px (0.77)', '560 × 170 px (3.29)'],
            ['Coverage', 'Face 60 to 70%', 'Ink 70 to 80%'],
          ],
        },
      },
      {
        h: 'Pixels inside the range can still fail',
        p: [
          'A photo of 500 × 520 px lies between the limits, but its ratio is 0.96 and the form refuses it. The same happens to a signature of 400 × 170 px with a ratio of 2.35. That is why the check list below the result has a separate line for the shape.',
        ],
      },
    ],
  },
  'ibps-photo-signature-resizer': {
    faq: [
      { q: 'My 140 × 60 signature is under 10 KB. What happens?', a: 'A picture that small often is, even at top quality. The tool then adds an invisible JPEG comment so the file reaches the 10 KB minimum without changing the picture.' },
      { q: 'Is this the right tool for IBPS RRB?', a: 'Yes. IBPS RRB recruits for regional rural banks and uses the IBPS form. The railway boards are also called RRB, but their forms have other limits and their own resizer here.' },
    ],
    more: [
      {
        h: 'IBPS photo, signature, thumb and declaration size',
        p: [
          'These limits match the scanning guidelines in the 2026 PO/MT and Clerk notifications.',
        ],
        table: {
          head: ['File', 'Pixels', 'File size'],
          rows: [
            ['Photo', '200 × 230', '20 to 50 KB'],
            ['Signature', '140 × 60', '10 to 20 KB'],
            ['Left thumb impression', '240 × 240', '20 to 50 KB'],
            ['Handwritten declaration', '800 × 400', '50 to 100 KB'],
          ],
        },
      },
      {
        h: 'Mistakes that lead to rejection',
        p: [
          'A signature in capital letters is normally not accepted. The declaration must be in your own handwriting and in English, not typed and not written by someone else. Write it across the paper in four or five lines, because the picture is twice as wide as it is high. The same form also takes a live photo with your webcam.',
        ],
      },
    ],
  },
  'jee-photo-signature-resizer': {
    faq: [
      { q: 'How much of the photo should my face cover?', a: 'NTA asks for about 80% face coverage with ears visible on a white background, so crop close to the head and shoulders.' },
      { q: 'Can I use the same files for JEE Advanced?', a: 'Do not count on it. JEE Advanced has its own registration form, run by the IIT that organises it that year, with its own limits. Enter them by hand when the form opens.' },
    ],
    more: [
      {
        h: 'JEE Main photo and signature size',
        p: [
          'The KB limits stand in the JEE (Main) 2027 bulletin. It names no size in cm, so the table shows the common shapes.',
        ],
        table: {
          head: ['File', 'Shape', 'Pixels at 300 DPI', 'File size'],
          rows: [
            ['Photo', '3.5 × 4.5 cm', '413 × 531', '10 to 200 KB'],
            ['Signature', '3.5 × 1.5 cm', '413 × 177', '10 to 100 KB'],
          ],
        },
      },
      {
        h: 'One signature file for several exams',
        p: [
          'NTA has used different signature limits: up to 30 KB in older cycles, 50 KB for CUET and UGC NET and 100 KB for JEE Main. Set "Max KB" to 30 and the file fits all of them, since the minimum is 10 KB. At 413 × 177 px a clean signature stays sharp at that size.',
        ],
      },
    ],
  },
  'nda-photo-signature-resizer': {
    faq: [
      { q: 'Is the NDA photo size different from UPSC CSE?', a: 'Both use the UPSC application portal, so the same limits are used here. The notification for your NDA cycle is the final word.' },
      { q: 'May I wear uniform or a cap in the NDA photo?', a: 'A plain shirt and a bare head are the safe choice, because the photo must match the live picture taken in the form. For a head covering you wear every day, read the photo rules in your notice first.' },
    ],
    more: [
      {
        h: 'NDA photo and signature size (UPSC portal)',
        p: [
          'As exam guides quote the NDA and NA (II) 2026 notice. The notice itself could not be opened for a check.',
        ],
        table: {
          head: ['File', 'Pixels', 'File size'],
          rows: [
            ['Photo', 'No fixed size, 700 × 900 here', '20 to 200 KB'],
            ['Signature', '350 × 350 to 500 × 500, 450 × 500 here', '20 to 100 KB'],
          ],
        },
      },
      {
        h: 'How to sign three times in one image',
        p: [
          'Take a plain white sheet and sign three times, one below the other, with about a finger of space between them. Photograph all three together from above. The frame is almost square, so three wide signatures fit well, while a single long one leaves large empty margins. The photo should be recent, since it is compared with the live picture taken during the application.',
        ],
      },
    ],
  },
  'neet-photo-signature-resizer': {
    faq: [
      { q: 'What is the postcard size photo for NEET?', a: 'It is a 4 × 6 inch colour photo on a white background. Take a new photo with more space around the head; enlarging a passport photo makes it blurry.' },
      { q: 'How do I make the NEET fingerprint sheet?', a: 'Draw boxes on white paper as the bulletin shows, one for each finger and thumb of both hands. Press each finger lightly on a blue ink pad and once on the paper. Let it dry and photograph the whole sheet from above.' },
    ],
    more: [
      {
        h: 'NEET UG document sizes',
        p: [
          'Limits from the NEET (UG) 2026 bulletin, except for the postcard photo, whose limit comes from exam guides.',
        ],
        table: {
          head: ['File', 'Size used here', 'File size'],
          rows: [
            ['Passport photo', '3.5 × 4.5 cm, 413 × 531 px', '10 to 200 KB'],
            ['Postcard photo', '4 × 6 in, 600 × 900 px', '10 to 200 KB'],
            ['Signature', '3.5 × 1.5 cm, 413 × 177 px', '10 to 100 KB'],
            ['Fingers and thumb', '900 × 600 px', '10 to 200 KB'],
          ],
        },
      },
      {
        h: 'Prints to keep for the exam day',
        p: [
          'Order several passport size prints and at least one postcard size print of the same photo you upload. The admit card tells you which of them to paste on it and which to carry. The 2026 upload list does not contain the postcard photo, so do not worry if the form has no field for it.',
        ],
      },
    ],
  },
  'passport-seva-photo-india': {
    faq: [
      { q: 'Do I need a digital photo at a Passport Seva Kendra?', a: 'Inside India the Kendra usually takes your photo at the counter. Applicants at Indian missions abroad, and some categories such as small children, supply their own ICAO photo.' },
      { q: 'Can I take the passport photo with my phone?', a: 'Yes. Use the main camera, not the selfie camera, from about 1.5 metres away and crop later. Going too close makes the nose look larger. The picture should be at least 630 px wide after the crop.' },
    ],
    more: [
      {
        h: 'Indian passport photo size and rules',
        p: [
          'Size, background and face share come from guidelines that Indian missions published in late 2025. The 250 KB limit is quoted in portal guides.',
        ],
        table: {
          head: ['Point', 'Rule'],
          rows: [
            ['Digital size', '630 × 810 px'],
            ['Same shape in print', '35 × 45 mm'],
            ['Face', '80 to 85% of the frame'],
            ['Background', 'plain white'],
            ['Expression', 'mouth closed, eyes open'],
            ['Glasses', 'take them off'],
            ['File', 'JPG up to 250 KB'],
          ],
        },
      },
      {
        h: 'Why ICAO photos are refused',
        p: [
          'Uneven light on the face, a shadow on the wall, a tilted head and hair over the eyes are the usual reasons. Beauty filters are another one, because passport software compares the real shape of your face. Stand half a metre in front of the wall, facing a window, and let someone else hold the phone at eye level.',
        ],
      },
    ],
  },
  'rrb-photo-signature-resizer': {
    faq: [
      { q: 'Why does my signature need to be at least 30 KB?', a: 'The RRB form checks a minimum as well as a maximum. Shrinking a signature to 10 KB, as bank forms want, makes the RRB upload fail.' },
      { q: 'Do Group D and ALP use the same signature limits?', a: 'Not always. Each railway notice (CEN) has its own section on the signature. Compare the box size and KB in your notice with the table and change "Width", "Height", "Min KB" or "Max KB" where they differ.' },
    ],
    more: [
      {
        h: 'RRB signature size by notice',
        p: [
          'The signature values are from the NTPC notice. The photo row is a middle value from older notices, since 2026 forms take the photo live.',
        ],
        table: {
          head: ['File', 'Size', 'File size'],
          rows: [
            ['Signature, NTPC (CEN 07/2026)', '35 × 20 mm, 413 × 236 px here', '30 to 49 KB'],
            ['Signature, Station Master (CEN 08/2026)', '50 × 20 mm', 'see the notice'],
            ['Photo for older forms', '35 × 45 mm, 413 × 531 px', '30 to 50 KB'],
          ],
        },
      },
      {
        h: 'Hitting a window of 19 KB',
        p: [
          'A cleaned signature of 413 × 236 px is often only 10 to 20 KB, too small for this form. Switching off "Clean paper to pure white" keeps the paper texture and makes the file larger in a natural way. If that is not enough, the tool adds filler data. Write in running letters, since block letters are refused.',
        ],
      },
    ],
  },
  'sbi-photo-signature-resizer': {
    faq: [
      { q: 'What should the SBI declaration look like?', a: 'Copy the declaration text from the notification in your own handwriting, in English, on white paper with black ink. Typed text or capital letters are normally not accepted.' },
      { q: 'Can I reuse my IBPS files for SBI?', a: 'Yes, if they are recent and your appearance has not changed. The pixel and KB limits are the same. The text of the declaration can differ, so compare it word for word with the SBI advertisement.' },
    ],
    more: [
      {
        h: 'SBI photo and signature size',
        p: [
          'From guides that quote the SBI PO 2026 advertisement. They equal the IBPS values, which are confirmed.',
        ],
        table: {
          head: ['File', 'Pixels', 'File size'],
          rows: [
            ['Photo', '200 × 230', '20 to 50 KB'],
            ['Signature', '140 × 60', '10 to 20 KB'],
            ['Left thumb impression', '240 × 240', '20 to 50 KB'],
            ['Handwritten declaration', '800 × 400', '50 to 100 KB'],
          ],
        },
      },
      {
        h: 'Order that saves time',
        p: [
          'Do the declaration first, because it needs writing, drying and a good photo. Put the signature and the thumb impression on a second sheet, well apart, so that one photo gives both crops. Load that photo into each tab and use "Crop to ink". Leave at least one evening between making the files and the last date, in case one has to be redone.',
        ],
      },
    ],
  },
  'schengen-visa-photo-maker': {
    faq: [
      { q: 'Is one photo size valid for every Schengen country?', a: 'The 35 × 45 mm format is shared, but background colour, number of prints and upload limits vary. Read the page of the consulate that handles your application.' },
      { q: 'How old may a Schengen visa photo be?', a: 'Not older than six months, and it should look like you do now. Do not reuse the picture from an earlier visa, because the officer sees that visa in your passport.' },
    ],
    more: [
      {
        h: 'Schengen visa photo requirements',
        p: [
          'Checked against Spanish and German consulate pages in 2026.',
        ],
        table: {
          head: ['Point', 'Value'],
          rows: [
            ['Size', '35 × 45 mm'],
            ['Pixels here', '827 × 1063 at 600 DPI'],
            ['Face height', '32 to 36 mm'],
            ['Share of the picture', 'about 70 to 80%'],
            ['Background', 'plain and light, here a very light grey'],
            ['Expression', 'neutral, mouth closed'],
            ['File size here', '10 to 500 KB, a default for online forms'],
          ],
        },
      },
      {
        h: 'Printing at the right size',
        p: [
          'Print at 100% or "actual size". The option "fit to page" shrinks or enlarges the picture, and a 35 mm photo then measures 33 or 37 mm. Lay a ruler on the first print. Use photo paper, not office paper, and do not staple the photo on the form unless the visa centre asks for it.',
        ],
      },
    ],
  },
  'signature-resizer': {
    faq: [
      { q: 'My form gives the size in cm. Which DPI should I use?', a: 'Use the DPI in the notice. If there is none, 200 is the usual scanning value for Indian forms: 3.5 × 1.5 cm becomes 276 × 118 pixels.' },
      { q: 'How do I reduce a signature to 20 KB?', a: 'Type 20 in "Max KB". The tool lowers the JPEG quality until the file is below the limit and shows the exact size. If it says that even the lowest quality is too large, reduce the width or the DPI.' },
    ],
    more: [
      {
        h: 'Signature sizes in cm, pixels and KB',
        p: [
          'The first six rows match the "Quick size" list. All were calculated at the DPI shown.',
        ],
        table: {
          head: ['Size in the form', 'DPI', 'Pixels', 'KB in the preset'],
          rows: [
            ['140 × 60 px', '200', '140 × 60', '10 to 20'],
            ['3.5 × 1.5 cm', '200', '276 × 118', '4 to 30'],
            ['6 × 2 cm', '200', '472 × 157', '10 to 20'],
            ['4 × 2 cm', '200', '315 × 157', '10 to 50'],
            ['400 × 200 px', '600', '400 × 200', 'up to 60'],
            ['300 × 80 px', '200', '300 × 80', 'up to 100'],
            ['3.5 × 1.5 cm', '300', '413 × 177', 'type yours'],
          ],
        },
      },
      {
        h: 'A signature that stays readable',
        p: [
          'Sign with a gel or ball pen of medium width. A thin line disappears when the picture is reduced to 140 px. If it still looks pale, choose "Make black" under "Ink colour" or raise "Keep faint strokes" until all letters are closed.',
        ],
      },
    ],
  },
  'ssc-photo-signature-resizer': {
    faq: [
      { q: 'Do I need to upload a photo for SSC CGL 2026?', a: 'Normally no. The application captures your photo live through a webcam or phone camera. You upload the signature as a JPG file.' },
      { q: 'Why is my SSC signature rejected as too small?', a: 'Often the paper around it was not cropped, so the signature itself is tiny inside the 6 × 2 cm frame. Use "Crop to ink" and let the strokes fill most of the width.' },
    ],
    more: [
      {
        h: 'SSC signature size in cm, pixels and KB',
        p: [
          'As exam guides quote the CGL 2026 notice, which could not be opened for a check. One annexure is said to give 4 × 2 cm.',
        ],
        table: {
          head: ['File', 'Size', 'Pixels at 200 DPI', 'File size'],
          rows: [
            ['Signature', '6 × 2 cm', '472 × 157', '10 to 20 KB'],
            ['Signature, other reading', '4 × 2 cm', '315 × 157', '10 to 20 KB'],
            ['Photo, older forms only', '3.5 × 4.5 cm', '276 × 354', '20 to 50 KB'],
          ],
        },
      },
      {
        h: 'Getting a clean live photo',
        p: [
          'Since the picture is taken inside the form, prepare the place and not the file. Sit in front of a light wall, face a window or lamp, take off cap and glasses and hold the phone at eye level. Look at the preview before you accept it. If it is blurred or has a glare on one side, take it again.',
        ],
      },
    ],
  },
  'thumb-impression-resizer': {
    faq: [
      { q: 'How do I take a clear thumb impression?', a: 'Roll the thumb lightly on a blue or black ink pad, press once on white paper without sliding, let it dry and photograph it from directly above in daylight.' },
      { q: 'Left or right thumb?', a: 'Most Indian forms want the left thumb. If you cannot give it, bank notices usually allow the right thumb with a note of the reason. Read the instruction in your notification.' },
      { q: 'Can I take the ink from a stamp pad?', a: 'Yes, a blue or black stamp pad works well. Do not use a ball pen to colour the thumb, because it fills the ridges unevenly.' },
    ],
    more: [
      {
        h: 'Thumb impression sizes',
        p: [
          'The four presets under "Quick size", with their pixels.',
        ],
        table: {
          head: ['Preset', 'Pixels', 'File size', 'Typical use'],
          rows: [
            ['240 × 240 px', '240 × 240', '20 to 50 KB', 'IBPS and SBI forms'],
            ['3 × 3 cm at 200 DPI', '236 × 236', '20 to 50 KB', 'Forms that give the size in cm'],
            ['3.5 × 1.5 cm at 300 DPI', '413 × 177', '10 to 50 KB', 'Forms with a wide box'],
            ['900 × 600 px', '900 × 600', '10 to 200 KB', 'Sheet with all fingers'],
          ],
        },
      },
      {
        h: 'Good and bad impressions',
        p: [
          'A good print shows separate lines with white between them. A black blot means too much ink: press the thumb on waste paper first and use the second impression. A print with gaps means dry skin, so rub a little lotion in, wait a minute and repeat.',
        ],
      },
    ],
  },
  'image-to-ascii': {
    steps: [
      'Drop a photo or logo. The sample disappears and your picture takes its place.',
      'Set "Width (characters)" and choose the "Characters", for example Standard, Blocks or Braille dots.',
      'Tune "Contrast" and "Brightness", and pick "Light on dark" for a black terminal.',
      'Press "Copy" for the text, or save it with ".txt", ".html" or ".png".',
    ],
  },
  'image-to-ico': {
    steps: [
      'Drop a square PNG, JPG or SVG.',
      'Tick the "Sizes" you need. 16, 32, 48 and 256 cover a Windows desktop icon.',
      'Set "Fit", "Padding", "Background" and "Shape", and check the small sizes in the preview.',
      'Press "Download .ico".',
    ],
  },
  'image-transform': {
    steps: [
      'Drop all pictures that need the same change.',
      'Choose "Rotate", tick a flip if needed and pick "Crop to ratio" with its "Crop position".',
      'Add a border with "Frame padding" and "Frame color".',
      'Step through the files in the preview and press "Download all (ZIP)".',
    ],
  },
  'image-upscale': {
    steps: [
      'Drop the picture that is too small.',
      'Choose 1.5×, 2×, 3× or 4× under "Enlarge".',
      'Set "Method" to smooth for photos or crisp pixels for icons, and adjust "Sharpening".',
      'Judge the detail view and download.',
    ],
  },
  'browser-mockup': {
    steps: [
      'Drop a website screenshot or paste it with Ctrl+V.',
      'Type the "Window title" and the "Address bar", and choose "With tabs" or "Minimal".',
      'Pick a light or dark "Window theme" and a "Background".',
      'Set the "Canvas size", then press "Download" or "Copy image".',
    ],
  },
  'laptop-mockup': {
    steps: [
      'Drop a wide screenshot, ideally 16:10 or 16:9.',
      'Choose the "Device colour".',
      'Pick a background, "Padding" and the "Shadow". A "Heading (optional)" goes above or below.',
      'Select a "Canvas size" for your slide or post and download the picture.',
    ],
  },
  'macos-window-frame': {
    steps: [
      'Paste or drop the screenshot of an app or some code.',
      'Enter a "Window title" and choose light or dark under "Window theme".',
      'Adjust "Corner radius", "Padding" and "Shadow".',
      'Choose "Transparent" as background if the image goes on a slide, and save it.',
    ],
  },
  'phone-mockup': {
    steps: [
      'Drop a screenshot taken on a phone, in upright format.',
      'Choose the "Device colour" and the "Camera cut-out": pill, notch, punch hole or none.',
      'Pick a background and add a "Heading (optional)" for an app store picture.',
      'Set the "Canvas size", such as Story 9:16, and press "Download".',
    ],
  },
  'windows-window-frame': {
    steps: [
      'Drop a screenshot of the program without its own title bar.',
      'Type the "Window title" that should stand at the top left.',
      'Select the "Window theme", a background and the "Shadow".',
      'Raise "Resolution" to 2× for a manual or print, then download.',
    ],
  },
  'image-size-increaser-kb': {
    steps: [
      'Drop the photo that a form calls too small.',
      'Type the required "Minimum size (KB)", for example 20 or 50.',
      'Leave the "Method" on filler data. Take "Enlarge the picture first" only if the form still refuses the file.',
      'Press "Increase file size" and compare before and after in the table.',
    ],
  },
  'logo-maker': {
    steps: [
      'Type the "Name" and a "Tagline (optional)".',
      'Choose an "Icon", the "Layout" and an "Icon background" such as circle or hexagon.',
      'Set "Brand color", "Font", "Boldness" and "Letter spacing".',
      'Save it with "SVG (scalable)" for print and "PNG" for websites and chats.',
    ],
  },
  'image-to-pixel-grid': {
    steps: [
      'Add a simple picture with few details.',
      'Set "Cells across" and "Maximum colors". Fewer colours are easier to work with.',
      'Choose "Squares", "Cross stitch" or "Beads", and type your "Fabric or board count" to see the finished size.',
      'Download "PDF (A4)" for the pattern and "Color list (CSV)" for shopping.',
    ],
  },
  'photo-grid-printer': {
    steps: [
      'Drop the photos you want to print.',
      'Under "Arrange by" choose "Photos per page", or "Photo size" for exact millimetres such as 35 × 45 mm.',
      'Set "Paper", "Copies of each photo", "Page margin" and "Gap between photos".',
      'Press "Create PDF" and print it at 100% without "fit to page".',
    ],
  },
  'polaroid-frame': {
    steps: [
      'Add a photo.',
      'Write a "Caption" and choose the "Caption font" and "Frame colour".',
      'Decide on "Crop photo to square (classic instant)" and "Instant-film colour look".',
      'Set "Tilt" and "Shadow", then download the PNG.',
    ],
  },
  'remove-metadata': {
    steps: [
      'Drop your JPG, PNG or WebP photos.',
      'Keep both boxes ticked: the rotation flag holds photos upright and the colour profile keeps the colours right.',
      'Read the "GPS" and "Check" columns. "Clean" means no metadata is left except what you kept.',
      'Download the cleaned files and share those, not the originals.',
    ],
  },
  'remove-white-background': {
    steps: [
      'Drop a logo, scan or drawing on white.',
      'Choose "Smart (logos, scans)" or "Cut out (photos)" under "Method".',
      'Raise "Whiteness threshold" if a grey haze stays, and lower it if light parts of the logo vanish.',
      'Download the PNG, or tick "Put a new color behind it" first.',
    ],
  },
  'rounded-corners': {
    steps: [
      'Add one or more images.',
      'Under "Radius in" choose percent or pixels and move "Radius".',
      'Untick a corner such as "Bottom left" to keep it square.',
      'Download as PNG or WebP. For JPG tick "Fill corners with a color (instead of transparent)".',
    ],
  },
  'svg-to-png': {
    steps: [
      'Drop SVG files, or paste the code and press "Render pasted SVG".',
      'Under "Output size" choose scale, width or height in pixels.',
      'Keep "Transparent background" on, or pick a colour, and add "Padding" if edges touch.',
      'Choose PNG, JPG or WebP and download.',
    ],
  },
  'lumpsum-calculator': {
    steps: [
      'Enter the "One-time investment (₹)".',
      'Type the "Expected return (% per year)" and move "Time period".',
      'Tick "Show value in today\'s money (inflation)" and set the inflation rate.',
      'Read "Future value" and "Estimated returns", and see each year in "Year-wise growth".',
    ],
  },
  'step-up-sip-calculator': {
    steps: [
      'Enter the "Monthly SIP (₹)" you start with.',
      'Set the "Yearly step-up (%)", for example your usual salary rise.',
      'Add the "Expected return (% per year)" and the "Time period".',
      'Compare "Maturity value" with "Without step-up".',
    ],
  },
  'devanagari-numerals': {
    steps: [
      'Paste text or numbers into the input box. Letters are left alone.',
      'Choose the script under "Convert digits to".',
      'Leave "Convert digits from" on "Any script (auto)" unless the text mixes several scripts.',
      'Copy the result.',
    ],
  },
  'indian-number-words': {
    steps: [
      'Type the "Number" with or without commas, for example 1500000.',
      'Choose the "Letter case".',
      'Tick "Use Arab / Kharab for very large numbers" for amounts of 100 crore and more.',
      'Copy the line you need: English, Hindi or the international version.',
    ],
  },
  'lakh-crore-converter': {
    steps: [
      'Type the "Value", such as 2.5.',
      'Pick the "Unit" it is in, from thousand to trillion.',
      'Read the same amount in lakh and crore on one side, and in million and billion on the other.',
      'Check the place value table below if you are unsure about the zeros.',
    ],
  },
  'gratuity-calculator': {
    steps: [
      'Enter "Last drawn basic + DA (₹ per month)", without HRA and other allowances.',
      'Type "Years of service" and "Extra months".',
      'Tick whether the employer is covered by the Gratuity Act and whether you are a government employee.',
      'Read "Gratuity amount", "Tax-free part" and "Taxable part".',
    ],
  },
  'home-loan-eligibility': {
    steps: [
      'Enter your net monthly income and that of a co-applicant, if there is one.',
      'Add "Existing EMIs (₹ per month)" and the "Max share of income for EMIs (FOIR)".',
      'Set the "Interest rate (% per year)" and "Loan tenure", and the property value if you know it.',
      'Read "Eligible loan amount" and compare other tenures in the table.',
    ],
  },
  'rd-calculator': {
    steps: [
      'Enter the "Monthly deposit (₹)".',
      'Type the bank\'s "Interest rate (% per year)" and choose "Tenure (months)".',
      'Tick "Senior citizen (extra rate)" if it applies to the account holder.',
      'Read "Maturity amount" and "Interest earned".',
    ],
  },
  'sukanya-samriddhi-calculator': {
    steps: [
      'Enter the "Yearly deposit (₹)", from ₹250 to ₹1,50,000.',
      'Check the "Interest rate (% per year)" against the present quarter.',
      'Set the "Girl\'s age when account opens" and the "Start year".',
      'Read the value after 21 years, and find any year in "Year-wise SSY balance".',
    ],
  },
  'upi-qr-generator': {
    steps: [
      'Type your "UPI ID (VPA)" exactly as your app shows it, and the "Payee name".',
      'Fill in "Amount (₹, optional)" for a fixed price, or leave it empty.',
      'Scan the code with your own UPI app and check that the right name appears.',
      'Download "QR (PNG)", or use "Print card" for the counter.',
    ],
  },
  'aadhaar-validator': {
    steps: [
      'Type the 12 digits under "Check one". Spaces do not matter.',
      'Look at the badge and at the list of checks for the length and the checksum.',
      'For a list use "Check many" with one number per line.',
      'If the checksum fails, compare the digits with the card: usually two are swapped or one is wrong.',
    ],
  },
  'ifsc-validator': {
    steps: [
      'Type the 11 characters of the code, for example from a cheque leaf.',
      'See the format check and the name of the bank.',
      'Make sure the fifth character is the digit 0, not the letter O.',
      'Paste several codes under "Check many" and save the result with "CSV".',
    ],
  },
  'audio-to-mp3': {
    steps: [
      'Drop your WAV, M4A, FLAC, OGG or other audio files.',
      'Choose the "Bitrate": 128 kbps for speech, 192 or more for music.',
      'Press "Convert".',
      'Download the MP3 files singly or together as a ZIP.',
    ],
  },
  'video-to-mp3': {
    steps: [
      'Drop one or several MP4, MOV, MKV or WebM videos.',
      'Pick the "Bitrate" for the sound.',
      'Press "Convert". Long videos take a little while, because they are read on your device.',
      'Save the MP3, which carries the name of the video.',
    ],
  },
  'audio-fade': {
    steps: [
      'Drop a song or recording.',
      'Set "Fade in" and "Fade out" in seconds.',
      'Choose the "Curve". Exponential sounds natural for music.',
      'Listen with "Play result", pick a format and download.',
    ],
  },
  'audio-reverb': {
    steps: [
      'Drop a dry recording, such as a voice or a guitar.',
      'Start with a preset: Small room, Hall, Cathedral, Plate, Slapback, Echo or Canyon.',
      'Change "Reverb time" or "Echo delay", and set the amount with "Wet / dry mix".',
      'Compare "Play original" with "Play result" and download.',
    ],
  },
  'audio-volume': {
    steps: [
      'Drop the audio file.',
      'Move "Volume change" up or down in dB. +6 dB doubles the signal.',
      'Keep "Prevent clipping (soft limiter)" on when you boost.',
      'Check "Peak after", listen and download.',
    ],
  },
  'normalize-audio': {
    steps: [
      'Drop a recording.',
      'Choose a preset such as "Streaming −14 LUFS" or "Podcast −16 LUFS", or set "Normalize by" yourself.',
      'Leave the "Peak ceiling" at −1 dBFS to avoid distortion.',
      'Compare the loudness before and after, then save the file.',
    ],
  },
  'remove-silence': {
    steps: [
      'Drop a lecture, podcast or voice note.',
      'Choose "All silent gaps" or "Start & end only".',
      'Raise "Silence threshold" if room noise is kept, and set "Minimum silence length" and "Keep around speech".',
      'Listen for words that are cut off, look at "Removed" and download.',
    ],
  },
  'reverse-audio': {
    steps: [
      'Drop the sound you want to hear backwards.',
      'Press "Play result" to listen to it.',
      'Choose WAV or MP3 under "Export".',
      'Press "Download".',
    ],
  },
  'stereo-to-mono': {
    steps: [
      'Drop the audio file.',
      'Select the "Conversion": mix both channels, keep the left or right one, copy mono to both sides, or swap sides.',
      'If a voice sits on one side only, keep that channel and do not mix.',
      'Listen to the result and download it.',
    ],
  },
  'audio-inspector': {
    steps: [
      'Drop one or more audio files.',
      'Read the codec, sample rate, channels and bitrate of each.',
      'Look at "Peak level", "Loudness" and "Clipped samples" to judge the recording.',
      'Press "Save cover" if the file holds a cover picture you need.',
    ],
  },
  'audio-spectrogram': {
    steps: [
      'Drop an audio file.',
      'Choose the "Frequency scale": log for music, mel for speech, linear for measuring.',
      'Set "Detail (FFT size)", "Dynamic range" and "Max frequency" until the lines stand out.',
      'Enter the image width and height and press "Download PNG".',
    ],
  },
  'audio-pitch': {
    steps: [
      'Drop a song or a voice recording.',
      'Move "Semitones" up or down, or tap a preset such as −1 or +5.',
      'Use "Fine tune" in cents to match an instrument.',
      'Press "Shift pitch", listen and download.',
    ],
  },
  'audio-speed': {
    steps: [
      'Drop the audio.',
      'Set "Speed" between 0.25× and 4×, or tap a preset like 0.8× or 1.5×.',
      'Read the new length and the "Pitch change" in semitones.',
      'Listen to the result and export it.',
    ],
  },
  'video-inspector': {
    steps: [
      'Drop one or several videos.',
      'Read duration, resolution, frame rate and bitrate.',
      'Look at the codecs of the video and audio tracks to see why a TV or an editor refuses the file.',
      'Press "Copy as text" to send the details to someone.',
    ],
  },
  'pdf-annotate': {
    steps: [
      'Drop the PDF.',
      'Pick "Highlight", underline or strike out and drag over the lines.',
      'Use "Draw" for freehand marks and "Note" for a comment.',
      'Press "Save annotated PDF".',
    ],
  },
  'pdf-flatten': {
    steps: [
      'Drop a filled form or a PDF with comments.',
      'Leave "Flatten form fields" and "Flatten comments, stamps and drawings" ticked, or switch one off.',
      'Keep "Keep clickable links" on if the document has web links.',
      'Press "Flatten PDF", open the result and check that every answer is there.',
    ],
  },
  'png-to-pdf': {
    steps: [
      'Drop your screenshots or PNG images.',
      'Put them in order by dragging, or with "A→Z".',
      'Choose "Page size", "Margin" and how the image fits. "Same as image (no borders)" keeps every pixel.',
      'Name the file and press "Convert to PDF".',
    ],
  },
  'pdf-attachments': {
    steps: [
      'Drop the PDF. The search starts at once.',
      'Read the table with name, size and location of every attached file.',
      'Download single files or all of them as a ZIP.',
      'Scan unknown attachments with your antivirus before you open them.',
    ],
  },
  'pdf-color-space': {
    steps: [
      'Drop the PDF you want to print or hand in.',
      'See how many pages use RGB, CMYK, gray or spot colours.',
      'Look up the page numbers in "Colour spaces used".',
      'Find single RGB pictures in the "Images" table and replace them in the source file.',
    ],
  },
  'pdf-fonts': {
    steps: [
      'Drop the PDF.',
      'Check "Not embedded" and the notice under the numbers.',
      'Read the "Embedded" column: "Subset" and "Full" are fine for printing, "Missing" is not.',
      'Note the pages of a missing font and export the document again with fonts embedded.',
    ],
  },
  'pdf-inspector': {
    steps: [
      'Drop a PDF to see its properties.',
      'Edit "Title", "Author", "Subject" and "Keywords", or empty a field to remove it.',
      'Correct "Created" and "Modified" if the dates are wrong.',
      'Press "Save PDF with new properties" and download the new file.',
    ],
  },
  'pdf-page-counter': {
    steps: [
      'Drop one PDF or a whole batch.',
      'Read "Total pages" for the print shop.',
      'Check the paper size and orientation of each file in the table.',
      'Press "Download CSV" to keep the list.',
    ],
  },
  'pdf-page-dimensions': {
    steps: [
      'Drop the PDF.',
      'Choose mm, inches, points or cm under "Units".',
      'Look at "Summary" to see whether all pages have the same size.',
      'Find odd pages in "Every page" and save the table as CSV.',
    ],
  },
} satisfies SeoFile;
