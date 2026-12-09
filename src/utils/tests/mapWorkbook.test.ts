import * as XLSX from "@e965/xlsx"
import { mapWorkbook } from "../mapWorkbook"

// Reads a CSV the way the drop zone does
const readCsv = (csv: string) =>
  mapWorkbook(
    XLSX.read(Uint8Array.from(Buffer.from(csv, "utf8")), { cellDates: true, raw: false, dense: true, codepage: 65001 }),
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
