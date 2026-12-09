import { StepState, StepType, UploadFlow } from "./UploadFlow"
import { Dialog, Icon, Steps as Stepper } from "@chakra-ui/react"

import { useRsi } from "../hooks/useRsi"
import { useRsiStyles } from "../hooks/useRsiStyles"
import { useRef, useState } from "react"
import { steps, stepTypeToStepIndex, stepIndexToStepType } from "../utils/steps"

const CheckIcon = () => (
  <Icon>
    <svg viewBox="0 0 14 14">
      <polygon
        fill="currentColor"
        points="5.5 11.9993304 14 3.49933039 12.5 2 5.5 8.99933039 1.5 4.9968652 0 6.49933039"
      />
    </svg>
  </Icon>
)

export const Steps = () => {
  const { initialStepState, translations, isNavigationEnabled } = useRsi()
  const styles = useRsiStyles("rsiModal")

  const [activeStep, setActiveStep] = useState(() => stepTypeToStepIndex(initialStepState?.type))

  const [state, setState] = useState<StepState>(initialStepState || { type: StepType.upload })

  const history = useRef<StepState[]>([])

  const onClickStep = (stepIndex: number) => {
    const type = stepIndexToStepType(stepIndex)
    const historyIdx = history.current.findIndex((v) => v.type === type)
    if (historyIdx === -1) return
    const nextHistory = history.current.slice(0, historyIdx + 1)
    history.current = nextHistory
    setState(nextHistory[nextHistory.length - 1])
    setActiveStep(stepIndex)
  }

  const onBack = () => {
    onClickStep(Math.max(activeStep - 1, 0))
  }

  const onNext = (v: StepState) => {
    history.current.push(state)
    setState(v)
    if (v.type !== StepType.selectSheet) setActiveStep((step) => Math.min(step + 1, steps.length))
  }

  return (
    <>
      <Dialog.Header css={styles.header} display={{ base: "none", md: "block" }}>
        <Stepper.Root
          step={activeStep}
          count={steps.length}
          linear={false}
          onStepChange={isNavigationEnabled ? ({ step }) => onClickStep(step) : undefined}
        >
          <Stepper.List>
            {steps.map((key, index) => {
              const content = (
                <>
                  <Stepper.Indicator>
                    <Stepper.Status complete={<CheckIcon />} incomplete={<Stepper.Number />} />
                  </Stepper.Indicator>
                  <Stepper.Title>{translations[key].title}</Stepper.Title>
                </>
              )
              return (
                <Stepper.Item key={key} index={index}>
                  {isNavigationEnabled ? <Stepper.Trigger>{content}</Stepper.Trigger> : content}
                </Stepper.Item>
              )
            })}
          </Stepper.List>
        </Stepper.Root>
      </Dialog.Header>
      <UploadFlow state={state} onNext={onNext} onBack={isNavigationEnabled ? onBack : undefined} />
    </>
  )
}
