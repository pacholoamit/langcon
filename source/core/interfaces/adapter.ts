/**
 * Core adapter interfaces for language conversion
 */

import type {ASTNode, ProgramNode} from './ast.js';
import type {IConversionRule, ConversionContext} from './rules.js';

/**
 * Supported programming languages
 */
export type SupportedLanguage = 'python' | 'typescript' | 'javascript';

/**
 * Parser interface - converts source code to AST
 */
export interface IParser {
	/**
	 * The language this parser handles
	 */
	readonly language: SupportedLanguage;

	/**
	 * Parse source code into a language-agnostic AST
	 */
	parse(sourceCode: string): ProgramNode;

	/**
	 * Validate source code syntax
	 */
	validate(sourceCode: string): ValidationResult;
}

/**
 * Generator interface - converts AST to source code
 */
export interface IGenerator {
	/**
	 * The language this generator produces
	 */
	readonly language: SupportedLanguage;

	/**
	 * Generate source code from AST
	 */
	generate(ast: ProgramNode, context: ConversionContext): string;

	/**
	 * Format the generated code
	 */
	format(code: string): string;
}

/**
 * Validation result from parser
 */
export interface ValidationResult {
	isValid: boolean;
	errors: ValidationError[];
	warnings: ValidationWarning[];
}

export interface ValidationError {
	message: string;
	line: number;
	column: number;
	severity: 'error';
}

export interface ValidationWarning {
	message: string;
	line: number;
	column: number;
	severity: 'warning';
}

/**
 * Conversion options
 */
export interface ConversionOptions {
	preserveComments: boolean;
	preserveFormatting: boolean;
	useTypeInference: boolean;
	strictMode: boolean;
	indentStyle: 'tabs' | 'spaces';
	indentSize: number;
	lineEnding: 'lf' | 'crlf';
	quoteStyle: 'single' | 'double';
}

/**
 * File conversion result
 */
export interface ConversionResult {
	success: boolean;
	sourceFile: string;
	targetFile: string;
	sourceCode: string;
	targetCode: string;
	errors: ConversionError[];
	warnings: ConversionWarning[];
	stats: ConversionStats;
}

export interface ConversionError {
	message: string;
	line?: number;
	column?: number;
	node?: ASTNode;
}

export interface ConversionWarning {
	message: string;
	line?: number;
	column?: number;
	suggestion?: string;
}

export interface ConversionStats {
	classesConverted: number;
	functionsConverted: number;
	variablesConverted: number;
	importsConverted: number;
	linesOfCode: number;
	conversionTimeMs: number;
}

/**
 * Main language adapter interface
 * Implements the polymorphic adapter pattern for language conversion
 */
export interface ILanguageAdapter {
	/**
	 * The source language this adapter handles
	 */
	readonly sourceLanguage: SupportedLanguage;

	/**
	 * The target language this adapter produces
	 */
	readonly targetLanguage: SupportedLanguage;

	/**
	 * The parser for the source language
	 */
	readonly parser: IParser;

	/**
	 * The generator for the target language
	 */
	readonly generator: IGenerator;

	/**
	 * Conversion rules for this language pair
	 */
	readonly rules: IConversionRule[];

	/**
	 * Convert source code from one language to another
	 */
	convert(
		sourceCode: string,
		options?: Partial<ConversionOptions>,
	): ConversionResult;

	/**
	 * Get file extension for source language
	 */
	getSourceExtension(): string;

	/**
	 * Get file extension for target language
	 */
	getTargetExtension(): string;

	/**
	 * Check if this adapter can handle the conversion
	 */
	canConvert(from: SupportedLanguage, to: SupportedLanguage): boolean;
}

/**
 * Adapter registry for managing language adapters
 */
export interface IAdapterRegistry {
	/**
	 * Register a new adapter
	 */
	register(adapter: ILanguageAdapter): void;

	/**
	 * Get adapter for a specific language pair
	 */
	getAdapter(
		from: SupportedLanguage,
		to: SupportedLanguage,
	): ILanguageAdapter | undefined;

	/**
	 * Get all registered adapters
	 */
	getAllAdapters(): ILanguageAdapter[];

	/**
	 * Check if a conversion is supported
	 */
	isSupported(from: SupportedLanguage, to: SupportedLanguage): boolean;

	/**
	 * Get all supported source languages
	 */
	getSupportedSourceLanguages(): SupportedLanguage[];

	/**
	 * Get supported target languages for a source language
	 */
	getSupportedTargetLanguages(source: SupportedLanguage): SupportedLanguage[];
}
