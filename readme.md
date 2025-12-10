# Langcon

A CLI tool for converting source code between programming languages. Built with [Ink](https://github.com/vadimdemedes/ink) for React-based command-line interfaces.

## Features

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

## CLI Usage

```
$ langcon --help

Usage
  $ langcon [options]

Options
  -i, --input <path>       Input file or directory path
  -o, --output <path>      Output directory path
  -f, --from <language>    Source language (python, typescript, javascript)
  -t, --to <language>      Target language (python, typescript, javascript)
  -r, --recursive          Process directories recursively
  --dry-run                Preview changes without writing files
  -v, --verbose            Enable verbose output
  --ignore <patterns>      Comma-separated patterns to ignore
  --preserve-structure     Keep directory structure in output (default: true)
  -h, --help               Show this help message
  --version                Show version number

Supported Languages
  python (py)              Python source files (.py)
  typescript (ts)          TypeScript source files (.ts)
  javascript (js)          JavaScript source files (.js)
```

## Examples

### Convert a single file

```bash
langcon -i ./src/main.py -o ./dist -f python -t typescript
```

### Convert a directory recursively

```bash
langcon -i ./python-project -o ./ts-output -f py -t ts -r
```

### Preview changes without writing (dry run)

```bash
langcon -i ./src -o ./out -f python -t typescript --dry-run
```

### Convert with verbose output

```bash
langcon -i ./code.py -o ./out -f python -t typescript --verbose
```

### Ignore specific patterns

```bash
langcon -i ./src -o ./out -f python -t typescript --ignore "__pycache__,*.pyc,test_*"
```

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
langcon --help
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
node dist/cli.js -i ./tests/fixtures/simple.py -o ./output -f python -t typescript --dry-run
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

## License

MIT
