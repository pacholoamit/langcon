# CLAUDE.md - Langcon Project Guide

## Project Overview

**Langcon** is a CLI tool for converting source code between programming languages. Built with [Ink](https://github.com/vadimdemedes/ink) for React-based command-line interfaces.

## Tech Stack

- **Runtime**: Node.js >= 16
- **Language**: TypeScript 5.x
- **CLI Framework**: Ink 4.x (React for CLI)
- **Argument Parsing**: meow 11.x
- **UI Library**: React 18.x
- **Testing**: AVA
- **Linting**: XO with React plugin
- **Formatting**: Prettier

## Project Structure

```
langcon/
├── source/
│   ├── cli.tsx              # CLI entry point
│   ├── app.tsx              # Main React/Ink application
│   ├── core/
│   │   ├── interfaces/      # Core interfaces and types
│   │   │   ├── adapter.ts   # Base adapter interface
│   │   │   ├── parser.ts    # Parser interface
│   │   │   ├── generator.ts # Code generator interface
│   │   │   └── rules.ts     # Conversion rules interface
│   │   ├── ast/             # AST node definitions
│   │   │   └── nodes.ts     # Language-agnostic AST nodes
│   │   └── engine.ts        # Conversion engine
│   ├── adapters/
│   │   ├── base/
│   │   │   └── adapter.ts   # Abstract base adapter
│   │   ├── python/
│   │   │   ├── parser.ts    # Python parser
│   │   │   └── generator.ts # Python code generator
│   │   └── typescript/
│   │       ├── parser.ts    # TypeScript parser
│   │       └── generator.ts # TypeScript code generator
│   ├── rules/
│   │   ├── base.ts          # Base conversion rules
│   │   └── python-to-ts.ts  # Python -> TypeScript rules
│   ├── components/          # Ink UI components
│   │   └── converter.tsx    # Conversion UI component
│   └── utils/
│       ├── file.ts          # File system utilities
│       └── logger.ts        # Logging utilities
├── dist/                    # Compiled output
├── test.tsx                 # Tests
├── package.json
├── tsconfig.json
└── CLAUDE.md
```

## Architecture

### Polymorphic Adapter Pattern

The conversion system uses a polymorphic adapter pattern:

```
                    ┌─────────────────┐
                    │  ILanguageAdapter │
                    └────────┬────────┘
                             │
                    ┌────────▼────────┐
                    │  BaseAdapter    │
                    │  (abstract)     │
                    └────────┬────────┘
           ┌─────────────────┼─────────────────┐
           │                 │                 │
    ┌──────▼──────┐   ┌──────▼──────┐   ┌──────▼──────┐
    │ PythonAdapter│   │  TSAdapter  │   │ Future...  │
    └─────────────┘   └─────────────┘   └─────────────┘
```

### Conversion Pipeline

```
Source Code → Parser → AST → Transformer → AST → Generator → Target Code
     │                  │                   │
     ▼                  ▼                   ▼
 [Python]    [Language-Agnostic]     [TypeScript]
```

### Key Interfaces

- **ILanguageAdapter**: Defines contract for language adapters
- **IParser**: Parses source code into AST
- **IGenerator**: Generates code from AST
- **IConversionRule**: Defines transformation rules
- **IConversionContext**: Maintains state during conversion

### Conversion Rules

Rules preserve:

- **Class names**: Exact preservation
- **Variable names**: Exact preservation (with case conversion options)
- **Function names**: Exact preservation
- **Type mappings**: Python types → TypeScript types
- **Import mappings**: Module import transformations

## Commands

```bash
# Development
npm run dev          # Watch mode compilation
npm run build        # Build for production
npm run test         # Run tests with linting

# CLI Usage
langcon --input <dir> --output <dir> --from python --to typescript
langcon -i ./src -o ./dist -f py -t ts
```

## Adding a New Language Adapter

1. Create parser in `source/adapters/<language>/parser.ts`
2. Create generator in `source/adapters/<language>/generator.ts`
3. Create adapter in `source/adapters/<language>/index.ts`
4. Register adapter in `source/core/engine.ts`
5. Add conversion rules in `source/rules/<source>-to-<target>.ts`

## Coding Conventions

- Use TypeScript strict mode
- Follow XO + Prettier formatting
- Use React functional components with hooks
- Prefer interfaces over type aliases for public APIs
- Use abstract classes for shared adapter logic
- Document public APIs with JSDoc comments

## Testing

```bash
npm test  # Runs prettier, xo, and ava
```

## Key Design Decisions

1. **Language-agnostic AST**: Intermediate representation allows N×M language support with N+M implementations
2. **Rule-based transformation**: Separation of parsing/generation from transformation logic
3. **Polymorphic adapters**: Easy extension for new languages
4. **Ink-based UI**: Rich CLI experience with progress indicators and interactive prompts
