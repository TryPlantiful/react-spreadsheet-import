import "@testing-library/jest-dom"
import { render, fireEvent, waitFor, screen } from "@testing-library/react"
import { UploadStep } from "../UploadStep"
import { defaultTheme, ReactSpreadsheetImport } from "../../../ReactSpreadsheetImport"
import { mockRsiValues } from "../../../stories/mockRsiValues"
import { Providers } from "../../../components/Providers"
import { ModalWrapper } from "../../../components/ModalWrapper"

const MUTATED_RAW_DATA = "Bye"
const ERROR_MESSAGE = "Something happened while uploading"

test("Upload a file", async () => {
  const file = new File(["Hello, Hello, Hello, Hello"], "test.csv", { type: "text/csv" })

  const onContinue = jest.fn()
  render(
    <Providers theme={defaultTheme} rsiValues={mockRsiValues}>
      <ModalWrapper isOpen={true} onClose={() => {}}>
        <UploadStep onContinue={onContinue} />
      </ModalWrapper>
    </Providers>,
  )

  const uploader = screen.getByTestId("rsi-dropzone")
  fireEvent.drop(uploader, {
    target: { files: [file] },
  })
  await waitFor(
    () => {
      expect(onContinue).toHaveBeenCalled()
    },
    { timeout: 5000 },
  )
})

test("Dropping two files continues with the first and rejects the second", async () => {
  const first = new File(["name\nAlice"], "first.csv", { type: "text/csv" })
  const second = new File(["name\nBob"], "second.csv", { type: "text/csv" })

  const onContinue = jest.fn()
  render(
    <Providers theme={defaultTheme} rsiValues={mockRsiValues}>
      <ModalWrapper isOpen={true} onClose={() => {}}>
        <UploadStep onContinue={onContinue} />
      </ModalWrapper>
    </Providers>,
  )

  fireEvent.drop(screen.getByTestId("rsi-dropzone"), {
    target: { files: [first, second] },
  })

  const toast = await screen.findByText("second.csv couldn't be uploaded", undefined, { timeout: 5000 })
  expect(toast.parentElement).toHaveTextContent("Only one file can be uploaded at a time.")
  // The open dialog hides the rest of the page from assistive technology, but not the toasts
  const region = toast.closest("[aria-live]")
  expect(region).toHaveAttribute("role", "region")
  expect(region).toHaveAttribute("aria-live", "polite")
  expect(toast.closest("[aria-hidden=true]")).toBeNull()
  expect(toast.closest("[inert]")).toBeNull()
  await waitFor(() => expect(onContinue).toHaveBeenCalledTimes(1), { timeout: 5000 })
  expect(onContinue.mock.calls[0][1]).toBe(first)
})

test.each([
  [
    "a file of another type",
    new File(["hello"], "notes.txt", { type: "text/plain" }),
    {},
    "Only .xlsx, .xls and .csv files can be uploaded.",
  ],
  [
    "a file over maxFileSize",
    new File(["name\n" + "x".repeat(2048)], "big.csv", { type: "text/csv" }),
    { maxFileSize: 1536 },
    "The file is too large. Files can be up to 1.5 KB.",
  ],
])("Explains in plain words why %s is rejected", async (_, file, props, message) => {
  render(
    <Providers theme={defaultTheme} rsiValues={{ ...mockRsiValues, ...props }}>
      <ModalWrapper isOpen={true} onClose={() => {}}>
        <UploadStep onContinue={jest.fn()} />
      </ModalWrapper>
    </Providers>,
  )

  fireEvent.drop(screen.getByTestId("rsi-dropzone"), { target: { files: [file] } })

  const toast = await screen.findByText(`${file.name} couldn't be uploaded`, undefined, { timeout: 5000 })
  expect(toast.parentElement).toHaveTextContent(message)
})

test("Should call uploadStepHook on file upload", async () => {
  const file = new File(["Hello, Hello, Hello, Hello"], "test.csv", { type: "text/csv" })
  const uploadStepHook = jest.fn(async (values) => {
    return values
  })
  render(<ReactSpreadsheetImport {...mockRsiValues} uploadStepHook={uploadStepHook} />)
  const uploader = screen.getByTestId("rsi-dropzone")
  fireEvent.drop(uploader, {
    target: { files: [file] },
  })

  await waitFor(
    () => {
      expect(uploadStepHook).toHaveBeenCalled()
    },
    { timeout: 5000 },
  )
})

test("Passes CSV values that look like spreadsheet errors to uploadStepHook when parseRaw is off", async () => {
  const file = new File(["name,note\nAlice,#N/A"], "test.csv", { type: "text/csv" })
  const uploadStepHook = jest.fn(async (values) => values)
  render(<ReactSpreadsheetImport {...mockRsiValues} parseRaw={false} uploadStepHook={uploadStepHook} />)
  fireEvent.drop(screen.getByTestId("rsi-dropzone"), { target: { files: [file] } })

  await waitFor(() => expect(uploadStepHook).toHaveBeenCalled(), { timeout: 5000 })
  expect(uploadStepHook.mock.calls[0][0]).toEqual([
    ["name", "note"],
    ["Alice", "#N/A"],
  ])
})

test("uploadStepHook should be able to mutate raw upload data", async () => {
  const file = new File(["Hello, Hello, Hello, Hello"], "test.csv", { type: "text/csv" })
  const uploadStepHook = jest.fn(async ([[, ...values]]) => {
    return [[MUTATED_RAW_DATA, ...values]]
  })
  render(<ReactSpreadsheetImport {...mockRsiValues} uploadStepHook={uploadStepHook} />)

  const uploader = screen.getByTestId("rsi-dropzone")
  fireEvent.drop(uploader, {
    target: { files: [file] },
  })

  const el = await screen.findByText(MUTATED_RAW_DATA, undefined, { timeout: 5000 })
  expect(el).toBeInTheDocument()
})

test("Should show error toast if error is thrown in uploadStepHook", async () => {
  const file = new File(["Hello, Hello, Hello, Hello"], "test.csv", { type: "text/csv" })
  const uploadStepHook = jest.fn(async () => {
    throw new Error(ERROR_MESSAGE)
    return undefined as any
  })
  render(<ReactSpreadsheetImport {...mockRsiValues} uploadStepHook={uploadStepHook} />)

  const uploader = screen.getByTestId("rsi-dropzone")
  fireEvent.drop(uploader, {
    target: { files: [file] },
  })

  const errorToast = await screen.findAllByText(ERROR_MESSAGE, undefined, { timeout: 5000 })
  expect(errorToast?.[0]).toBeInTheDocument()
})
