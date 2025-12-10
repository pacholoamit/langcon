# TODO.md - Langcon Development Roadmap

## Overview

This document outlines the tasks required to make Langcon a fully-featured code conversion CLI tool that supports directory input, export directory output, and multiple programming languages.

**Priority Focus:** Get the CLI functional first (Phases 1-3), then expand features.

---

## Phase 1: Core Infrastructure (HIGH PRIORITY)

### 1.1 File System Operations

- [x] Create `FileService` class for file system operations
  - [x] Implement recursive directory reading with glob patterns
  - [x] Implement file filtering by extension
  - [x] Implement output directory creation with path resolution
  - [x] Add file conflict resolution (overwrite, skip, rename)
- [x] Create `PathResolver` utility
  - [x] Handle relative and absolute paths
  - [x] Preserve directory structure in output
  - [x] Map source file extensions to target extensions

### 1.2 TUI Interface (REFACTORED)

- [x] Convert from CLI argument parsing (meow) to interactive TUI
  - [x] Create `LanguageSelect` component for source/target language selection
  - [x] Create `PathInput` component for file/directory path input
  - [x] Create `OptionsSelect` component for conversion mode selection
  - [x] Create `ConversionWizard` component for step-by-step wizard flow
  - [x] Update `cli.tsx` to use TUI instead of argument parsing
  - [x] Remove `meow` dependency
- [ ] Implement configuration file support (`.langconrc`, `langcon.config.js`)

### 1.3 Adapter Registry

- [ ] Implement `AdapterRegistry` class
  - [ ] Dynamic adapter registration
  - [ ] Adapter lookup by language pair
  - [ ] Validation of supported conversions
- [ ] Create adapter factory pattern
- [ ] Implement lazy loading for adapters

---

## Phase 2: UI/UX Improvements (HIGH PRIORITY)

### 2.1 Ink Components

- [x] Create `ConversionProgress` component
  - [x] Progress bar for file processing
  - [x] Current file indicator
  - [ ] ETA calculation
- [x] Create `ConversionSummary` component
  - [x] Files converted count
  - [x] Errors and warnings summary
  - [x] Statistics display
- [ ] Create `FileTree` component
  - [ ] Visual file tree for dry-run preview
  - [ ] Color-coded file status
- [x] Create `ErrorDisplay` component
  - [x] Formatted error messages
  - [ ] Source code snippets with line highlights
  - [x] Suggested fixes

### 2.2 Interactive Mode

- [x] Implement interactive TUI wizard with step-by-step flow
- [x] Create language selection using @inkjs/ui Select component
- [x] Create path input using @inkjs/ui TextInput component
- [x] Create conversion mode selection (convert, dry-run, recursive options)
- [ ] Add confirmation prompts for destructive operations

---

## Phase 3: Parser & Generator Improvements (HIGH PRIORITY)

### 3.1 Python Parser Enhancement

- [ ] Add support for f-strings
- [ ] Add support for comprehensions (list, dict, set, generator)
- [ ] Add support for match/case statements (Python 3.10+)
- [ ] Add support for walrus operator (:=)
- [ ] Add support for async context managers
- [ ] Improve decorator parsing with arguments
- [ ] Add dataclass support
- [ ] Add enum class support
- [ ] Handle multi-line strings properly
- [ ] Parse docstrings and convert to JSDoc

### 3.2 TypeScript Generator Enhancement

- [ ] Generate proper TypeScript interfaces from Python TypedDict
- [ ] Generate enums from Python Enum classes
- [ ] Generate decorators with proper transpilation
- [ ] Add JSDoc comment generation
- [ ] Support for type guards
- [ ] Generate proper generic constraints

---

## Phase 4: Conversion Rules Enhancement (MEDIUM PRIORITY)

### 4.1 Type Inference

- [ ] Implement basic type inference from variable usage
- [ ] Infer return types from return statements
- [ ] Infer parameter types from usage patterns
- [ ] Add `unknown` type fallback for ambiguous types

### 4.2 Name Convention Rules

- [ ] Add configurable naming convention transformations
  - [ ] snake_case to camelCase
  - [ ] PascalCase preservation
  - [ ] SCREAMING_SNAKE_CASE for constants
- [ ] Preserve original names in comments (optional)
- [ ] Add name collision detection and resolution

### 4.3 Import/Export Handling

- [ ] Map Python standard library to npm equivalents
- [ ] Generate import suggestions for unmapped modules
- [ ] Handle circular dependencies
- [ ] Support for namespace imports

### 4.4 Advanced Transformations

- [ ] Convert Python comprehensions to functional chains
- [ ] Transform Python context managers to try/finally
- [ ] Convert Python generators to iterators
- [ ] Map Python magic methods to TypeScript patterns

---

