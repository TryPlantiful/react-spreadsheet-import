import { createContext, useCallback, useContext } from "react"
import {
  Box,
  createToaster,
  Icon,
  Toast,
  Toaster as ChakraToaster,
  useToastStyles,
  type CreateToasterReturn,
} from "@chakra-ui/react"
import { RsiPortal } from "./RsiPortal"

export const createRsiToaster = () => createToaster({ placement: "bottom-start", offsets: "0.5rem", gap: 8 })

export const ToasterContext = createContext<CreateToasterReturn | null>(null)

type ToastType = "error" | "warning" | "success" | "info"

type ToastOptions = {
  type: ToastType
  title: string
  description?: string
}

export const useToast = () => {
  const toaster = useContext(ToasterContext)
  return useCallback(
    ({ type, title, description }: ToastOptions) => {
      toaster?.create({ type, title, description, closable: true, duration: 5000 })
    },
    [toaster],
  )
}

// Filled status icons, as the importer showed them before
const iconPaths: Record<ToastType, string> = {
  info: "M12,0A12,12,0,1,0,24,12,12.013,12.013,0,0,0,12,0Zm.25,5a1.5,1.5,0,1,1-1.5,1.5A1.5,1.5,0,0,1,12.25,5ZM14.5,18.5h-4a1,1,0,0,1,0-2h.75a.25.25,0,0,0,.25-.25v-4.5a.25.25,0,0,0-.25-.25H10.5a1,1,0,0,1,0-2h1a2,2,0,0,1,2,2v4.75a.25.25,0,0,0,.25.25h.75a1,1,0,1,1,0,2Z",
  success:
    "M12,0A12,12,0,1,0,24,12,12.014,12.014,0,0,0,12,0Zm6.927,8.2-6.845,9.289a1.011,1.011,0,0,1-1.43.188L5.764,13.769a1,1,0,1,1,1.25-1.562l4.076,3.261,6.227-8.451A1,1,0,1,1,18.927,8.2Z",
  warning:
    "M11.983,0a12.206,12.206,0,0,0-8.51,3.653A11.8,11.8,0,0,0,0,12.207,11.779,11.779,0,0,0,11.8,24h.214A12.111,12.111,0,0,0,24,11.791h0A11.766,11.766,0,0,0,11.983,0ZM10.5,16.542a1.476,1.476,0,0,1,1.449-1.53h.027a1.527,1.527,0,0,1,1.523,1.47,1.475,1.475,0,0,1-1.449,1.53h-.027A1.529,1.529,0,0,1,10.5,16.542ZM11,12.5v-6a1,1,0,0,1,2,0v6a1,1,0,1,1-2,0Z",
  error:
    "M11.983,0a12.206,12.206,0,0,0-8.51,3.653A11.8,11.8,0,0,0,0,12.207,11.779,11.779,0,0,0,11.8,24h.214A12.111,12.111,0,0,0,24,11.791h0A11.766,11.766,0,0,0,11.983,0ZM10.5,16.542a1.476,1.476,0,0,1,1.449-1.53h.027a1.527,1.527,0,0,1,1.523,1.47,1.475,1.475,0,0,1-1.449,1.53h-.027A1.529,1.529,0,0,1,10.5,16.542ZM11,12.5v-6a1,1,0,0,1,2,0v6a1,1,0,1,1-2,0Z",
}

const ToastIcon = ({ type }: { type?: string }) => {
  const styles = useToastStyles()
  const path = iconPaths[type as ToastType]
  if (!path) return null
  return (
    <Icon css={styles.indicator} aria-hidden>
      <svg viewBox="0 0 24 24">
        <path fill="currentColor" d={path} />
      </svg>
    </Icon>
  )
}

// The open dialog hides the rest of the page from assistive technology, except live regions like this one
export const Toaster = ({ toaster }: { toaster: CreateToasterReturn }) => (
  <RsiPortal data-live-announcer="">
    <ChakraToaster toaster={toaster}>
      {(toast) => (
        <Toast.Root>
          <ToastIcon type={toast.type} />
          <Box flex="1" maxWidth="100%">
            {toast.title && <Toast.Title>{toast.title}</Toast.Title>}
            {toast.description && <Toast.Description>{toast.description}</Toast.Description>}
          </Box>
          {toast.closable && <Toast.CloseTrigger aria-label="Close" />}
        </Toast.Root>
      )}
    </ChakraToaster>
  </RsiPortal>
)
