import "react-data-grid/lib/styles.css"
import { DataGrid, type DataGridProps } from "react-data-grid"
import type { Key } from "react"
import { useRsi } from "../hooks/useRsi"

interface Props<Data, K extends Key = Key> extends DataGridProps<Data, unknown, K> {
  rowHeight?: number
  hiddenHeader?: boolean
}

export const Table = <Data, K extends Key = Key>({ className, ...props }: Props<Data, K>) => {
  const { rtl } = useRsi()
  return (
    <DataGrid
      className={["rdg-light", className].filter(Boolean).join(" ")}
      direction={rtl ? "rtl" : "ltr"}
      {...props}
    />
  )
}
