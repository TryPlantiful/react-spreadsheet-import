import "@testing-library/jest-dom"
import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import selectEvent from "react-select-event"
import { ReactSpreadsheetImport } from "../ReactSpreadsheetImport"
import { SELECT_DROPDOWN_ID } from "../components/Selects/MenuPortal"
import { StepType } from "../steps/UploadFlow"
import { mockRsiValues } from "../stories/mockRsiValues"
import type { Data } from "../types"

test("Close modal", async () => {
  let isOpen = true
  const onClose = jest.fn(() => {
    isOpen = !isOpen
  })
  const { getByText, getByLabelText } = render(
    <ReactSpreadsheetImport {...mockRsiValues} onClose={onClose} isOpen={isOpen} />,
  )

  const closeButton = getByLabelText("Close modal")

  await userEvent.click(closeButton)

  const confirmButton = getByText("Exit flow")

  await userEvent.click(confirmButton)
  expect(onClose).toBeCalled()
})

const reviewFields = [
  { key: "name", label: "Name", fieldType: { type: "input" } },
  { key: "phone", label: "Phone", fieldType: { type: "input" } },
  { key: "email", label: "Email", fieldType: { type: "input" } },
] as const
type ReviewFieldKey = (typeof reviewFields)[number]["key"]

test("reviews the latest confirmed columns after returning to matching", async () => {
  const matchColumnsStepHook = jest.fn(async (rows: Data<ReviewFieldKey>[]) =>
    rows.map((row) => ({ ...row, email: "From hook" })),
  )
  render(
    <ReactSpreadsheetImport
      {...mockRsiValues}
      fields={reviewFields}
      isNavigationEnabled
      matchColumnsStepHook={matchColumnsStepHook}
      showOnlyMappedColumnsInReview
      initialStepState={{
        type: StepType.matchColumns,
        headerValues: ["Name", "Blank input", "Ignore this", "Leave unmatched"],
        data: [["Alex", "", "ignored", "unmatched"]],
      }}
    />,
  )

  const menu = { container: () => document.getElementById(SELECT_DROPDOWN_ID)! }
  await selectEvent.select(screen.getByLabelText("Blank input"), "Phone", menu)
  await userEvent.click(screen.getAllByRole("button", { name: "Ignore column" })[2])
  await userEvent.click(screen.getByRole("button", { name: "Next" }))

  expect(await screen.findByRole("columnheader", { name: "Phone" })).toBeInTheDocument()
  expect(screen.getByRole("columnheader", { name: "Name" })).toBeInTheDocument()
  expect(screen.queryByRole("columnheader", { name: "Email" })).not.toBeInTheDocument()
  expect(screen.queryByText("From hook")).not.toBeInTheDocument()

  await userEvent.click(screen.getByRole("button", { name: "Back" }))
  await selectEvent.select(await screen.findByLabelText("Blank input"), "Email", menu)
  await userEvent.click(screen.getByRole("button", { name: "Next" }))

  expect(await screen.findByRole("columnheader", { name: "Email" })).toBeInTheDocument()
  expect(screen.queryByRole("columnheader", { name: "Phone" })).not.toBeInTheDocument()
  expect(screen.getByText("Alex")).toBeInTheDocument()

  expect(matchColumnsStepHook).toHaveBeenCalledTimes(2)
})

test("keeps the full review grid when mapped-only review is disabled", async () => {
  render(
    <ReactSpreadsheetImport
      {...mockRsiValues}
      fields={reviewFields}
      initialStepState={{ type: StepType.matchColumns, headerValues: ["Name"], data: [["Alex"]] }}
    />,
  )

  await userEvent.click(screen.getByRole("button", { name: "Next" }))
  expect(await screen.findByRole("columnheader", { name: "Email" })).toBeInTheDocument()
})

test("keeps the full grid when starting in mapped-only review without a confirmation", async () => {
  render(
    <ReactSpreadsheetImport
      {...mockRsiValues}
      fields={reviewFields}
      showOnlyMappedColumnsInReview
      initialStepState={{ type: StepType.validateData, data: [{ name: "Alex", __index: "1" }] }}
    />,
  )

  expect(screen.getByRole("columnheader", { name: "Email" })).toBeInTheDocument()
})

test("warns about zero mappings before checking for unmatched required fields", async () => {
  const matchColumnsStepHook = jest.fn(async (rows) => rows)
  const fields = [
    { ...reviewFields[0], validations: [{ rule: "required" }] },
    reviewFields[1],
    reviewFields[2],
  ] as const
  render(
    <ReactSpreadsheetImport
      {...mockRsiValues}
      autoMapHeaders={false}
      fields={fields}
      matchColumnsStepHook={matchColumnsStepHook}
      showOnlyMappedColumnsInReview
      initialStepState={{ type: StepType.matchColumns, headerValues: ["Name"], data: [["Alex"]] }}
    />,
  )

  await userEvent.click(screen.getByRole("button", { name: "Next" }))
  expect(await screen.findByText("Map at least one column to continue.")).toBeInTheDocument()
  expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument()
  expect(screen.queryByRole("grid")).not.toBeInTheDocument()
  expect(matchColumnsStepHook).not.toHaveBeenCalled()
})

test("preserves built-in validation and hook errors on hidden fields", async () => {
  const onSubmit = jest.fn()
  const fields = [
    reviewFields[0],
    reviewFields[1],
    { ...reviewFields[2], validations: [{ rule: "required" }] },
  ] as const
  render(
    <ReactSpreadsheetImport
      {...mockRsiValues}
      allowInvalidSubmit
      fields={fields}
      showOnlyMappedColumnsInReview
      initialStepState={{ type: StepType.matchColumns, headerValues: ["Name"], data: [["Alex"], ["Lee"]] }}
      rowHook={(row, addError) => {
        if (row.name === "Lee") {
          addError("phone", { level: "error", message: "A phone number is required for Lee" })
          return { ...row, email: "lee@example.com" }
        }
        return row
      }}
      onSubmit={onSubmit}
    />,
  )

  await userEvent.click(screen.getByRole("button", { name: "Next" }))
  await userEvent.click(await screen.findByRole("button", { name: "Continue" }))
  expect(await screen.findByRole("columnheader", { name: "Name" })).toBeInTheDocument()
  expect(screen.queryByRole("columnheader", { name: "Email" })).not.toBeInTheDocument()
  expect(screen.queryByRole("columnheader", { name: "Phone" })).not.toBeInTheDocument()

  await userEvent.click(screen.getByRole("button", { name: "Confirm" }))
  expect(onSubmit).not.toHaveBeenCalled()
  await userEvent.click(await screen.findByRole("button", { name: "Submit" }))
  expect(onSubmit).toHaveBeenCalledWith(
    expect.objectContaining({
      validData: [],
      invalidData: [{ name: "Alex" }, { name: "Lee", email: "lee@example.com" }],
    }),
    null,
  )
})