## Phase 5: Quality Assurance (MEDIUM PRIORITY)

### 5.1 Testing

- [x] Add unit tests for each parser
- [x] Add unit tests for each generator
- [x] Add integration tests for full conversion pipeline
- [ ] Add snapshot tests for conversion output
- [ ] Add performance benchmarks

### 5.2 Error Handling

- [ ] Implement graceful error recovery in parsers
- [ ] Add detailed error messages with suggestions
- [ ] Create error codes for common issues
- [ ] Add source map generation for error tracing

### 5.3 Validation

- [ ] Validate generated code syntax
- [ ] Check for TypeScript type errors (optional)
- [ ] Lint generated code (optional)
- [ ] Format generated code with Prettier

---

## Phase 6: Advanced Features (MEDIUM PRIORITY)

### 6.1 Watch Mode

- [ ] Implement file system watcher
- [ ] Incremental compilation support
- [ ] Live reload integration

### 6.2 Project Configuration

- [ ] Parse and convert tsconfig.json equivalents
- [ ] Handle project references
- [ ] Support monorepo structures

### 6.3 Plugin System

- [ ] Define plugin API
- [ ] Support custom parsers via plugins
- [ ] Support custom generators via plugins
- [ ] Support custom transformation rules

### 6.4 AI-Assisted Conversion

- [ ] Integrate LLM for complex transformations
- [ ] Smart type inference using AI
- [ ] Code comment generation
- [ ] Idiom translation (Python idioms to TypeScript idioms)

---

## Phase 7: Documentation & Distribution (MEDIUM PRIORITY)

### 7.1 Documentation

- [ ] Write comprehensive README
- [ ] Create API documentation
- [ ] Add usage examples
- [ ] Create migration guides for each language pair
- [ ] Add troubleshooting guide

### 7.2 Distribution

- [ ] Configure npm publishing
- [ ] Add GitHub Actions for CI/CD
- [ ] Create GitHub releases
- [ ] Add homebrew formula
- [ ] Create Docker image

---

## Phase 8: Additional Language Support (LOW PRIORITY)

> **Note:** Focus on making Python to TypeScript conversion robust first before adding new languages.

### 8.1 JavaScript Support

- [ ] Create JavaScript parser
- [ ] Create JavaScript generator
- [ ] Add JavaScript to TypeScript adapter
- [ ] Add Python to JavaScript adapter

### 8.2 Go Support

- [ ] Create Go parser
- [ ] Create Go generator
- [ ] Add Python to Go adapter
- [ ] Add TypeScript to Go adapter

### 8.3 Rust Support

- [ ] Create Rust parser
- [ ] Create Rust generator
- [ ] Add Python to Rust adapter
- [ ] Add TypeScript to Rust adapter

### 8.4 Java Support

- [ ] Create Java parser
- [ ] Create Java generator
- [ ] Add Python to Java adapter
- [ ] Add TypeScript to Java adapter

---

## Completed Sprints

### Sprint 1 (COMPLETED)

1. **File Service Implementation** - Enable directory input/output
2. **CLI Enhancement** - Add required command-line options (`--input`, `--output`, `--from`, `--to`)
3. **Basic Progress UI** - Show conversion progress with Ink
4. **Error Display** - Show meaningful error messages
5. **Single File Conversion** - End-to-end working conversion for single files

### Sprint 2 (COMPLETED)

1. **Directory Support** - Recursive directory processing
2. **Dry Run Mode** - Preview changes without writing
3. **Conversion Summary** - Display statistics after conversion
4. **Basic Testing** - Unit tests for parser, generator, services, and integration tests

### Sprint 3 (COMPLETED)

1. **TUI Refactor** - Converted CLI from argument parsing to interactive TUI
2. **Wizard Components** - Created LanguageSelect, PathInput, OptionsSelect, ConversionWizard
3. **Removed meow dependency** - Now uses @inkjs/ui for interactive components

## Sprint 4 (Next)

1. **f-string Support** - Parse Python f-strings
2. **Comprehension Support** - Convert list/dict comprehensions
3. **JSDoc Generation** - Convert docstrings to JSDoc
4. **Config File Support** - `.langconrc` configuration

---

## Technical Debt

- [ ] Add comprehensive JSDoc to all public APIs
- [ ] Refactor parser tokenizer to separate module
- [ ] Optimize AST traversal for large files
- [ ] Add memory usage monitoring for large directories
- [ ] Implement streaming for large file processing

---

## Notes

- All language adapters follow the polymorphic adapter pattern
- AST is language-agnostic to enable N+M implementations for N×M conversions
- Rules are separate from parsers/generators for maintainability
- Ink components use React patterns for consistent UI
- **Python to TypeScript is the primary use case** - optimize for this first

---

_Last updated: December 2025_
