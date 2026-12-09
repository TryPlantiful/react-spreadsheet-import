import { Button, Dialog } from "@chakra-ui/react"
import { useRsiStyles } from "../hooks/useRsiStyles"

type ContinueButtonProps = {
  onContinue: (val: any) => void
  onBack?: () => void
  title: string
  backTitle?: string
  isLoading?: boolean
}

export const ContinueButton = ({ onContinue, onBack, title, backTitle, isLoading }: ContinueButtonProps) => {
  const styles = useRsiStyles("rsiModal")
  const nextButtonMobileWidth = onBack ? "8rem" : "100%"
  return (
    <Dialog.Footer css={styles.footer}>
      {onBack && (
        <Button size="md" variant="plain" css={styles.backButton} onClick={onBack} loading={isLoading}>
          {backTitle}
        </Button>
      )}
      <Button
        size="lg"
        w={{ base: nextButtonMobileWidth, md: "21rem" }}
        css={styles.continueButton}
        onClick={onContinue}
        loading={isLoading}
      >
        {title}
      </Button>
    </Dialog.Footer>
  )
}
