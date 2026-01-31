import { test } from '@playwright/test';
import xlsx from 'xlsx';
import path from 'path';

// 1️⃣ Paths
const inputExcelPath = path.resolve(__dirname, '../data/Book1.xlsx');
const outputExcelPath = path.resolve(__dirname, '../data/Book1_results.xlsx');

console.log('Reading Excel file from:', inputExcelPath);

// 2️⃣ Read Excel
const workbook = xlsx.readFile(inputExcelPath);
const sheet = workbook.Sheets[workbook.SheetNames[0]];
const rawRows = xlsx.utils.sheet_to_json(sheet, { defval: '' });

// 3️⃣ Map headers
const headerMap: Record<string, string> = {
  'tc id': 'TC_ID',
  'test case name': 'Name',
  'input length type': 'LengthType',
  'input': 'Input',
  'expected output': 'Expected',
  'status': 'Status',
  'accuracy justification / description of issue type': 'Accuracy',
  'what is covered by the test': 'Coverage'
};

// 4️⃣ Normalize rows
const sentences = rawRows.map((row: any) => {
  const normalizedRow: Record<string, string> = {};
  for (const key in row) {
    const cleanKey = key.toString().trim().toLowerCase();
    if (headerMap[cleanKey]) {
      normalizedRow[headerMap[cleanKey]] = row[key].toString().trim();
    }
  }
  return {
    TC_ID: normalizedRow['TC_ID'] || '',
    Input: normalizedRow['Input'] || '',
    Expected: normalizedRow['Expected'] || ''
  };
}).filter(s => s.TC_ID && s.Input);

// 5️⃣ Prepare results array
const results: { TC_ID: string; Input: string; Expected: string; Actual: string; Status: string }[] = [];

// 6️⃣ Playwright test (loop through all rows)
test.describe('Excel-driven translation with separate output', () => {
  for (const s of sentences) {
    test(`${s.TC_ID} - ${s.Input}`, async ({ page }) => {
      // 6.1 Go to translator
      await page.goto('https://www.swifttranslator.com/');

      // 6.2 Wait for input box (increase timeout)
      await page.waitForSelector('#sourceText', { timeout: 60000 });

      // 6.3 Fill input and click translate
      await page.fill('#sourceText', s.Input);
      await page.click('#translateButton');

      // 6.4 Wait for result to appear
      await page.waitForSelector('#resultText', { timeout: 60000 });
      const actual = (await page.textContent('#resultText'))?.trim() || '';

      // 6.5 Determine pass/fail
      const status = actual === s.Expected ? 'Pass' : 'Fail';

      // 6.6 Save result
      results.push({
        TC_ID: s.TC_ID,
        Input: s.Input,
        Expected: s.Expected,
        Actual: actual,
        Status: status
      });
    });
  }

  // 7️⃣ After all tests, save Excel output
  test.afterAll(() => {
    const ws = xlsx.utils.json_to_sheet(results);
    const wb = xlsx.utils.book_new();
    xlsx.utils.book_append_sheet(wb, ws, 'Results');
    xlsx.writeFile(wb, outputExcelPath);
    console.log(`✅ Results saved to: ${outputExcelPath}`);
  });
});
