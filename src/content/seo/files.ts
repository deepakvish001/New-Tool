import type { SeoFile } from './types';

export default {
  'file-hash': {
    title: 'MD5 & SHA-256 Checksum Calculator for Files',
    about:
      'Download pages for operating systems, drivers and firmware often print a long SHA-256 or MD5 string next to the file. Hash your copy here and compare the two: if one byte changed on the way, the whole string is different. The tool shows MD5, SHA-1, SHA-256 and SHA-512 for every file you add, and paste-in checking tells you which of the four matched. Each file is read into memory in one go, so on a phone very large files may be too much.',
    steps: [
      'Drop one or more files. All four checksums are calculated right away.',
      'Paste the published checksum into "Compare with expected hash".',
      'Look for the badge next to the file name: "Matches SHA-256" (or another type) means the file is intact, "No match" means it is not the same file.',
    ],
    faq: [
      { q: 'Which checksum should I compare, MD5 or SHA-256?', a: 'Use the one the download page publishes. If it lists several, choose SHA-256: MD5 and SHA-1 still catch accidental damage, but files can be made on purpose to share the same MD5.' },
      { q: 'The checksum does not match. What now?', a: 'Download the file again, because an interrupted download is the usual reason. Also check that you copied the checksum for the same version. If it still differs, do not install the file.' },
      { q: 'Does renaming a file change its checksum?', a: 'No. Only the content is hashed, so the name, folder and date make no difference.' },
    ],
  },
  'file-inspector': {
    title: 'File Information Viewer: Type, Size, Hash',
    about:
      'One report for one file. It names the real type from the first bytes and warns when the extension disagrees, then lists the exact size, the modified date, both MIME types, MD5, SHA-1 and SHA-256, and a dump of the first bytes. Images also show their pixel size; text files show line count and line endings. The entropy figure, from 0 to 8 bits per byte, hints at what is inside: plain text sits low, while zipped, encrypted or media data comes close to 8.',
    steps: [
      'Drop a file, or click to choose one. The report appears without pressing anything.',
      'Read the detected type first, and any warning about a mismatched extension.',
      'Copy a checksum from the Checksums panel, or save the first bytes with "Hex dump".',
    ],
    faq: [
      { q: 'What does high entropy mean?', a: 'It means the bytes look random. That is normal for JPG, MP4 and ZIP files, which are already compressed. A text or CSV file with entropy near 8 is suspicious, because real text is much more repetitive.' },
      { q: 'Does it show EXIF data such as the camera or location?', a: 'No. For photos it shows the type, pixel size, date and checksums only. The Image Metadata Viewer tool reads EXIF.' },
    ],
  },
  'file-type-detector': {
    title: 'File Type Checker: Identify Unknown Files',
    about:
      'Someone sends "document.dat", or a photo that no app will open. Add the files here and the table shows what each one is, its MIME type and the extension it should have. A mismatch such as a PDF saved as .jpg is marked "should be .pdf", so you can rename it and open it. Several files can be checked together and the result saved as CSV. A web page or text saved as .jpg or .pdf is marked too. Otherwise text is accepted under any extension.',
    steps: [
      'Drop all the files you are unsure about. They are checked at once.',
      'Compare the "Detected type" and "Expected extension" columns.',
      'Rename any file marked "should be ..." on your device, or save the table with "CSV".',
    ],
  },
  'zip-browser': {
    title: 'ZIP File Viewer: See Contents, No Extracting',
    about:
      'DOCX, XLSX, EPUB, JAR and APK files are ZIP archives under another name. This tool opens any of them as a folder tree and shows, for every entry, the real size, the packed size, the space saved, the method and the date. Click a file to preview text, images or the first bytes. Only the file list is read at first, so a big archive opens quickly. It also warns about encrypted entries and unsafe paths. RAR and 7Z archives are different formats: use the RAR extractor for those.',
    steps: [
      'Drop a ZIP, JAR, APK, DOCX or EPUB file.',
      'Open folders in the tree, type in "Filter by name", or sort by size or compression.',
      'Click a file to see its details and a preview.',
      'Press "Export list (CSV)" to save the full list of contents.',
    ],
    faq: [
      { q: 'How do I take a file out of the archive?', a: 'This tool only looks. Open the same file in the ZIP Extractor, where you can tick files and download them.' },
      { q: 'Can I see what is inside a password-protected ZIP?', a: 'You can see the names, sizes and dates, because a normal ZIP does not hide them. The locked files themselves cannot be previewed.' },
      { q: 'Why is a Word file so large?', a: 'Open the DOCX here as it is and sort by size. Pictures in the word/media folder are usually what takes the space.' },
    ],
  },
  'zip-create': {
    title: 'Create ZIP File: Compress Files and Folders',
    about:
      'Pack a folder of scans, assignments or project files into one attachment. Folders keep their structure unless you untick that option. The default "Smart" setting compresses documents and text but stores JPG, MP4 and other already-compressed files as they are, because squeezing them again costs time and saves almost nothing. The message at the end shows the size before and after. Empty folders are left out, and there is no password option, so do not rely on the ZIP to keep something secret.',
    steps: [
      'Press "Choose folder" or "Choose files", or drop them on the page. You can add more later.',
      'Remove anything you do not want with the x next to it, and set the ZIP file name.',
      'Leave Compression on Smart, or choose "No compression" for speed.',
      'Press "Create ZIP". The download starts when it is ready.',
    ],
    faq: [
      { q: 'Why is my ZIP almost as big as the original files?', a: 'Photos, videos, music and most PDFs are already compressed, so a ZIP can only bundle them. To make them smaller, compress the images or the PDF first.' },
      { q: 'Can I put a password on the ZIP?', a: 'No, this tool makes ordinary ZIP files without encryption. Use a desktop archive program if you need a password.' },
      { q: 'What happens to two files with the same name?', a: 'Both are kept: the second gets a number, such as report (2).pdf. Only the same file added twice is skipped. Files from different folders keep their names, because their paths differ.' },
    ],
  },
  'batch-rename': {
    title: 'Bulk Rename Files With Numbers and Dates',
    about:
      'Turn IMG_9.JPG, IMG_10.JPG and IMG_100.JPG into Goa-001.jpg, Goa-002.jpg and Goa-003.jpg by typing the pattern Goa-{n:3}. Patterns can use the old name, a padded number, the file date, the folder name or the size, and you can add find and replace, letter case and space rules on top. Every new name is listed before you download, and clashing names get a number added. A browser cannot rename files on your disk, so you receive renamed copies in a ZIP.',
    steps: [
      'Drop the files or a whole folder.',
      'Type a pattern such as {date}_{name} or Trip-{n:3}, and set find and replace, letter case or spaces if needed.',
      'Pick the "Numbering order": by name, by date, by size or as added.',
      'Check the preview list, then press "Download renamed files (ZIP)".',
    ],
    faq: [
      { q: 'How do I number files 001, 002, 003?', a: 'Use {n:3} in the pattern. The digit sets the width, so {n:2} gives 01 and {n:4} gives 0001. "Start number" and "Step" control where counting begins and how far it jumps.' },
      { q: 'Is {date} the date the photo was taken?', a: 'It is the modified date of the file, not the date stored by the camera. For untouched camera files the two are often the same, but copying or editing can change it, so look at the preview.' },
      { q: 'Will my original files change?', a: 'No. The originals stay where they are with their old names. Check the ZIP before you delete anything.' },
    ],
  },
  'duplicate-files': {
    title: 'Duplicate File Finder for Photos and Folders',
    about:
      'Phone backups and forwarded photos leave the same picture in three folders under three names. This tool finds them by content: files of equal size are compared by SHA-256, so "IMG_2041.jpg" and "IMG_2041 (1).jpg" are matched if every byte is the same, whatever they are called. Groups are sorted by how much space they waste, and the oldest copy in each is marked. Look-alike photos, or the same photo saved at another quality, are not duplicates in this sense and will not appear.',
    steps: [
      'Press "Choose folder" (or "Choose files") and pick the place to scan. You can add more folders.',
      'The scan starts by itself. If tiny files clutter the result, raise "Ignore files smaller than (bytes)" and press "Find duplicates" to run it again.',
      'Go through the groups, biggest waste first.',
      'Save "Export CSV" or "List extra copies (keep oldest)" and use the list to delete copies yourself.',
    ],
    faq: [
      { q: 'Can it delete the duplicates for me?', a: 'No. A web page is not allowed to delete files on your disk. Download the list of extra copies and remove them in your file manager.' },
      { q: 'Why were two photos that look the same not matched?', a: 'Because their bytes differ. Messaging apps recompress pictures, and editing or resizing saves a new file, so only exact copies are reported.' },
    ],
  },
  'file-compare': {
    title: 'Compare Two Files Byte by Byte',
    about:
      'Is the copy on the pen drive the same as the original? Add both files and the answer is either "identical" or the position of the first byte that differs, with the bytes around it shown side by side, the number of differing bytes, and the SHA-256 of each file. Bytes are compared at the same position. If something was inserted near the start of one file, everything after it shifts and counts as different, even though most of the content is the same.',
    steps: [
      'Drop the original under "File A" and the other file under "File B". Comparison starts when both are there.',
      'Read the result line: identical, or the byte where the first difference is.',
      'For different files, check the highlighted bytes and the table of ranges below.',
    ],
    faq: [
      { q: 'Can I use this to compare two Word files or PDFs for text changes?', a: 'It will tell you whether they are the same file, not which sentence changed. Those formats are packed, so a small edit changes many bytes. Compare the copied text in a text diff tool instead.' },
      { q: 'What does the similarity percentage mean?', a: 'It is the share of bytes that are equal at the same position, measured against the longer file. A low figure does not prove the files are unrelated, because one inserted byte shifts the rest.' },
    ],
  },
  'file-size-analyzer': {
    title: 'Folder Size Analyzer: What Uses Space',
    about:
      'Pick a folder and see where the gigabytes went. Bars show each subfolder and file by size; click a subfolder to go one level deeper, and use the path above the bars to come back. Next to that are totals per file type, a size distribution and the 50 largest files with their dates. File sizes are read from the folder listing, the contents are not opened. The figures are the actual file sizes, so the space used on disk can be a little higher.',
    steps: [
      'Press "Choose folder" and select the folder to measure.',
      'Look at "Size by folder" and click the biggest bar to open it.',
      'Check "Size by file type" and "Largest files" for things you can move or delete.',
      'Press "Export CSV" for a list of every file with its size and date.',
    ],
    faq: [
      { q: 'Why is the total different from what my computer shows?', a: 'Your system may show the space on disk, which rounds every file up to whole blocks, and it may count hidden system files that the browser is not given. Some systems also use 1000 instead of 1024 bytes per KB.' },
      { q: 'Can I scan my whole drive?', a: 'Listing every file on a drive can take very long, and the browser may refuse system folders. Scan big folders such as Downloads, Pictures or Videos one at a time.' },
    ],
  },
  'folder-inspector': {
    title: 'Folder Tree Generator and File List to CSV',
    about:
      'Useful before you hand over, archive or upload a folder. The overview counts files and subfolders, groups them by kind and extension, and shows the largest and the most recently changed files. It also points out trouble: empty files, the same name used twice, paths over 200 characters, and characters that Windows does not accept. At the bottom is a text tree of the whole folder that you can save as tree.txt for a README or a report, plus a CSV list of every file.',
    steps: [
      'Press "Choose folder" or drop a folder on the page.',
      'Read the yellow note first. It lists empty files, repeated names and problem paths.',
      'Scroll to "Folder tree" and press "Download tree.txt" or "File list (CSV)".',
    ],
    faq: [
      { q: 'How do I get a list of all file names in a folder into Excel?', a: 'Choose the folder and press "File list (CSV)". The file has the path, size in bytes and modified date of every file, and opens in Excel or any spreadsheet.' },
      { q: 'Are empty folders shown in the tree?', a: 'No. The browser only hands over files, so a folder with nothing in it does not appear in the count or the tree.' },
    ],
  },
  'hex-viewer': {
    about:
      'See the raw bytes of a file as hex with the readable characters beside them. Use it to check a file header or look for text inside a binary. Jump to an offset typed as 8000 or 0x1F40, search for text or a byte pattern such as 50 4B 03 04, and switch between 8, 16 and 32 bytes per row. The data inspector reads the selected position as integers, floats, a Unix time and a UTF-8 character. It is a viewer: bytes cannot be edited or saved.',
    steps: [
      'Drop any file. The first bytes are shown at once.',
      'Type an offset and press "Go", or enter text or hex and press "Find next".',
      'Click a byte to see its value in the data inspector, or move with the arrow keys.',
      'Press "Copy bytes" to copy the selected bytes or the last match as hex.',
    ],
  },
  'file-splitter': {
    title: 'Split a Large File Into Smaller Parts',
    about:
      'Cuts any file into numbered pieces, for example video.mp4.001, video.mp4.002 and so on, when a mail service, portal or memory card will not take the whole thing. Choose a part size (25 MB by default, with presets) or a number of parts. The pieces are raw slices: a video part cannot be played until all of them are joined. A small .sha256 file is added so the joined copy can be checked. For mail, stay below the limit, since attachments grow when they are encoded.',
    steps: [
      'Drop the large file.',
      'Under "Split" choose "By part size" and enter a size or preset, or choose "Into a number of parts".',
      'Press "Split file".',
      'Press "Download all as ZIP", or "Download each part" to save them separately.',
    ],
    faq: [
      { q: 'How does the receiver put the file back together?', a: 'With the File Joiner tool, or without any tool: copy /b on Windows and cat on macOS or Linux. Both commands are under "Join without this site" with your file name filled in. In the Windows one, list the remaining parts in place of the dots.' },
      { q: 'Does splitting reduce the total size or the quality?', a: 'Neither. The parts together are exactly as large as the original, and the joined file is the same byte for byte.' },
      { q: 'Can I split a video into clips this way?', a: 'No. Parts made here will not play one by one. Use a video cutting tool if you want separate clips.' },
    ],
  },
  'file-joiner': {
    title: 'Join .001 .002 Files: Merge Split Parts',
    about:
      'You received report.zip.001, report.zip.002 and report.zip.003 and none of them opens. Add all the parts here, check the order, and get report.zip back. Parts are sorted by name and the output name is filled in for you. If the sender included a .sha256 file, drop it in too: the result is then marked as verified, or you are told that a part is missing, damaged or out of order. Without a checksum, a warning still appears when part sizes look odd.',
    steps: [
      'Drop every part at once, along with the .sha256 file if you have it.',
      'Check the list. Use the arrows to move a part, or "Sort by name".',
      'Correct the file name if needed and press "Join files".',
      'Read the result, then press the Download button.',
    ],
    faq: [
      { q: 'Can it join .part1.rar and .part2.rar files?', a: 'No, and the tool tells you so when you add them. Each RAR volume has its own header, so placing them end to end does not give a working archive. Keep all the parts in one folder and open the first one in a program that supports RAR.' },
      { q: 'Can I merge two PDFs or two MP4 files with it?', a: 'No. It puts bytes end to end, which only works for pieces cut from one file. PDFs and videos need a merge tool made for that format.' },
      { q: 'The joined file does not open. Why?', a: 'Most often a part is missing or the order is wrong. All parts except the last should be the same size, so compare the sizes in the list.' },
    ],
  },
  'text-encoding-converter': {
    title: 'Convert File to UTF-8: Encoding Converter',
    about:
      'Subtitles full of strange symbols and CSV files where names turn into à¤ or Ã© are usually fine underneath; the program guessed the wrong encoding. This tool reads the file with the right one and writes it in the encoding you need. Automatic detection covers UTF-8, UTF-16, Shift_JIS, Windows-1251 and Windows-1252. For Greek, Arabic, Thai, Chinese or Korean files, set "Current encoding" yourself and look at the preview. Hindi and other Indian scripts need UTF-8 or UTF-16 as the target.',
    steps: [
      'Drop one or more text files, such as TXT, CSV or SRT.',
      'Leave "Current encoding" on automatic, or choose it if the preview looks wrong.',
      'Choose the target under "Convert to" and press "Convert encoding".',
      'Check the preview and the "Unmappable" column, then download.',
    ],
    faq: [
      { q: 'Excel shows Hindi names as à¤ symbols. How do I fix the CSV?', a: 'Convert it to "UTF-8 with BOM (Excel-friendly)". The marker at the start of the file tells Excel to read it as UTF-8 when you open it by double-click.' },
      { q: 'Can text that already became ????? be recovered?', a: 'No. Question marks mean the characters were thrown away when the file was saved. You need an earlier copy of the file.' },
      { q: 'What if the garbled text was already saved, like cafÃ©?', a: 'Try setting the current encoding to UTF-8 and the target to Windows-1252. That reverses the most common mistake, and the result is a proper UTF-8 file again.' },
    ],
  },
  'line-ending-converter': {
    title: 'CRLF to LF Converter: Fix Line Endings',
    about:
      'Windows ends each line with two characters (CRLF), Linux and macOS with one (LF). The difference is invisible until a shell script fails with "bad interpreter", or Git marks every line as changed. Convert any number of files in one go and see a before and after count, which also reveals files that mix both styles. Optionally strip trailing spaces and tabs. By default a final newline is added when a file lacks one; untick that if the file must stay otherwise unchanged. The text encoding is kept.',
    steps: [
      'Drop the text or code files.',
      'Choose LF, CRLF or CR under "Convert to", and tick the clean-up options you want.',
      'Press "Convert line endings" and check the before and after table.',
      'Download one file, or "Download all (ZIP)" for several.',
    ],
    faq: [
      { q: 'Which one should I use, LF or CRLF?', a: 'LF for shell scripts, Docker files, servers and most code repositories. CRLF for batch files and for older Windows programs that show everything on one line without it.' },
      { q: 'Why was my file skipped?', a: 'It contains zero bytes near the start, which means it is probably not plain text, or it is larger than 512 MB. Changing line endings in a binary file would break it.' },
    ],
  },
  'file-to-data-uri': {
    title: 'Data URI Generator: Image to Base64 URL',
    about:
      'Embeds a small file directly into HTML, CSS or Markdown, so the page needs no separate request for it. Drop an icon, font or sound and copy the data: URI, or one of the ready snippets such as an img tag or an @font-face rule. Base64 makes the text about a third longer than the file. For SVG the tool uses URL-encoding instead, which often stays shorter. Keep this for files of a few kilobytes: large ones slow the page down, and anything over 25 MB is refused.',
    steps: [
      'Drop one file. The data URI is built immediately.',
      'Leave "MIME type" empty to detect it. The URL-encoding option only affects SVG files.',
      'Copy the URI itself, or copy the HTML, CSS or Markdown snippet below the preview.',
    ],
    faq: [
      { q: 'Should I use a data URI or a normal image file?', a: 'A data URI suits a tiny icon used once. For photos, or pictures shared by several pages, link the file, because the browser can cache it separately.' },
      { q: 'What does URL-encoding change in my SVG?', a: 'Line breaks become spaces and double quotes may become single ones, which looks the same and is shorter. Untick it to get the file byte for byte as Base64, the way every other file type is encoded.' },
      { q: 'Do data URIs work in emails?', a: 'Not reliably. Several mail apps block images embedded this way, so use an attached or hosted image in emails.' },
    ],
  },
  'zip-tool': { title: 'Unzip Files Online: ZIP Extractor' },
} satisfies SeoFile;
