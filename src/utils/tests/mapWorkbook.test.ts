import * as XLSX from "@e965/xlsx"
import { mapWorkbook } from "../mapWorkbook"
import { keepCsvErrorsAsText } from "../keepCsvErrorsAsText"

// Reads a CSV the way the drop zone does
const readCsv = (csv: string, options: XLSX.ParsingOptions = {}) =>
  mapWorkbook(
    keepCsvErrorsAsText(
      XLSX.read(Uint8Array.from(Buffer.from(csv, "utf8")), {
        cellDates: true,
        raw: false,
        dense: true,
        codepage: 65001,
        ...options,
      }),
    ),
  )

test("Keeps CSV cells that look like formulas as the text in the file", () => {
  expect(readCsv("name,note\nAlice,=SUM(A1:A2)\nBob,=not a formula")).toEqual([
    ["name", "note"],
    ["Alice", "=SUM(A1:A2)"],
    ["Bob", "=not a formula"],
  ])
})

test("Reads CSV numbers and text as formatted strings and skips blank rows", () => {
  expect(readCsv("name,age\nAlice,23\n\nBob,4.5")).toEqual([
    ["name", "age"],
    ["Alice", "23"],
    ["Bob", "4.5"],
  ])
})

test("Keeps CSV values that look like spreadsheet errors as the text in the file", () => {
  const csv = "name,note\nAlice,#N/A\nBob,#DIV/0!\nCara,#REF!"
  const expected = [
    ["name", "note"],
    ["Alice", "#N/A"],
    ["Bob", "#DIV/0!"],
    ["Cara", "#REF!"],
  ]
  expect(readCsv(csv)).toEqual(expected)
  expect(readCsv(csv, { dense: false })).toEqual(expected)
})
