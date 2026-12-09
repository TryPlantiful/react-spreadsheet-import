import { chakra, useRecipe } from "@chakra-ui/react"
import { CgCheck } from "react-icons/cg"

type MatchIconProps = {
  isChecked: boolean
}

export const MatchIcon = (props: MatchIconProps) => {
  const recipe = useRecipe({ key: "rsiMatchIcon" })

  return (
    <chakra.div
      css={recipe()}
      minW={6}
      minH={6}
      w={6}
      h={6}
      ml="0.875rem"
      mr={3}
      data-highlighted={props.isChecked ? "" : undefined}
      data-testid="column-checkmark"
    >
      {props.isChecked && <CgCheck size="24px" />}
    </chakra.div>
  )
}
