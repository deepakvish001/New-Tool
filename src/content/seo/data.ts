import type { SeoFile } from './types';

export default {
  // ---------------------------------------------------------------- flagships
  'csv-studio': { title: 'CSV Viewer and Editor for Large Files' },
  'json-studio': {
    title: 'JSON Editor with Tree View and Search',
    faq: [
      { q: 'How do I open a large JSON file that my editor chokes on?', a: 'Press Open and choose the file. The tree draws branches as you expand them, so you can move around long before everything is on screen.' },
      { q: 'What does the Lenient box do?', a: 'It accepts comments, trailing commas, single quotes and keys without quotes. Press Format afterwards and the text is rewritten as strict JSON.' },
      { q: 'Why does the CSV have columns named address.city?', a: 'Nested objects are flattened, and the dot shows where a value came from. Values inside a list are joined with a semicolon in one cell.' },
    ],
  },
  'json-formatter': { title: 'JSON Formatter and Beautifier' },

  // ---------------------------------------------------------------- CSV tools
  'csv-analyzer': {
    title: 'CSV Statistics and Column Profile',
    about:
      'Get to know a CSV before you work with it. Every column gets a card with its type, how many cells are filled and how many values are different. Number columns add the lowest, highest, mean, median, standard deviation, quartiles, outliers and a small histogram, while text columns show their most common values. An overview counts empty cells and repeated rows, and a table shows which number columns move together. It answers "what is in this file?" in one look.',
    steps: ['Drop a CSV or paste the data. The sample shows what to expect.', 'Check Delimiter and First row is header if the columns look wrong.', 'Read the Overview, then the card of each column.', 'With two or more number columns, look at the correlation table at the bottom.'],
    faq: [
      { q: 'Why is my amount column shown as text?', a: 'Amounts such as 1,50,000 or ₹2,000 are read as numbers. Words in some cells, different currencies in one column, or codes with a leading zero make a column text.' },
      { q: 'How are outliers found?', a: 'With the 1.5 × IQR rule: values far below the first quartile or far above the third are listed. They are not always mistakes, so look at the row before you delete anything.' },
      { q: 'What counts as empty?', a: 'Blank cells and markers such as NA, N/A, null, None, - and ?.' },
    ],
  },
  'csv-cleaner': {
    about:
      'Exports from shops, forms and old systems tend to need the same repairs. This tool trims cells, collapses double spaces, removes invisible characters and drops empty rows, empty columns and repeated rows, all switched on from the start. You can also change the case of the text, blank out markers like NA and null, drop columns you do not need and rename headers to a style such as snake_case. The counters tell you what changed.',
    steps: ['Drop your CSV or paste it in the box.', 'Untick any repair you do not want in Settings.', 'Choose a style for Header names, and click the columns to drop.', 'Check the preview, then download it as CSV, TSV, JSON or XLSX.'],
    faq: [
      { q: 'Could it delete rows that I need?', a: 'Remove duplicate rows is on by default. If two equal rows are both real, such as two sales of one item, untick it.' },
      { q: 'Does changing the case affect codes and numbers?', a: 'Cells made only of digits and signs are left alone. Codes with letters are changed, so "ab12" becomes "AB12" in uppercase.' },
      { q: 'Is my original file changed?', a: 'No. You work on a copy and download the result under a name that ends in -clean.' },
    ],
  },
  'csv-chart': {
    title: 'CSV to Chart and Graph Maker',
    about:
      'Turn a sheet of numbers into a picture for a report or a slide. Nine chart types are available: bar, horizontal bar, stacked bar, line, area, pie, doughnut, histogram and scatter. Rows with the same label are combined for you, by sum, average, count, minimum or maximum. With 12 rows of monthly sales for two regions, for example, the month axis shows six bars with both regions added up. Download the chart as PNG, with or without a background.',
    steps: ['Drop a CSV or paste your data.', 'Pick a Chart type, the column for the X axis and one or more value columns.', 'Choose how rows with the same X are combined, and set Order and Title.', 'Press PNG, or PNG (transparent) for a coloured slide.'],
    faq: [
      { q: 'Why can I not pick my amount column under Values?', a: 'Only number columns are offered. Amounts such as 1,50,000 or ₹2,000 are fine, but a column that mixes in words or different currencies counts as text.' },
      { q: 'Why are some categories missing from the chart?', a: 'The first 50 are drawn by default. Raise Max categories, or sort by Largest first so that the small ones are the ones left out.' },
      { q: 'Which chart should I use?', a: 'Line for change over time, bar to compare groups, pie for a few parts of one whole, scatter to see whether two numbers are related.' },
    ],
  },
  'csv-duplicates': {
    title: 'Remove Duplicate Rows from CSV',
    about:
      'Find rows that appear more than once and decide what to do with them. Compare whole rows, or only the columns that identify a record, such as email or order number. You can keep the first copy, keep the last, view only the repeated rows in groups with their row numbers, or keep only rows that never repeat. Capital letters and extra spaces are ignored unless you say otherwise, so "Asha Rao" and "asha  rao" match.',
    steps: ['Drop your CSV or paste the rows.', 'Click the columns to compare. With none selected, whole rows are compared.', 'Pick what you want under Result.', 'Download the outcome as CSV, TSV, JSON or XLSX.'],
    faq: [
      { q: 'How do I remove repeats by email only?', a: 'Select just the email column. Rows with the same address count as copies even if the name or the date differs.' },
      { q: 'Should I keep the first or the last copy?', a: 'If new records are added at the bottom, the last one is usually the newest. Sort the file by date first if you are not sure.' },
      { q: 'How can I check before I delete?', a: 'Choose Show only duplicated rows. Each group gets a number, and Row # shows where the row was in your data.' },
    ],
  },
  'csv-missing': {
    title: 'Find and Fill Missing Values in CSV',
    about:
      'Gaps in data lead to wrong averages and failed imports. First you see how many cells are missing in each column, as a count and a percentage. Then you choose: drop rows with gaps, drop columns that are mostly empty, or fill the gaps with a fixed value, the mean, the median, the most common value, or the value from the row above or below. Markers like NA, null, - and ? count as missing if you leave that box ticked.',
    steps: ['Drop a CSV or paste it.', 'Read the table to see which columns have gaps.', 'Choose an Action, and for a fill also what to Fill with and which columns.', 'Download the completed file.'],
    faq: [
      { q: 'Mean or median, which should I use?', a: 'Use the median if a few values are far from the rest, such as salaries or house prices, because the mean gets pulled towards them. For evenly spread numbers both are close.' },
      { q: 'When is the value from the row above a good choice?', a: 'For readings in time order, and for sheets where a name is written once and left blank below. Make sure the rows are in the right order.' },
      { q: 'Is it better to drop rows or fill them?', a: 'Dropping is fine if only a few rows have gaps. If you would lose a large part of the data, fill the gaps and note that you did.' },
    ],
  },
  'csv-split-column': {
    title: 'Split a CSV Column into Several Columns',
    about:
      'Break one column into several. A full name splits at the space, "Pune, Maharashtra, India" at the comma, and a code like AB12-2024 after fixed positions. You can also give your own text or a regular expression. Max parts keeps the rest together: with a limit of 2, "Liam James Smith" becomes "Liam" and "James Smith". Name the new columns yourself or accept names like full_name_1. The other columns stay where they are.',
    steps: ['Drop your CSV and pick the Column to split.', 'Choose what to Split on. Custom text, Regular expression and Fixed width open an extra box.', 'Set Max parts and New column names if you need them.', 'Check the preview and download.'],
    faq: [
      { q: 'What if some rows have more parts than others?', a: 'There are as many new columns as the longest row needs, and shorter rows get empty cells. Use Max parts to limit it.' },
      { q: 'How do I split off only the last name?', a: 'Choose Regular expression and enter \\s+(?=\\S+$). It cuts at the last space, so middle names stay with the first name.' },
      { q: 'How do I split by position?', a: 'Pick Fixed width and type the cut points. 3,6 gives characters 1 to 3, 4 to 6 and the rest.' },
    ],
  },
  'csv-merge-columns': {
    title: 'Merge CSV Columns into One',
    about:
      'Make one column out of several: first and last name, or street, city and PIN code for an address label. Click the columns in the order you want them joined, type a separator and give the new column a name. Empty cells are skipped, so a missing street does not leave a stray comma behind. The merged column takes the place of the first one, and you decide whether the original columns stay.',
    steps: ['Drop your CSV or paste it.', 'Click the columns in the order they should appear. The first two are already picked, so click them off if you do not want them.', 'Set the Separator, for example a space or a comma and a space.', 'Name the new column and download the result.'],
    faq: [
      { q: 'How do I put each part on a new line in the cell?', a: 'Type \\n as the separator. The cell is quoted in the CSV, so spreadsheets keep it as one cell.' },
      { q: 'Is this for joining two files?', a: 'No, it joins columns inside one file. To combine files, use CSV Merger.' },
      { q: 'How do I change the order after I have clicked?', a: 'Click a column again to take it out, then click it once more. It goes to the end of the order.' },
    ],
  },
  'csv-sort-filter': {
    title: 'Sort and Filter a CSV File',
    about:
      'Pull the rows you need out of a CSV without opening a spreadsheet. Add filter rules such as "city equals Pune", "age ≥ 30" or "email ends with .in", and match all of them or any of them. Then sort by one column, and by a second one for ties, for example by plan and then by monthly spend from high to low. Number columns sort as numbers, so 9 comes before 10, and empty cells always go last.',
    steps: ['Drop your CSV or paste the rows.', 'Press Add filter and set a column, a condition and a value.', 'Pick a column under Sort by. Use Add sort level to break ties.', 'Download the rows that are left.'],
    faq: [
      { q: 'Are filters case sensitive?', a: 'No. "pune" finds "Pune" and "PUNE", and the quick search box works the same way.' },
      { q: 'Can I filter by date?', a: 'Dates written as 2024-03-15 work with > and <, because their text order is also their time order. Dates like 15/03/2024 do not, so change their format first.' },
      { q: 'What are the regex rules for?', a: 'For patterns that simple conditions cannot express. ^(Pune|Mumbai)$ keeps the rows of two cities with one rule.' },
    ],
  },
  'csv-to-json': {
    about:
      'Code and APIs want JSON, spreadsheets give CSV. Paste the CSV and each row becomes an object with the header names as keys. Other shapes are there too: arrays, an object of columns, an object keyed by the first column, or JSON Lines with one record per line. Numbers and true/false get their proper type, while codes with a leading zero, such as 001001, stay text. A header like address.city can be turned into a nested object.',
    steps: ['Paste CSV in the input or press Open to load the file.', 'Choose the shape under Output.', 'Decide on Detect numbers & booleans, Empty cells → null and nested headers.', 'Copy the JSON or download it.'],
    faq: [
      { q: 'Why is "1,250" still text in the JSON?', a: 'A comma makes it a piece of text, and guessing could damage real data. Remove the commas from the column first if you need a number.' },
      { q: 'What is JSON Lines used for?', a: 'For large data and logs, because each line can be read by itself. Many databases and data tools can load it.' },
      { q: 'Why are rows missing with the keyed format?', a: 'Keys must be unique. If two rows have the same first column, the later one replaces the earlier one.' },
    ],
  },
  'json-to-csv': {
    about:
      'Open an API response in a spreadsheet. A list of objects becomes a table with one row per object and one column per key. Nested objects are spread over columns such as address.city, and a list inside a record is joined in one cell, kept as JSON, or given a column per item. A wrapper like {"data": [...]} is no problem, since the first list of objects inside is used. JSON Lines works as well.',
    steps: ['Paste the JSON or press Open to load a file.', 'Choose how to treat nested objects and Arrays.', 'Tick Excel-friendly if names have accents or Hindi letters and you will open the file in Excel.', 'Copy the CSV or download it.'],
    faq: [
      { q: 'Why does Excel show odd characters for names?', a: 'Excel may guess the wrong encoding when you double click a CSV. The Excel-friendly option adds a mark at the start of the file that tells it to use UTF-8.' },
      { q: 'Records have different keys. What happens?', a: 'Every key found in any record gets a column, and records without it have an empty cell there.' },
      { q: 'What happens to very long ID numbers?', a: 'Whole numbers of any length keep every digit in the CSV. A spreadsheet may still round them when it opens the file, so import that column as text.' },
    ],
  },
  'tsv-to-csv': {
    about:
      'Cells copied from Excel or Google Sheets reach you as tab-separated text. Paste them here to get a CSV with commas. The part people get wrong by hand is quoting: a value such as "Pune, India" contains a comma, so it is put in quotes and stays one column. A simple search and replace of tabs would break that row. Short rows are filled up so that every line has the same number of columns.',
    steps: ['Paste cells copied from a spreadsheet, or press Open for a .tsv or .txt file.', 'Tick Quote every field if the program you import into asks for it.', 'Copy the result or download data.csv.'],
    faq: [
      { q: 'Why is each line one quoted value in the output?', a: 'Your text has no tabs, so every line looks like a single column. If the columns are split by commas, spaces or semicolons, use CSV Delimiter Converter.' },
      { q: 'Is a .txt export the same as TSV?', a: 'Often yes. Excel offers "Text (Tab delimited)", which saves a .txt file with tabs between the columns.' },
    ],
  },
  'csv-to-tsv': {
    about:
      'Tab-separated text pastes straight into the cells of Excel or Google Sheets, one value per cell, which CSV text does not. Paste your CSV and copy the result into a sheet. It is also the format some databases and older programs expect for a bulk load. Quotes that were only needed because of a comma are dropped, and a cell is quoted only if it contains a tab, a line break or starts with a quote.',
    steps: ['Paste the CSV or press Open.', 'Check that the columns are separated the way you expect.', 'Press Copy and paste it in the first cell of your sheet, or download data.tsv.'],
    faq: [
      { q: 'My CSV uses semicolons. Is that a problem?', a: 'No, the separator is detected. Commas, semicolons, tabs and pipes are recognised.' },
      { q: 'Why did my PIN codes or IDs lose their leading zeros?', a: 'The TSV still has them, but the spreadsheet turns them into numbers when you paste. Format the column as Text before you paste.' },
    ],
  },
  'csv-delimiter-converter': {
    title: 'Change CSV Delimiter: Comma, Semicolon, Tab',
    about:
      'A CSV made on a computer with European settings often uses semicolons, because the comma is the decimal sign there. If everything lands in a single column when you open such a file, the delimiter is the reason. Convert between comma, semicolon, tab, pipe or a character of your own. Values that contain the new delimiter are quoted, so "1,5" stays one value when you change semicolons to commas.',
    steps: ['Paste the data or press Open.', 'Leave Input delimiter on Auto-detect, or set it if the guess is wrong.', 'Pick the Output delimiter. Custom takes any character.', 'Copy or download the result.'],
    faq: [
      { q: 'Does it change decimal commas to points?', a: 'No, only the separator between columns changes. The values stay as they are.' },
      { q: 'How do I make Excel accept a comma file on a European system?', a: 'Convert the file to semicolons, or import it through the Data tab and choose the comma there.' },
      { q: 'Can the delimiter be longer than one character?', a: 'Yes, Custom accepts more, for example ||. Check that the program that reads the file can handle it.' },
    ],
  },
  'csv-validator': {
    about:
      'An import failed and the message says little. This check reads the CSV like an import would and lists what is wrong with the row numbers: quotes that never close, rows with too many or too few fields, empty lines, blank or repeated headers, and mixed line endings. It also warns about columns that are mostly numbers but contain a word like "thirty", and about characters that show the file was saved in the wrong encoding.',
    steps: ['Paste the CSV or press Open to check a file.', 'Set the Delimiter by hand if the report shows the wrong one.', 'Fix the errors first, then look at the warnings.', 'Edit in the box and the report updates, until it says the CSV looks valid.'],
    faq: [
      { q: 'Why does one row have more fields than the others?', a: 'Usually a value contains a comma and is not in quotes, such as Pune, India. Put quotes around it: "Pune, India".' },
      { q: 'How do I write a quote inside a value?', a: 'Double it and quote the full value: "Ravi ""RK""" is read as Ravi "RK".' },
      { q: 'Does it repair the file?', a: 'No, it reports only. CSV Cleaner removes empty rows and stray spaces, but broken quotes need a person to decide.' },
    ],
  },
  'csv-formatter': {
    title: 'Format CSV as a Text or Markdown Table',
    about:
      'Raw CSV is hard to read in an email, a ticket or a README. Turn it into a text table with borders, a Markdown table, or a padded CSV with the columns lined up. Or keep it as CSV and make it consistent: one delimiter, trimmed cells, and quotes on every field, on text only or just where they are needed. Line breaks inside cells become spaces in the table styles, because a table row has to stay on one line.',
    steps: ['Paste CSV or press Open.', 'Choose an Output style.', 'For Clean CSV, set the delimiter and the Quoting rule.', 'Copy the result or download it.'],
    faq: [
      { q: 'Why do the columns not line up after I paste the table?', a: 'The text table needs a font where all letters have the same width, such as Courier or Consolas. In chat apps, put it inside a code block.' },
      { q: 'Which quoting should I pick?', a: 'Only when needed is right for most programs. Quote non-numeric fields helps where text and numbers must be told apart.' },
    ],
  },
  'csv-to-sql': {
    title: 'CSV to SQL INSERT Statement Generator',
    about:
      'Load a spreadsheet into a database without an import tool. The CSV becomes a CREATE TABLE statement, with a type chosen for each column from its values, and INSERT statements in batches. Names and strings are quoted the way MySQL, PostgreSQL, SQLite, SQL Server or Oracle expects, so a value like It\'s does not break the script. Read the column types before you run it: they are a good guess from your data, not a finished design.',
    steps: ['Paste the CSV or press Open.', 'Set the Table name and the SQL dialect.', 'Choose Rows per INSERT, and whether to add CREATE TABLE or a transaction.', 'Check the column types, then copy the SQL or download the .sql file.'],
    faq: [
      { q: 'What happens to codes such as 001001?', a: 'They keep their zeros. If a value in the column starts with a zero, or is a phone number with a plus sign, the column gets a text type and the values are written in quotes.' },
      { q: 'What about dates like 15/01/2024?', a: 'They are stored as text, because most databases expect 2024-01-15. Dates in that order become a DATE column, and with a time, such as 2024-01-15 10:30, a type that keeps the time.' },
      { q: 'How many rows should one INSERT have?', a: '100 is a safe start. SQL Server allows at most 1,000 rows in one INSERT with VALUES.' },
    ],
  },
  'json-to-sql': {
    title: 'JSON to SQL INSERT Statements',
    about:
      'Paste a JSON list of objects, for example from an API, and get INSERT statements with a matching CREATE TABLE. Each key becomes a column. Nested objects become columns joined with an underscore, so address.city turns into address_city, and lists are stored as JSON text. Missing keys and null become NULL. PostgreSQL is chosen at first, and MySQL, SQLite, SQL Server and Oracle are in the list.',
    steps: ['Paste your JSON or press Open.', 'Enter a Table name and choose the SQL dialect.', 'Untick Flatten if nested objects should be stored as JSON text in one column.', 'Copy the script and try it on a test database first.'],
    faq: [
      { q: 'Does it set a primary key?', a: 'No, and it adds no indexes either. Edit the CREATE TABLE statement for that, or switch it off and insert into a table you already have.' },
      { q: 'My JSON is one object with a list inside. Will it work?', a: 'Yes. If the object holds a list of records, as in {"data": [...]}, that list is used for the rows.' },
      { q: 'What happens to a quote in the data?', a: 'Single quotes are doubled, so O\'Brien is written as \'O\'\'Brien\' and the statement stays correct.' },
    ],
  },
  'csv-splitter': {
    title: 'Split a Large CSV into Smaller Files',
    about:
      'Some systems accept only a few thousand rows per upload, and some people want only their own part of a list. Split a CSV by rows per file, into a set number of files, or by the value of a column, for example one file per city. The header row is repeated in each part. You can download single parts or all of them as a ZIP. 12,500 rows with 5,000 per file give two full files and one with 2,500.',
    steps: ['Drop the CSV or choose it.', 'Under Split, pick Every N rows, Into N equal files or By the value of a column.', 'Enter the number or choose the column, and set a File name prefix.', 'Download the parts one by one, or all as a ZIP.'],
    faq: [
      { q: 'How do I get one file for each branch or city?', a: 'Choose By the value of a column and pick that column. The value becomes part of the file name, and rows without a value go into a file marked empty.' },
      { q: 'Is there a limit on the number of files?', a: 'Yes, 5,000 when you split by rows and 1,000 when you split by a column. Above that you are asked to choose a larger size or another column.' },
      { q: 'Do rows with line breaks inside a cell get cut in half?', a: 'No. The file is read as CSV and split between records, not between lines of text.' },
    ],
  },
  'csv-merger': {
    title: 'Merge Multiple CSV Files into One',
    about:
      'Twelve monthly exports, one yearly file. Add the CSV files and they are stacked into one, with columns matched by their header names, even if the order differs. A column that exists in only some files is kept and left empty for the rest. The second way to combine is a join: two files that share a key, such as customer_id, are placed side by side. A source file column can show where each row came from.',
    steps: ['Drop two or more CSV files and put them in order with the arrows.', 'Choose How to combine: stack by name, stack by position, or join on a key.', 'Tick a source file column or Remove duplicate rows if you want them.', 'Press Merge files, check the preview and download merged.csv.'],
    faq: [
      { q: 'Why did I get two columns for the same thing?', a: 'Header names have to be identical, so "Email" and "email" are two columns. Rename one of them, or stack by position if all files have the same layout.' },
      { q: 'Which join should I pick?', a: 'Left keeps every row of the first file, inner keeps only keys found in all files, and full outer keeps every key from any file.' },
      { q: 'What if a key appears twice in one file?', a: 'A join uses the first row for each key and ignores the later ones. Remove repeats or fix the keys first.' },
    ],
  },

  // ---------------------------------------------------------------- JSON tools
  'json-validator': {
    about:
      'Paste JSON and learn at once whether it is valid. If it is not, you get a plain message with the line and column, a pointer under the exact spot and a button that takes you there. Slips such as a trailing comma, single quotes or a comment can be repaired with one click. Valid JSON gets a short summary with its size, number of keys and depth, plus a warning about keys that appear twice in one object, which many programs silently accept.',
    steps: ['Paste your JSON or press Open to check a file.', 'Read the message, then press Go to error.', 'Press Fix it if the button appears, or correct the marked line yourself.', 'Untick Strict to accept comments and trailing commas.'],
    faq: [
      { q: 'Why is the error on a line that looks fine?', a: 'The parser stops where it can no longer continue, and the cause is often just before. Look for a missing comma or quote at the end of the previous line.' },
      { q: 'Are comments allowed in JSON?', a: 'Not in standard JSON. Some programs accept them in settings files, and unticking Strict checks by those looser rules.' },
      { q: 'Why does "Fix it" not show up?', a: 'It appears only if the text can be read under the looser rules. A missing bracket or a missing value has to be repaired by you.' },
    ],
  },
  'json-viewer': {
    about:
      'A response of 3,000 lines makes sense once you can fold it. The JSON is drawn as a tree where each branch shows how many items it holds, and you open only the parts you need. Click a value and its path appears, for example $.books[0].title, ready to copy into code or a query. Long lists load 200 items at a time, which keeps big files usable. The text can have comments or trailing commas and will still open.',
    steps: ['Paste JSON or press Open for a .json file.', 'Click the arrows to open branches, or use Expand all and Collapse.', 'Click a node to see where it is in the document.', 'Press Copy path or Copy value.'],
    faq: [
      { q: 'How do I open a .json file?', a: 'Press Open and choose it. A JSON file is plain text, so a text editor shows it too, only without the folding.' },
      { q: 'Can I edit values in the tree?', a: 'No, the tree is for reading. Change the text in the JSON input and the tree follows.' },
      { q: 'Are very long ID numbers shown correctly?', a: 'Yes. Whole numbers keep every digit in the tree and in Copy value, even beyond the 16 digits where many programs start to round.' },
    ],
  },
  'json-schema': {
    about:
      'Writing a schema from nothing is slow, so start from a sample. Paste one response or a list of records and you get a JSON Schema with types, nested objects and list items. A field that is present in every record is marked required, and one that is sometimes missing is not. Text that looks like an email, date, time, UUID, web address or IPv4 address gets a format. Choose draft 2020-12 or draft 7 to match your validator.',
    steps: ['Paste sample JSON. Several records give a better schema than one.', 'Pick the Draft your validator supports.', 'Choose required fields, formats, examples and No additional properties.', 'Copy the schema or download schema.json, then add your own limits.'],
    faq: [
      { q: 'Which draft should I choose?', a: '2020-12 is the newer one. Take draft 7 if your library is older or its documentation mentions only draft 7.' },
      { q: 'Does it add limits such as minimum or maximum length?', a: 'No. A sample cannot show what is allowed, only what occurred, so add minLength, enum and similar rules by hand.' },
      { q: 'How do I test data against the schema?', a: 'Use JSON Schema Validator with this schema and another sample. Try one that should fail as well.' },
    ],
  },
  'json-diff': {
    title: 'Compare Two JSON Files (JSON Diff)',
    about:
      'A text comparison of two JSON files marks every line that moved. This one compares the data. The order of keys and the spacing do not matter, and each real difference is listed with its path, such as $.limits.maxFileMB: 100 → 250. Added, removed and changed values are counted, and a value that went from true to "no" is marked as a type change. Good for two API versions, two settings files, or a test result against the expected one.',
    steps: ['Paste the original on the left and the changed version on the right, or open two files.', 'Tick Ignore case in strings or set a Number tolerance if small differences do not matter.', 'Read the list, or press Copy report to share it.'],
    faq: [
      { q: 'Why does one new item in a list create many differences?', a: 'Lists are compared by position. An item added at the start shifts all the others, so sort both lists in the same way before you compare.' },
      { q: 'What does Canonicalize both do?', a: 'It sorts the keys and formats both sides in the same way. After that you can also compare them line by line in a text diff.' },
      { q: 'What is number tolerance for?', a: 'With 0.01, the values 3.141 and 3.14 count as equal. Use it for measured or calculated numbers.' },
    ],
  },
  'yaml-json': {
    title: 'YAML to JSON and JSON to YAML Converter',
    about:
      'One page for both directions. Paste YAML, such as a Kubernetes file or a CI workflow, and get JSON, or paste JSON and get YAML with clean indentation. The direction is detected from the first character and can be set by hand. A YAML error is shown with its line and column, which is often the fastest way to find a wrong indent. Several documents separated by --- become a JSON list.',
    steps: ['Paste YAML or JSON, or press Open.', 'Leave Direction on Auto-detect, or choose it yourself.', 'Set Indent, and tick Sort keys for a steady order.', 'Copy or download the result.'],
    faq: [
      { q: 'What happens to comments in my YAML?', a: 'They are lost, since JSON has no comments. Keep your original file if the notes matter.' },
      { q: 'Why did version 1.10 become 1.1?', a: 'Without quotes, YAML reads it as a number. Write "1.10" in quotes for versions, PIN codes and other values that only look like numbers.' },
      { q: 'Are anchors and merge keys (<<) resolved?', a: 'Yes. A block such as <<: *defaults in a Docker Compose file is merged, so the JSON has the full settings in every place.' },
      { q: 'Are yes and no turned into true and false?', a: 'No, they stay text here, as in YAML 1.2. Some older programs do read them as true and false, so quote them to be safe.' },
    ],
  },
  'json-minifier': {
    about:
      'Spaces and line breaks help people, not programs. This tool takes them out and gives you JSON on one line, with the size before and after and the percentage saved. Use it for a value in an environment variable, a request body, a data attribute or a file that is loaded often. Numbers are copied exactly as written, so 1.0 stays 1.0 and long IDs keep every digit. Comments and trailing commas are removed too, which makes the result strict JSON.',
    steps: ['Paste the formatted JSON, or press Open for a file.', 'Look at Before, After and Saved.', 'Copy the single line or download minified.json.'],
    faq: [
      { q: 'How much space does it save?', a: 'It depends on the indentation. Deeply nested, formatted JSON shrinks the most, while a compact file hardly changes.' },
      { q: 'Is it still worth it if my site uses gzip?', a: 'A little. Compression already handles repeated spaces well, but the smaller file is also quicker to read into memory.' },
      { q: 'How do I make it readable again?', a: 'Paste it into JSON Formatter. Nothing but spacing was removed, so it comes back complete, apart from any comments.' },
    ],
  },
  'json-sort-keys': {
    title: 'Sort JSON Keys Alphabetically',
    about:
      'Put the keys of every object in order, at all levels of nesting. Two files that hold the same data in a different order become identical, which makes a comparison or a code review much shorter. Translation files are easier to search as well. Only keys move: the items of a list keep their order, because there the order can have a meaning. Values, including very long numbers, are copied exactly.',
    steps: ['Paste one file, or press Open to load it.', 'Choose A → Z or Z → A.', 'Pick the indent, then copy or download the result.'],
    faq: [
      { q: 'Why do keys with a capital come first?', a: 'The order follows character codes, where all capitals come before small letters. "Zone" is placed before "area" in an A → Z sort.' },
      { q: 'Can sorting break my program?', a: 'It should not, since JSON objects have no fixed order. Take care only with a program that reads keys in the order they appear.' },
      { q: 'Can I sort the items of a list?', a: 'No, this tool sorts keys only. Convert the list to CSV, sort the rows there and convert it back.' },
    ],
  },
  'json-flatten': {
    title: 'Flatten JSON to Dot Notation Keys',
    about:
      'Deeply nested JSON is awkward for spreadsheets, translation tools and simple key-value storage. Flattening gives one level, where each key is the full path to a value: {"user":{"tags":["a","b"]}} becomes "user.tags.0": "a" and "user.tags.1": "b". Pick a dot, underscore, slash or double underscore as separator, and decide whether list items get a number, brackets as in tags[0], or stay together as a list.',
    steps: ['Paste the nested JSON in the input.', 'Choose the Separator and how to write Arrays.', 'Copy the flat JSON or download it.'],
    faq: [
      { q: 'Can I turn it back into nested JSON?', a: 'Yes, with JSON Unflattener and the same separator. Avoid a separator that already appears in your keys, or they will be split in the wrong places.' },
      { q: 'Where do empty objects and lists go?', a: 'They are kept as {} or [] under their path, so nothing disappears.' },
    ],
  },
  'json-unflatten': {
    title: 'Dot Notation to Nested JSON',
    about:
      'The opposite of flattening. Give it a flat object with keys like "user.address.city" and it builds the nested structure again. Parts that are numbers, such as roles.0 and roles.1, become a list, and bracket keys such as tags[0] are understood too. Use it after editing translations or settings as a flat list, or to build a JSON body from form fields with dotted names.',
    steps: ['Paste a flat JSON object with one level of keys.', 'Choose the Separator used in the keys.', 'Untick Numeric keys become arrays if numbers are names, such as years.', 'Copy the nested JSON.'],
    faq: [
      { q: 'Why was first_name split into two levels?', a: 'You chose underscore as the separator, and that key contains one. Use a dot or a double underscore in your keys instead.' },
      { q: 'Can I paste lines such as a.b=1?', a: 'No, the input has to be JSON, for example {"a.b": 1}. For a .properties file, Properties to JSON reads that form.' },
    ],
  },
  'json-escape': {
    about:
      'A JSON string cannot contain a raw line break or a bare double quote. Paste any text, such as a message, an HTML snippet, a Windows path or even another JSON document, and get a version that is safe between quotes. A quote becomes \\", a backslash becomes \\\\, a new line becomes \\n. You can have the outer quotes added, and turn all non-English characters into \\u codes for systems that accept only ASCII.',
    steps: ['Paste or type the text.', 'Tick Wrap in double quotes to get a complete JSON value.', 'Tick Escape non-ASCII only if the receiving system needs it.', 'Copy the result into your JSON.'],
    faq: [
      { q: 'Do I need to escape Hindi or emoji?', a: 'No, JSON allows them as they are when the file is UTF-8. The \\u form is only for old systems.' },
      { q: 'How do I put JSON inside JSON?', a: 'Paste the inner JSON here and use the output, in quotes, as the value. Minify it first to avoid a long row of \\n.' },
      { q: 'Are single quotes and slashes escaped?', a: 'No, JSON does not require it. Only double quotes, backslashes and control characters have to change.' },
    ],
  },
  'json-unescape': {
    about:
      'Logs often show a message or a full JSON document as one string full of \\n and \\". Paste it, with or without the outer quotes, and read it as normal text again. New lines and tabs become real ones, and codes such as \\u0928\\u092e turn into the letters नम. If the result is itself JSON, you can copy it into a formatter. Text that was escaped twice needs two rounds.',
    steps: ['Paste the escaped string.', 'Read the plain text on the other side.', 'If backslashes are left, press the arrow button to run the output through once more.'],
    faq: [
      { q: 'Why do I get "not a valid JSON string"?', a: 'A backslash is followed by something JSON does not know, such as \\x or \\d. This happens with regular expressions and with paths that were never escaped.' },
      { q: 'Does it decode &quot; or %20 as well?', a: 'No, those are HTML and URL codes. They need an HTML entity decoder or a URL decoder.' },
    ],
  },
  'json-path': {
    about:
      'JSONPath picks values out of a JSON document the way a path picks a file. Type an expression and see the matches, with the number found. The sample is a small bookshop: $.books[?(@.price < 1000)].title lists the titles under 1000, and $..author finds every author at any depth. Buttons with ready examples show the common forms. You can return the values, their exact paths or both, which helps when you write a test or an automation step.',
    steps: ['Try the sample bookshop, or put your own JSON in its place.', 'Type an expression, or start from one of the example buttons.', 'Choose Values, Paths or Paths and values.', 'Copy or download the result.'],
    faq: [
      { q: 'What does the double dot mean?', a: 'It searches at every depth. $..price returns all prices, wherever they are in the document.' },
      { q: 'How do I filter a list?', a: 'Use [?( )] with @ for the current item, for example $.books[?(@.inStock)]. Text values need quotes: [?(@.language == "Hindi")].' },
      { q: 'Why does my expression work here but not in another program?', a: 'Programs differ in how they handle filters, slices and functions. Simple paths are the same everywhere, so test filters where they will run.' },
    ],
  },
  'json-to-typescript': {
    title: 'JSON to TypeScript Interface Generator',
    about:
      'Paste a sample response and get TypeScript types for it. Every nested object becomes its own interface, named after its key. When you paste a list, all records are read together: a field that some of them lack is marked with ?, and a field that is sometimes null gets | null. Choose interface or type, a name for the root, export and readonly. The types describe your sample, so add rare cases yourself.',
    steps: ['Paste JSON, ideally a list with several records.', 'Enter a Root type name such as User.', 'Choose interface or type, and tick export or readonly.', 'Copy the code or download types.ts.'],
    faq: [
      { q: 'Why is a field typed as unknown[]?', a: 'The list was empty in your sample, so its items cannot be known. Paste a record where that list has values.' },
      { q: 'Are dates turned into Date?', a: 'No, JSON has no date type, so they arrive as string. Convert them in your code after parsing.' },
      { q: 'Do these types check data when the program runs?', a: 'No, TypeScript types disappear when the code is compiled. For a check at run time, generate a Zod or JSON Schema version.' },
    ],
  },
  'xml-to-json': {
    about:
      'Read an RSS feed, a SOAP reply or an old export as JSON. Elements become keys, repeated elements become a list, and attributes are kept under names that start with @_, so <price currency="INR">350</price> gives both the value and the currency. If the XML is broken, you see the line and column of the first problem. Comments and the XML declaration are left out of the result.',
    steps: ['Paste the XML or press Open.', 'Keep or drop attributes, and change their prefix if you like.', 'Untick Convert numbers & booleans if every value should stay text.', 'Copy the JSON or download it.'],
    faq: [
      { q: 'Why is one item an object and several items a list?', a: 'XML does not say which elements can repeat, so a single one is not put in a list. Tick Always use arrays to get the same shape each time.' },
      { q: 'What happens to 007 or +919820012345?', a: 'They stay text, as does a number too long to be stored exactly. Other numbers are converted, so 1.50 becomes 1.5. Untick Convert numbers & booleans to keep everything as written.' },
      { q: 'What is #text in the output?', a: 'It holds the text of an element that also has attributes, because the two need separate keys.' },
    ],
  },
  'json-to-xml': {
    about:
      'Some banks, government systems and older services still ask for XML. Paste JSON and get an indented document. Each key becomes an element, a list becomes repeated elements, and keys that start with @_ become attributes. If the JSON has one top key, that key is used as the root element. Otherwise a root is added, and you can name it. Characters like & and < are escaped, and spaces in key names change to underscores.',
    steps: ['Paste the JSON, or open a .json file.', 'Type a Root element name, or leave it on auto.', 'Rename keys with the prefix @_ where you need attributes.', 'Copy the XML or download data.xml.'],
    faq: [
      { q: 'How do I give an element both an attribute and text?', a: 'Use an object with both: {"price": {"@_currency": "INR", "#text": 350}} becomes <price currency="INR">350</price>.' },
      { q: 'Why are my list entries called item?', a: 'A list at the top level has no name for its entries, so item is used. Wrap it as {"books": {"book": [...]}} to name them yourself.' },
      { q: 'Will the result pass an XSD check?', a: 'Not by itself. A schema can require a certain order, namespaces and types, so compare the output with the sample file you were given.' },
    ],
  },
  'toml-to-json': {
    about:
      'TOML is pleasant to edit but many scripts read only JSON. Paste a Cargo.toml, a pyproject.toml or your own settings and get the same structure as JSON: [tables] become objects and [[tables]] become a list of objects. If the file has an error, the message tells you where it is. It is also a quick way to see how a TOML file with many sections is really nested.',
    steps: ['Paste the TOML or press Open to load a file.', 'Pick an indent of 2 or 4 spaces.', 'Copy the JSON or download data.json.'],
    faq: [
      { q: 'What happens to dates?', a: 'JSON has no date type, so they become text in ISO form. since = 2021-04-01 gives "2021-04-01".' },
      { q: 'Are comments kept?', a: 'No, JSON cannot hold them. Keep the TOML as your main file if the comments matter.' },
      { q: 'What is the difference between [name] and [[name]]?', a: 'Single brackets start one table, which is an object in JSON. Double brackets add an entry to a list, so two [[plugins]] blocks become a list with two objects.' },
    ],
  },
  'json-to-toml': {
    about:
      'Turn settings kept as JSON into a TOML file that is easier to read and edit. Nested objects become [tables], lists of objects become [[tables]], and simple values stay at the top. It suits a move of project settings to a tool that reads TOML. Two things in JSON have no match in TOML: a null value and a list at the very top. In both cases you get a message that says what to change.',
    steps: ['Paste a JSON object or press Open.', 'Fix what the message asks for, such as null values.', 'Copy the TOML or download config.toml.'],
    faq: [
      { q: 'What should I do with null values?', a: 'Remove the key, which is the usual way to say "not set" in TOML, or use an empty string if the program needs the key.' },
      { q: 'How do I convert a list?', a: 'Put it under a key first, for example {"items": [...]}. TOML files always start from a table, never from a list.' },
      { q: 'Will dates be real TOML dates?', a: 'No, a date is text in JSON and stays in quotes. Remove the quotes by hand if your program expects a date.' },
    ],
  },

  // ---------------------------------------------------------------- Excel
  'excel-viewer': {
    title: 'XLSX and XLS Viewer: Open Excel Files',
    about:
      'Someone sent you a spreadsheet and you have no Excel at hand. Drop the file to read it, with each sheet as a tab and the usual A, B, C column letters. It opens .xlsx, .xls, .xlsm, .xlsb, .ods and .csv. You see the values as they were formatted, such as 25.6% or 15/01/2024, but not colours, charts or pictures. Dates in the default short format appear as 2024-01-15. A formula shows its last saved result. Any sheet can be saved as CSV or JSON.',
    faq: [
      { q: 'Can I open a file that has a password?', a: 'No. Open it in Excel with the password, take the password off and try again.' },
      { q: 'Can I edit cells here?', a: 'No, this page is for reading. Download the sheet as CSV and edit it in CSV Studio if you need changes.' },
      { q: 'Do macros in an .xlsm file run?', a: 'No, only the data is read. That makes it a careful way to look inside a file you do not fully trust.' },
    ],
  },
  'excel-to-csv': {
    title: 'Excel (XLSX) to CSV Converter',
    about:
      'A workbook can hold many sheets, a CSV only one table, so each sheet becomes its own file and several are packed in a ZIP. Pick comma, semicolon or tab as the separator, and add a UTF-8 mark if the CSV will be opened in Excel again. Older .xls files and .ods from LibreOffice work too. The CSV has the full values: 1234.5678 even if the cell shows 1,234.57, and dates as 2024-01-15. A formula gives its result, and colours are left out.',
    steps: ['Drop the workbook or click to choose it.', 'Choose all sheets or only the first one.', 'Set the Delimiter, and tick the BOM option for Excel.', 'Press Convert to CSV, check the preview and download.'],
    faq: [
      { q: 'Can I keep the rounding and the ₹ or % signs?', a: 'Yes. Tick Write values as the sheet shows them. Without it a cell that shows 25% gives 0.25, which other programs can calculate with.' },
      { q: 'Why are my dates written as 2024-01-15?', a: 'With the year first nobody can mix up day and month, and the dates sort correctly. For dd/mm/yyyy, give the cells that format in Excel and tick Write values as the sheet shows them.' },
      { q: 'What happens to empty rows?', a: 'Rows without any value are skipped, so row numbers in the CSV can differ from the sheet.' },
      { q: 'Can I convert several workbooks at once?', a: 'One workbook at a time. All its sheets are converted together.' },
    ],
  },
  'csv-to-excel': {
    title: 'CSV to Excel (XLSX) Converter',
    about:
      'Opening a CSV directly in Excel can drop leading zeros or garble Hindi and accented names. Make a proper .xlsx here and that does not happen: numbers are stored as numbers, while codes such as 011001 stay text. Add several CSV files and each becomes a sheet named after its file. Columns are set to a fitting width, and the header row has filter buttons and stays in view while you scroll.',
    steps: ['Drop one or more CSV files and put them in the order you want the sheets.', 'Leave Store numbers as numbers on, unless every cell should stay text.', 'Enter a Workbook name if you like.', 'Press Create Excel file and download it.'],
    faq: [
      { q: 'Why can I not add up a column with values like 1,250?', a: 'Commas inside a value keep it as text. In Excel, select the column and replace the comma with nothing to get numbers.' },
      { q: 'Are dates recognised?', a: 'They are written as text, exactly as in the CSV. Use Text to Columns in Excel, with the date option, to turn a column into real dates.' },
      { q: 'How many rows can one sheet hold?', a: 'Excel allows 1,048,576 rows on a sheet. For a longer file you get a message, so split the CSV first.' },
    ],
  },
  'excel-to-json': {
    about:
      'Keep data in a spreadsheet and use it in code. The first row gives the keys and each row below becomes an object, for example {"id": 1, "name": "Asha"}. Choose the first sheet only, or all sheets as one object with the sheet names as keys. Rows can also be plain arrays. It works well for product lists, translations and test data that a colleague maintains in Excel.',
    steps: ['Drop the Excel or ODS file.', 'Choose Objects or Arrays, and the first sheet or all of them.', 'Untick Pretty print for a compact file.', 'Press Convert to JSON, then copy the text or download it.'],
    faq: [
      { q: 'Do I get rounded numbers or the full value?', a: 'The full value. A cell that shows 1,234.57 gives 1234.5678, and 25% gives 0.25. Untick Keep numbers & booleans typed to get the text as the sheet shows it.' },
      { q: 'What if the table does not start in the first row?', a: 'The first row with any value is used for the keys. Delete title rows above the header before you convert.' },
      { q: 'How do I get nested objects?', a: 'The output is flat. Name the columns with dots, such as address.city, save the sheet as CSV and use CSV to JSON with the option for nested headers.' },
    ],
  },
  'json-to-excel': {
    title: 'JSON to Excel (XLSX) Converter',
    about:
      'Give JSON data to someone who works in Excel. A list of objects becomes a sheet with one row per record and the keys as headers. If your JSON is an object with several lists, such as {"Customers": [...], "Orders": [...]}, each list gets its own sheet with that name. Nested objects are spread over columns like address.city. Numbers and true/false keep their type, and a preview of every sheet appears before you download.',
    steps: ['Paste the JSON, or press Open to load a .json file.', 'Choose Auto for several sheets or Always one sheet.', 'Leave Flatten nested objects on to get separate columns.', 'Press Create Excel file, check the preview and download data.xlsx.'],
    faq: [
      { q: 'How are lists inside a record written?', a: 'Simple values are joined in one cell with a semicolon, such as admin; beta. Lists of objects are written as JSON text.' },
      { q: 'Can I name the sheets?', a: 'Yes, the keys of the outer object become the sheet names. Excel allows 31 characters, so longer names are cut.' },
    ],
  },

  // ---------------------------------------------------------------- statistics
  'statistics-calculator': {
    title: 'Mean, Median, Mode and Variance Calculator',
    about:
      'Paste a column of marks, prices or measurements and get the full summary: count, sum, mean, median, mode, range, variance and standard deviation in both the sample and the population form. Below that are quartiles, IQR, skewness, kurtosis, geometric and harmonic mean, outliers and the sorted list. The histogram shows the shape that the figures alone hide. For 10, 12, 14 and 16, the mean and the median are both 13 and there is no mode.',
    faq: [
      { q: 'Why is there no mode for my numbers?', a: 'The mode is the value that appears most often. If each value occurs once, there is none. If several values tie, up to five of them are listed.' },
      { q: 'Why is 1,234 counted as two numbers?', a: 'A comma separates values by default. Tick Commas are thousands separators to read it as one number. It covers 1,234,567 as well as 1,50,000.' },
      { q: 'When is the median better than the mean?', a: 'When a few values are far from the rest. One very high salary lifts the mean a lot but hardly moves the median.' },
    ],
  },
  'standard-deviation': {
    about:
      'Standard deviation tells you how far values usually lie from their mean. Enter your numbers and the page shows the answer together with the working: the mean, each difference, its square, the sum and the final root, in the way you would write it in an exam. For 2, 4, 4, 4, 5, 5, 7, 9 the mean is 5, the population value is 2 and the sample value is about 2.14.',
    steps: ['Type or paste your numbers, separated by commas, spaces or new lines.', 'Choose Sample (n − 1) or Population (N).', 'Read the result, then follow Step by step and the Working table.'],
    faq: [
      { q: 'Should I use sample or population?', a: 'Population if your numbers are the whole group, such as the marks of every student in one class. Sample if they are a part used to say something about a larger group.' },
      { q: 'Which Excel function gives the same answer?', a: 'STDEV.S matches the sample option and STDEV.P matches the population option.' },
      { q: 'What does a large value mean?', a: 'The numbers are spread out. Compare it with the mean: a deviation of 5 is small for values near 1,000 and large for values near 10.' },
    ],
  },
  'percentile-calculator': {
    title: 'Percentile and Quartile Calculator',
    about:
      'Enter a list and ask two kinds of question. Which value sits at the 90th percentile? And where does a certain value stand among the others? You also get Q1, the median, Q3, the IQR and a table from P1 to P99. Three methods are offered, because textbooks and programs differ: for 10, 20, 30, 40, 50 the 90th percentile is 46 with the Excel inclusive method and 50 by nearest rank.',
    steps: ['Paste your numbers in the Data box.', 'Choose the Method your course or report asks for.', 'Type a percentile such as 90 to get the value at that point.', 'Type a value on the other side to get its percentile rank.'],
    faq: [
      { q: 'Is a percentile the same as a percentage?', a: 'No. 85 percent means you got 85 out of 100 marks. The 85th percentile means you did better than about 85 percent of the people in the list.' },
      { q: 'Which method should I choose?', a: 'Linear matches PERCENTILE.INC in Excel and is the most common. Nearest rank always returns a value that is really in your list.' },
      { q: 'Why do I see a dash instead of a number?', a: 'The exclusive method cannot give very low or very high percentiles for a short list. Add more data or switch the method.' },
    ],
  },

  // ---------------------------------------------------------------- mock data
  'mock-data-generator': {
    title: 'Fake Data Generator: JSON, CSV and SQL',
    about:
      'Fill a demo, a test or an empty database with data that looks real. Pick users, orders, products, employees, companies or bank transactions, ask for up to 50,000 rows, and take them as JSON, CSV, SQL, TypeScript, JSON Lines or XML. Names and places can be Indian, global or mixed. The SQL output includes a CREATE TABLE statement. With the same seed you get the same rows again, so a test that failed yesterday can be repeated today.',
    faq: [
      { q: 'Are these real people?', a: 'No, names, cities and numbers are picked at random from built-in lists. A made-up contact number could still belong to someone, so never call or message them.' },
      { q: 'How do I get different data each time?', a: 'Clear the Seed box and press Regenerate. With a seed in the box the result stays the same on purpose.' },
      { q: 'Can I choose my own columns?', a: 'Not here, the six datasets have fixed fields. Mock CSV Generator lets you design the columns.' },
    ],
  },
  'mock-csv': {
    title: 'Random CSV Generator with Fake Data',
    about:
      'Design a table and fill it with invented rows. Each column has a name, a type and, where it makes sense, a range: Integer with 18-70, Date with 2024-01-01..2024-12-31, or One of a list with free|pro|business. Thirty types are available, from names and PIN codes to UUIDs and prices. A share of the cells can be left empty to see how your import copes with gaps. Names and emails in a row belong together.',
    steps: ['Edit the sample columns, or press Add column.', 'Choose a type for each and fill in its range or list.', 'Set Rows, Names & places and the Delimiter.', 'Check the preview, then download CSV or JSON.'],
    faq: [
      { q: 'How many rows can I make?', a: 'Up to 100,000 in one go. That is enough to test paging, sorting and most import screens.' },
      { q: 'Why does the email not match the name?', a: 'It follows the name only if the name column comes before it. Move the name column up with the arrow.' },
      { q: 'How do I get the same file again?', a: 'Note the seed. The same seed with the same columns and settings always gives the same rows.' },
    ],
  },
  'mock-json': {
    title: 'Random JSON Generator from a Template',
    about:
      'Your app expects a certain JSON shape, and ready-made datasets never fit it. Write that shape as a template and put placeholders where data should go: "{{city}}", "{{int 18 65}}", "{{pick free|pro|business}}". A list that starts with "{{repeat 5}}" is filled with five records. A placeholder that stands alone in its quotes gives a real number or true/false, not text. Nesting can go as deep as your own data does.',
    steps: ['Edit the template, or replace it with a sample of your own JSON.', 'Swap values for placeholders from the list below the box.', 'Set the number in {{repeat}} and choose Names & places.', 'Press Regenerate for new values, then copy or download.'],
    faq: [
      { q: 'Can the number of records vary?', a: 'Yes, give repeat two numbers. {{repeat 2 6}} creates between two and six records.' },
      { q: 'How do I combine placeholders with text?', a: 'Write them in one string, such as "Order {{index 1}} for {{firstName}}". The result is always text in that case.' },
      { q: 'What does "Unknown placeholder" mean?', a: 'The name inside the braces is not on the list, often because of a typing mistake. Names of placeholders are not case sensitive.' },
    ],
  },
} satisfies SeoFile;
