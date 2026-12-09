import { Box, Flex, IconButton, Text } from "@chakra-ui/react"
import { CgClose, CgUndo } from "react-icons/cg"
import type { Column } from "../MatchColumnsStep"
import { ColumnType } from "../MatchColumnsStep"
import { useRsiStyles } from "../../../hooks/useRsiStyles"
import type { RawData } from "../../../types"

type UserTableColumnProps<T extends string> = {
  column: Column<T>
  entries: RawData
  onIgnore: (index: number) => void
  onRevertIgnore: (index: number) => void
}

export const UserTableColumn = <T extends string>(props: UserTableColumnProps<T>) => {
  const styles = useRsiStyles("rsiMatchColumnsStep")
  const {
    column: { header, index, type },
    entries,
    onIgnore,
    onRevertIgnore,
  } = props
  const isIgnored = type === ColumnType.ignored
  return (
    <Box>
      <Flex px={6} justifyContent="space-between" alignItems="center" mb={4}>
        <Text css={styles.userTableHeader} data-ignored={isIgnored ? "" : undefined}>
          {header}
        </Text>
        {type === ColumnType.ignored ? (
          <IconButton
            aria-label="Ignore column"
            size="xs"
            variant="subtle"
            colorPalette="gray"
            css={styles.ignoreButton}
            onClick={() => onRevertIgnore(index)}
          >
            <CgUndo />
          </IconButton>
        ) : (
          <IconButton
            aria-label="Ignore column"
            size="xs"
            variant="subtle"
            colorPalette="gray"
            css={styles.ignoreButton}
            onClick={() => onIgnore(index)}
          >
            <CgClose />
          </IconButton>
        )}
      </Flex>
      {entries.map((entry, index) => (
        <Text key={(entry || "") + index} css={styles.userTableCell} data-ignored={isIgnored ? "" : undefined}>
          {entry}
        </Text>
      ))}
    </Box>
  )
}
