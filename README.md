<h1 align="center">RSI react-spreadsheet-import ⚡️</h1>

<div align="center">
  
![GitHub Workflow Status](https://img.shields.io/github/actions/workflow/status/UgnisSoftware/react-spreadsheet-import/test.yaml)
![GitHub](https://img.shields.io/github/license/UgnisSoftware/react-spreadsheet-import) [![npm](https://img.shields.io/npm/v/react-spreadsheet-import)](https://www.npmjs.com/package/react-spreadsheet-import)
  
</div>
<br />

A component used for importing XLS / XLSX / CSV documents built with [**Chakra UI**](https://chakra-ui.com). Import flow combines:

- 📥 Uploader
- ⚙️ Parser
- 📊 File preview
- 🧪 UI for column mapping
- ✏ UI for validating and editing data

✨ [**Demo**](https://ugnissoftware.github.io/react-spreadsheet-import/iframe.html?id=react-spreadsheet-import--basic&args=&viewMode=story) ✨
<br />

## Features

- Custom styles - edit Chakra UI theme to match your project's styles 🎨
- Custom validation rules - make sure valid data is being imported, easily spot and correct errors
- Hooks - alter raw data after upload or make adjustments on data changes
- Auto-mapping columns - automatically map most likely value to your template values, e.g. `name` -> `firstName`
  <br />

![rsi-preview](https://user-images.githubusercontent.com/45755753/159503528-90aacb69-128f-4ece-b45b-ab97d403a9d3.gif)

## Figma

We provide full figma designs. You can copy the designs
[here](https://www.figma.com/community/file/1080776795891439629)

## Getting started

```sh
npm i react-spreadsheet-import
```

Using the component: (it's up to you when the flow is open and what you do on submit with the imported data)

```tsx
import { ReactSpreadsheetImport } from "react-spreadsheet-import";

<ReactSpreadsheetImport isOpen={isOpen} onClose={onClose} onSubmit={onSubmit} fields={fields} />
```

The tables' stylesheet ships with the component, so you don't need to import any CSS.

The tables use [react-data-grid](https://github.com/Comcast/react-data-grid), which is published only as ECMAScript modules. If you test with Jest in CommonJS mode, let Jest transform it, for example with `transformIgnorePatterns: ["/node_modules/(?!(\\.pnpm/)?react-data-grid)"]` and a transform for `.js` files.

## Required Props

```tsx
  // Determines if modal is visible.
  isOpen: Boolean
  // Called when flow is closed without reaching submit.
  onClose: () => void
  // Called after user completes the flow. Provides data array, where data keys matches your field keys. 
  onSubmit: (data, file) => void | Promise<any>
```

### Fields

Fields describe what data you are trying to collect.

```tsx
const fields = [
  {
    // Visible in table header and when matching columns.
    label: "Name",
    // This is the key used for this field when we call onSubmit.
    key: "name",
    // Allows for better automatic column matching. Optional.
    alternateMatches: ["first name", "first"],
    // Used when editing and validating information.
    fieldType: {
      // There are 3 types - "input" / "checkbox" / "select".
      type: "input",
    },
    // Used in the first step to provide an example of what data is expected in this field. Optional.
    example: "Stephanie",
    // Can have multiple validations that are visible in Validation Step table.
    validations: [
      {
        // Can be "required" / "unique" / "regex"
        rule: "required",
        errorMessage: "Name is required",
        // There can be "info" / "warning" / "error" levels. Optional. Default "error".
        level: "error",
      },
    ],
  },
] as const
```

## Optional Props

### Hooks

You can transform and validate data with custom hooks. There are hooks after each step:

- **uploadStepHook** - runs only once after uploading the file.
- **selectHeaderStepHook** - runs only once after selecting the header row in spreadsheet.
- **matchColumnsStepHook** - runs only once after column matching. Operations on data that are expensive should be done here.

The last step - validation step has 2 unique hooks that run only in that step with different performance tradeoffs:

- **tableHook** - runs at the start and on any change. Runs on all rows. Very expensive, but can change rows that depend on other rows.
- **rowHook** - runs at the start and on any row change. Runs only on the rows changed. Fastest, most validations and transformations should be done here.

Example:

```tsx
<ReactSpreadsheetImport
  rowHook={(data, addError) => {
    // Validation
    if (data.name === "John") {
      addError("name", { message: "No Johns allowed", level: "info" })
    }
    // Transformation
    return { ...data, name: "Not John" }
    // Sorry John
  }}
/>
```

### Initial state

In rare case when you need to skip the beginning of the flow, you can start the flow from any of the steps.

- **initialStepState** - initial state of component that will be rendered on load. 

```tsx
  initialStepState?: StepState
  
  type StepState =
    | {
        type: StepType.upload
      }
    | {
        type: StepType.selectSheet
        workbook: XLSX.WorkBook
      }
    | {
        type: StepType.selectHeader
        data: RawData[]
      }
    | {
        type: StepType.matchColumns
        data: RawData[]
        headerValues: RawData
      }
    | {
        type: StepType.validateData
        data: any[]
      }

  type RawData = Array<string | undefined>

  // XLSX.workbook type is native to SheetJS and can be viewed here: https://github.com/SheetJS/sheetjs/blob/83ddb4c1203f6bac052d8c1608b32fead02ea32f/types/index.d.ts#L269
```

Example:

```tsx
import { ReactSpreadsheetImport, StepType } from "react-spreadsheet-import";

<ReactSpreadsheetImport
  initialStepState={{
    type: StepType.matchColumns,
    data: [
      ["Josh", "2"],
      ["Charlie", "3"],
      ["Lena", "50"],
    ],
    headerValues: ["name", "age"],
  }}
/>
```

### Dates and time

Excel stores dates and times as numbers - offsets from an epoch. When reading xlsx files SheetJS provides date formatting helpers.
**Default date import format** is `yyyy-mm-dd`. Date parsing with SheetJS sometimes yields unexpected results, therefore thorough date validations are recommended.

- **dateFormat** - sets SheetJS `dateNF` option. Can be used to format dates when importing sheet data.
- **parseRaw** - sets SheetJS `raw` option. If `true`, date formatting will be applied to XLSX date fields only. Default is `true`

Common date-time formats can be viewed [here](https://docs.sheetjs.com/docs/csf/features/dates/#date-and-time-number-formats).

### Other optional props

```tsx
  // Allows submitting from review when some rows have validation errors. Default: true
  allowInvalidSubmit?: boolean
  // Translations for each text. See customisation bellow
  translations?: object
  // Chakra UI 3 theme overrides merged into the default theme. See customisation bellow
  customTheme?: CustomTheme
  // Specifies maximum number of rows for a single import
  maxRecords?: number
  // Maximum upload filesize (in bytes)
  maxFileSize?: number
  // Automatically map imported headers to specified fields if possible. Default: true
  autoMapHeaders?: boolean
  // When field type is "select", automatically match values if possible. Default: false
  autoMapSelectValues?: boolean
  // Headers matching accuracy: 1 for strict and up for more flexible matching. Default: 2
  autoMapDistance?: number
  // Enable navigation in stepper component and show back button. Default: false
  isNavigationEnabled?: boolean
  // Limit the review grid to confirmed mapped columns. Default: false
  showOnlyMappedColumnsInReview?: boolean
```

Users must map every required destination field before entering review. `allowInvalidSubmit` controls whether they can submit from review when some rows have validation errors.

With `showOnlyMappedColumnsInReview`, the review grid includes every confirmed mapped field, even when all its cells are blank. Users must map at least one column before continuing. If users go back and confirm different mappings, review shows the newly confirmed fields. If the importer starts directly in review without a confirmed mapping, it shows all configured fields. The importer validates against all configured fields and submits the same result shape in either mode.

## Customisation

### Customising styles (colors, fonts)

The importer is styled with [Chakra UI 3](https://chakra-ui.com). `customTheme` takes the `theme` and `globalCss` parts of a Chakra UI [system config](https://chakra-ui.com/docs/theming/customization/overview) and deep-merges them into the importer's [default theme](https://github.com/UgnisSoftware/react-spreadsheet-import/blob/master/src/theme.ts), so you only pass what you want to change. It applies to the importer only, not to the rest of your app: `globalCss` selectors are scoped to the importer, and selectors that would reach outside it, such as `& ~ *` on the importer's root, are dropped. This scoping guards against accidental leaks; `customTheme` is trusted code from your app, not user input, and a selector written to escape the importer (for example `body:has(&)`) is not blocked. Named `@layer`s and `keyframes` are global CSS names, so give them unique names if several importers with different themes share a page.

```jsx
<ReactSpreadsheetImport
  {...mockRsiValues}
  isOpen={isOpen}
  onClose={onClose}
  onSubmit={setData}
  customTheme={{
    theme: {
      tokens: {
        colors: {
          // Brand palette (50-900) and other color tokens, like background and textColor
          rsi: { 500: { value: "teal" } },
          background: { value: "white" },
        },
      },
      // Every Button
      recipes: {
        button: { base: { borderRadius: "none" } },
      },
      // A part of a specific step: rsiModal, rsiUploadStep, rsiSelectSheetStep,
      // rsiSelectHeaderStep, rsiMatchColumnsStep and rsiValidationStep
      slotRecipes: {
        rsiUploadStep: { base: { dropzoneButton: { bg: "red" } } },
        // Step indicators are blue by default; this makes them use the brand palette
        steps: { base: { root: { colorPalette: "rsi" } } },
      },
    },
  }}
/>
```

The [default theme](https://github.com/UgnisSoftware/react-spreadsheet-import/blob/master/src/theme.ts) lists every token, recipe and slot you can override.

### Changing text (translations)

You can change any text in the flow:

```tsx
<ReactSpreadsheetImport
  translations={{
    uploadStep: {
      title: "Upload Employees",
    },
  }}
/>
```

You can see all the translation keys [here](https://github.com/UgnisSoftware/react-spreadsheet-import/blob/master/src/translationsRSIProps.ts)

## VS other libraries

Flatfile vs react-spreadsheet-import and Dromo vs react-spreadsheet-import:

|                                | RSI            | Flatfile    | Dromo       |
| ------------------------------ | -------------- | ----------- | ----------- |
| Licence                        | MIT            | Proprietary | Proprietary |
| Price                          | Free           | Paid        | Paid        |
| Support                        | Github Issues  | Enterprise  | Enterprise  |
| Self-host                      | Yes            | Paid        | Paid        |
| Hosted solution                | In development | Yes         | Yes         |
| On-prem deployment             | N/A            | Yes         | Yes         |
| Hooks                          | Yes            | Yes         | Yes         |
| Automatic header matching      | Yes            | Yes         | Yes         |
| Data validation                | Yes            | Yes         | Yes         |
| Custom styling                 | Yes            | Yes         | Yes         |
| Translations                   | Yes            | Yes         | Yes         |
| Trademarked words `Data Hooks` | No             | Yes         | No          |

React-spreadsheet-import can be used as a free and open-source alternative to Flatfile and Dromo.

## Contributing

Feel free to open issues if you have any questions or notice bugs. If you want different component behaviour, consider forking the project.

## Credits

Created by Ugnis. [Julita Kriauciunaite](https://github.com/JulitorK) and [Karolis Masiulis](https://github.com/masiulis). You can contact us at `info@ugnis.com`
