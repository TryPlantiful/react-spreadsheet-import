import "react-data-grid/lib/styles.css"
import { DataGrid, type ColumnWidth, type ColumnWidths, type DataGridProps } from "react-data-grid"
import { useCallback, useRef, useState, type Key } from "react"
import { useRsi } from "../hooks/useRsi"

interface Props<Data, K extends Key = Key> extends DataGridProps<Data, unknown, K> {
  rowHeight?: number
  hiddenHeader?: boolean
}

export const Table = <Data, K extends Key = Key>({ className, ...props }: Props<Data, K>) => {
  const { rtl } = useRsi()
  // The grid's own ref is attached only after it first measures its columns, so find it through a wrapper
  const wrapperRef = useRef<HTMLDivElement>(null)
  const [columnWidths, setColumnWidths] = useState((): ColumnWidths => new Map())

  // The grid measures flexible columns with getBoundingClientRect(), which includes CSS transforms.
  // Inside the modal's scale-in animation, it would measure them too small and keep those widths,
  // so convert newly measured widths back to layout pixels.
  const onColumnWidthsChange = useCallback((newColumnWidths: ColumnWidths) => {
    const grid = wrapperRef.current?.firstElementChild
    const scale =
      grid instanceof HTMLElement && grid.offsetWidth > 0 ? grid.getBoundingClientRect().width / grid.offsetWidth : 1
    if (scale === 1 || !(scale > 0)) {
      setColumnWidths(newColumnWidths)
      return
    }
    setColumnWidths((previousColumnWidths) => {
      const unscaledColumnWidths = new Map<string, ColumnWidth>()
      for (const [key, columnWidth] of newColumnWidths) {
        const isNewMeasurement = columnWidth.type === "measured" && previousColumnWidths.get(key) !== columnWidth
        unscaledColumnWidths.set(
          key,
          isNewMeasurement ? { type: "measured", width: columnWidth.width / scale } : columnWidth,
        )
      }
      return unscaledColumnWidths
    })
  }, [])

  return (
    <div ref={wrapperRef} style={{ display: "contents" }}>
      <DataGrid
        className={["rdg-light", className].filter(Boolean).join(" ")}
        direction={rtl ? "rtl" : "ltr"}
        columnWidths={columnWidths}
        onColumnWidthsChange={onColumnWidthsChange}
        {...props}
      />
    </div>
  )
}
