# Langcon

A TUI (Terminal User Interface) tool for converting source code between programming languages. Built with [Ink](https://github.com/vadimdemedes/ink) and [@inkjs/ui](https://github.com/vadimdemedes/ink-ui) for React-based interactive command-line interfaces.

## Features

- Interactive TUI wizard for easy conversion setup
- Convert Python code to TypeScript
- Single file and directory conversion
- Recursive directory processing
- Dry-run mode to preview changes
- Progress tracking with visual feedback
- Preserves class names, function names, and variable names

## Install

```bash
npm install --global langcon
```

Or run locally:

```bash
npm install
npm run build
```

## Usage

Simply run `langcon` to start the interactive wizard:

```bash
langcon
```

The wizard will guide you through:

1. **Select source language** - Choose the language you're converting from (Python, TypeScript, JavaScript)
2. **Select target language** - Choose the language you're converting to
3. **Enter input path** - Specify the file or directory to convert
4. **Enter output path** - Specify where to save converted files (optional, defaults to current directory)
5. **Select conversion mode** - Choose from:
   - Convert (write files)
   - Dry run (preview only)
   - Convert recursively
   - Dry run recursively

## Interactive Wizard

```
┌─────────────────────────────────────────┐
│ Langcon - Code Language Converter       │
│                                         │
│ Step 1/5 • From: python → To: typescript│
│                                         │
│ Select source language:                 │
│ > Python                                │
│   TypeScript                            │
│   JavaScript                            │
└─────────────────────────────────────────┘
```

Use arrow keys to navigate and Enter to select.

## Example: Converting Test Fixtures

To convert the included Python test fixtures to TypeScript:

```bash
langcon
```

Then follow the wizard:
1. Select **Python** as source language
2. Select **TypeScript** as target language
3. Enter `./tests/fixtures` as input path
4. Enter `./output` as output path (or press Enter to use current directory)
5. Select **Convert (write files)** or **Dry run (preview only)**

This will convert `tests/fixtures/simple.py` and `tests/fixtures/types.py` to TypeScript.

## Development

### Build

```bash
npm run build
```

### Watch mode

```bash
npm run dev
```

### Link for local development

To use `langcon` as a global command during development:

```bash
npm run build   # Compiles TypeScript and adds execute permission
npm link        # Creates global symlink (only needed once)
```

Now you can run `langcon` from anywhere:

```bash
langcon
```

To unlink when done:

```bash
npm unlink -g langcon
```

### Run tests

```bash
npx ava
```

Or run the full test suite with linting:

```bash
npm test
```

### Test the CLI locally (without linking)

```bash
# After building
node dist/cli.js
```

## Project Structure

```
langcon/
├── source/
│   ├── cli.tsx              # CLI entry point
│   ├── app.tsx              # Main React/Ink application
│   ├── core/
│   │   └── interfaces/      # Core interfaces and types
│   ├── adapters/
│   │   ├── base/            # Abstract base adapter
│   │   ├── python/          # Python parser
│   │   └── typescript/      # TypeScript generator
│   ├── rules/               # Conversion rules
│   ├── components/          # Ink UI components
│   │   ├── ConversionWizard.tsx   # Step-by-step wizard
│   │   ├── LanguageSelect.tsx     # Language selection
│   │   ├── PathInput.tsx          # Path input field
│   │   ├── OptionsSelect.tsx      # Conversion options
│   │   ├── ConversionProgress.tsx # Progress display
│   │   ├── ConversionSummary.tsx  # Results summary
│   │   └── ErrorDisplay.tsx       # Error display
│   └── services/            # File system services
├── tests/
│   ├── fixtures/            # Test fixture files
│   └── conversion.test.js   # Test suite
└── dist/                    # Compiled output
```

## Currently Supported Conversions

| From   | To         | Status    |
| ------ | ---------- | --------- |
| Python | TypeScript | Supported |

## Dependencies

- [ink](https://github.com/vadimdemedes/ink) - React for CLI
- [@inkjs/ui](https://github.com/vadimdemedes/ink-ui) - UI components for Ink (Select, TextInput)
- [react](https://react.dev/) - React 19

## License

MIT
