const { test, expect } = require('@playwright/test');
const xlsx = require('xlsx');
const path = require('path');

// Step 1: Load Excel file
const excelPath = path.resolve(__dirname, '../data/Book1.xlsx');
console.log('Reading Excel file from:', excelPath);

let workbook;
try {
  workbook = xlsx.readFile(excelPath);
} catch (err) {
  console.error('Failed to read Excel file:', err);
  process.exit(1);
}

const sheet = workbook.Sheets[workbook.SheetNames[0]];
let rawRows = xlsx.utils.sheet_to_json(sheet, { defval: '' }); // defval ensures empty cells are read as ''

// Step 2: Normalize headers and map to required keys
let sentences = rawRows.map((row, idx) => {
  const normalizedRow = {};
  for (const key in row) {
    const cleanKey = key.toString().trim().toLowerCase(); // normalize
    normalizedRow[cleanKey] = row[key].toString().trim();
  }
  return {
    TC_ID: normalizedRow['tc id'] || normalizedRow['tc_id'] || '',           // handles variations
    Input: normalizedRow['input'] || '',
    Expected: normalizedRow['expected output'] || normalizedRow['expected'] || ''
  };
});

// Step 3: Filter invalid rows and remove duplicates
const validSentences = [];
const seen = new Set();

sentences.forEach((s, idx) => {
  if (!s.TC_ID || !s.Input) {
    console.warn(`Skipping row ${idx + 2} – missing TC_ID or Input`);
    return;
  }

  const title = `${s.TC_ID} - ${s.Input}`;
  if (seen.has(title)) {
    console.warn(`Skipping duplicate test: ${title}`);
    return;
  }

  seen.add(title);
  validSentences.push(s);
});

if (validSentences.length === 0) {
  console.warn('No valid test cases found in Excel. Exiting tests.');
}

// Step 4: Create Playwright tests
test.describe('Singlish to Sinhala Excel-driven tests', () => {
  for (const s of validSentences) {
    test(`${s.TC_ID} - ${s.Input}`, async ({ page }) => {
      await page.goto('https://www.swifttranslator.com/');

      await page.fill('#sourceText', s.Input);
      await page.click('#translateButton');

      const result = await page.textContent('#resultText');
      expect(result?.trim()).toBe(s.Expected?.trim());
    });
  }
});
