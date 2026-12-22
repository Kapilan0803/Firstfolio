# Firstfolio · Resume Builder

A resume builder for students and recent graduates. The app runs in a modern browser with HTML, CSS and JavaScript. You can use it without an account, API key or database.

## Run from this repository

Open [dist/index.html](dist/index.html) from your local clone in Chrome or Edge. The app uses 44 templates, a one-page layout engine, local PDF, DOCX and TXT import, and a job-specific ATS checklist. All resume drafts stay in the browser.

For local development with Python on Windows, run this command from the repository root.

```powershell
py -m http.server 8000 --bind 127.0.0.1 --directory dist
```

Visit [localhost](http://127.0.0.1:8000/) and press Ctrl+C in the terminal to stop the server. On macOS or Linux, use `python3` in place of `py`.

The app source and its bundled assets are in [dist](dist/). Run `node test.cjs` with Node.js 20 or later to test the project. Run `py package.py` after edits to rebuild the offline archive that visitors can download from Help.

## Run the standalone ZIP on Windows

1. Download [Firstfolio-Source.zip](dist/Firstfolio-Source.zip) and extract it using **Extract All**.
2. Open the extracted folder in VS Code to see the source.
3. Double-click **index.html** to run the app in Chrome or Edge. Keep the other files and folders beside it.

For local development with Python installed, open PowerShell in the extracted folder and run `py -m http.server 8000 --bind 127.0.0.1`. Open [localhost](http://127.0.0.1:8000/) in your browser. Use Ctrl+C to stop the server.

## Build a resume

1. Choose **New resume**. Start blank, use a fictional software engineer or data analyst example, or duplicate a resume. On a phone, open **More** first.
2. Enter your own name and contact details. Replace all example text. Use only accurate skills, dates, grades and results.
3. Open the education, skills and project sections. In project and internship descriptions, start a new line for each bullet. Use **Reorder** to move sections and **Add section** for coursework, volunteering, languages or awards.
4. Choose a template and open **Design** to adjust font, color, margins, paper size or spacing. A template change resets the accent color. Your chosen font and entries stay in place. Choose **Templates → New** for the 12 latest layouts or **Compact** for a longer draft.
5. In **ATS check**, paste the job description. Review which terms are present and make edits that reflect your experience.
6. Open **Download** to export a text-based PDF matching the preview, an editable Word document with simplified formatting, plain text or a Firstfolio JSON backup. If the employer specifies a format, use it.

## Update from an old resume

1. Choose **Import resume** at the top of the editor, or **More → Import old resume** on a phone. You can also open it from **New resume** or **Resumes**.
2. Select or drop a PDF with selectable text, a Word DOCX or a TXT file. You can also choose **Paste text**. The reader runs locally. It accepts files up to 10 MB, up to 15 PDF pages, and up to 60,000 characters and 1,500 lines of extracted text.
3. Review the detected contact details and sections. Open a section with its arrow to edit its title, content or category. Clear any checkboxes for sections you want to skip. To correct the raw text or split a block, choose **Edit source text**, put headings on separate lines and review again.
4. **Start fresh** creates a new draft with just the selected details and your current design. **Update current resume** replaces matching sections and filled contact fields in a copy of the current draft. It keeps unselected sections and fields missing from the import. Both choices preserve the original under **Resumes**.
5. Check dates, names, bullet breaks, links, project titles and any remaining sample text in the editor before exporting. A PDF with multiple columns, text boxes, icons or an unusual layout may need manual correction. The importer reads content and applies the selected Firstfolio design.

Convert older .doc files to .docx first. For scans and photos, use text recognition (OCR) and paste the result. A Firstfolio JSON backup restores exact editor fields using **Resumes → Import backup**.

## Latest templates

The 12 new Firstfolio designs draw on common layout styles in [Enhancv's gallery](https://enhancv.com/resume-templates/).

| Layout | Firstfolio designs |
| --- | --- |
| Two columns | Duet, Forte |
| Left or right sidebar | Terra, Studio, Harbor |
| Timeline | Chronicle, Lineage, Relay (two columns) |
| Centered academic and traditional | Ivy, Concord |
| Creative | Prism |
| Compact | Sprint |

With a two-column design, open any section in **Editor** and select **Main column** or **Sidebar**. Reordering changes the order within each column. If a column is empty, the populated column takes the full width. **Download → Single-column PDF** provides a one-page version in editor order for job portals. Normal PDF downloads retain the visual layout. Word downloads always use a simplified single column.

## One-page fit

All 44 templates fit visible sections onto one A4 or Letter page. Firstfolio measures your text and adjusts spacing, margins and headings before reducing the font size. No rewriting is involved. It restores the original settings when space allows. Check the fitted size beside the preview or in **Design**. Below 10 pt, the builder warns you and adjusts the readability score. Shorten a long summary or remove less relevant details if your text becomes hard to read.

The direct PDF has fixed page geometry. Word exports are editable, so their layout can change with installed fonts, program settings and later edits.

## Calibri

In **Design**, choose **Typography**, then **Font family** and **Calibri**. Word files request Calibri. On a device with Calibri installed, choose **Download** and **Print or save as PDF** for a PDF using the local font. In the print dialog choose **Save as PDF**, use the same paper size as the preview and turn off browser headers and footers. If your browser cannot access Calibri it uses Carlito. **Quick PDF** always embeds Carlito for Calibri text. The project bundles the open-source Carlito font and its license.

## Your data

Drafts, including job descriptions, are stored only in this browser's local storage. They are separate across devices, browsers, websites and local copies. Clearing browsing data can remove drafts. Private browsing or opening a local file may limit storage. Use a JSON backup to keep an editable copy. Restore it from **Resumes** with **Import backup**. Store backups privately. The app has no tracking scripts and makes no external API requests.

## Reading the ATS check

This local checklist estimates readiness. All templates use selectable text. The checklist assesses content and readability. If an application form mixes up columns, use the single-column PDF or a single-column layout. No template guarantees an employer score, interview or job. The bundled examples score 92 without a job description under the scoring rules below.

| Check | Points |
| --- | ---: |
| Name and target role | 8 |
| Email and phone | 10 |
| Location and profile URL | 5 |
| Education, institution and graduation year | 14 |
| Summary of 20 to 80 words | 8 |
| Five or more distinct skills | 10 |
| A project, internship or volunteering entry with a title and at least eight words about the work | 14 |
| At least two lines starting with recognized action verbs | 7 |
| A numeric detail in a work or project bullet | 8 |
| At least three populated sections, name, 10 pt or larger fitted body text and a single page | 8 |
| Job keyword coverage | 8 |

Job comparison counts up to 24 distinct non-filler terms by frequency. It uses case-insensitive word matching with a few spelling normalizations. Fewer than three terms give zero points. Otherwise the score is eight times the fraction of terms found, rounded down. A 60% match passes that checklist item. This method cannot interpret context, judge whether a result is true or predict a specific employer's ranking.

The PDF fonts primarily support Latin text. For characters that the bundled fonts cannot display, the app offers Word or plain text to preserve the original text. Use Word for a script such as Tamil, choose a compatible font and save the document as a PDF there if needed.

## Project guide

| File | Purpose |
| --- | --- |
| index.html | App structure and local script loading |
| styles.css | Desktop editor, mobile navigation and preview |
| app.js | Editing, history, sorting, local drafts, reports and backup import |
| model.js | Example resumes, 44 templates, keyword matching and scoring |
| layout.js | Word wrapping, one-page fitting and SVG preview |
| export.js | PDF font embedding, text mapping and editable DOCX generation |
| read-resume.js | Local text, Word and PDF readers |
| import-model.js | Contact and section detection, typed data and selective merge |
| import-ui.js | Drag and drop, paste, review and import dialog |
| vendor | Bundled PDF.js 5.6.205 legacy build adapted for local scripts. Apache 2.0 license in licenses/pdfjs.txt |
| fonts.js | Bundled TrueType data and glyph metrics |
| icons.js | Lucide icon paths |
| ui and licenses | Interface font and third-party notices |
| test.cjs | Automated regression checks |

## Optional tests

With Node.js 20 or later installed, run `node test.cjs` from the extracted project folder. No npm install is required. To write sample PDFs and DOCX files for inspection, run `node test.cjs samples`.

The tests check both example resumes across 44 templates, import parsing, selective updates, column order, Word archive reading, one-page A4 and Letter layouts, Calibri selection, a 100-bullet stress case, hidden sections, job matching, PDF and Word file signatures, page bounds and the unsupported-character fallback.
"# Firstfolio" 
