// Runs urban-street-document/document/gas-script.gs against an in-memory stand-in
// for the Apps Script services it uses (SpreadsheetApp, PropertiesService,
// LockService, ContentService).
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const SCRIPT_URL = new URL('../../../urban-street-document/document/gas-script.gs', import.meta.url);

function createRange(data, row, col, numRows, numCols) {
  const cells = () => {
    const values = [];
    for (let r = 0; r < numRows; r++) {
      const source = data[row - 1 + r] || [];
      const out = [];
      for (let c = 0; c < numCols; c++) out.push(source[col - 1 + c] ?? '');
      values.push(out);
    }
    return values;
  };
  return {
    getValues: () => cells(),
    setValues: values => {
      values.forEach((valuesRow, r) => {
        while (data.length < row + r) data.push([]);
        valuesRow.forEach((value, c) => { data[row + r - 1][col + c - 1] = value; });
      });
    },
    setValue: value => {
      while (data.length < row) data.push([]);
      data[row - 1][col - 1] = value;
    },
    createTextFinder: text => {
      let entireCell = false;
      const finder = {
        matchEntireCell: flag => { entireCell = flag; return finder; },
        findNext: () => {
          const hit = cells().flat().some(cell => entireCell ? String(cell) === text : String(cell).includes(text));
          return hit ? {} : null;
        },
      };
      return finder;
    },
  };
}

export function createSheet(rows) {
  const data = rows.map(row => [...row]);
  return {
    data,
    getDataRange: () => createRange(data, 1, 1, data.length, data[0]?.length ?? 0),
    getRange: (row, col, numRows = 1, numCols = 1) => createRange(data, row, col, numRows, numCols),
    getLastColumn: () => data[0]?.length ?? 0,
    getLastRow: () => data.length,
    appendRow: row => { data.push([...row]); },
    deleteRow: rowNumber => { data.splice(rowNumber - 1, 1); },
  };
}

/** Loads the GAS script. sheets: { name: rows[][] }, properties: Script Properties. */
export function loadGasScript({ sheets = {}, properties = {} } = {}) {
  const sheetObjects = Object.fromEntries(Object.entries(sheets).map(([name, rows]) => [name, createSheet(rows)]));
  const lock = { held: 0, waits: 0 };
  const context = {
    Utilities: { formatDate: (date, timeZone) => new Intl.DateTimeFormat('en-CA', { timeZone, year:'numeric', month:'2-digit', day:'2-digit' }).format(date) },
    SpreadsheetApp: {
      flush: () => {},
      getActiveSpreadsheet: () => ({
        getId: () => 'spreadsheet-id',
        getSheetByName: name => sheetObjects[name] || null,
      }),
    },
    PropertiesService: {
      getScriptProperties: () => ({ getProperty: key => properties[key] ?? null }),
    },
    LockService: {
      getScriptLock: () => ({
        waitLock: () => { lock.waits++; lock.held++; },
        releaseLock: () => { lock.held--; },
      }),
    },
    ContentService: {
      MimeType: { JSON: 'application/json' },
      createTextOutput: content => ({ content, setMimeType() { return this; } }),
    },
  };
  vm.runInNewContext(readFileSync(SCRIPT_URL, 'utf8'), context);

  const read = output => JSON.parse(output.content);
  return {
    sheets: sheetObjects,
    lock,
    get: parameter => read(context.doGet({ parameter })),
    post: body => read(context.doPost({ postData: { contents: JSON.stringify(body) } })),
    postRaw: contents => read(context.doPost({ postData: { contents } })),
  };
}
