import type * as XLSX from "@e965/xlsx"

const toText = (cell: XLSX.CellObject | undefined) => {
  if (cell?.t === "e" && cell.w !== undefined) {
    cell.t = "s"
    cell.v = cell.w
  }
}

// When raw is off, SheetJS reads CSV values such as #N/A or #DIV/0! as error cells, and sheet_to_json leaves error
// cells out. A CSV holds no real errors, so this turns those cells back into the text that was in the file.
export const keepCsvErrorsAsText = (workbook: XLSX.WorkBook) => {
  Object.values(workbook.Sheets).forEach((sheet) => {
    const rows: (XLSX.CellObject | undefined)[][] | undefined = sheet["!data"]
    rows?.forEach((row) => row?.forEach(toText))
    Object.keys(sheet)
      .filter((key) => !key.startsWith("!"))
      .forEach((key) => toText(sheet[key]))
  })
  return workbook
}
