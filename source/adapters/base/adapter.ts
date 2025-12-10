/**
 * Abstract base adapter implementing common conversion logic
 */

import type {
	ILanguageAdapter,
	IParser,
	IGenerator,
	SupportedLanguage,
	ConversionOptions,
	ConversionResult,
	ConversionStats,
	ConversionError,
	ConversionWarning,
} from '../../core/interfaces/adapter.js';
import type {
	IConversionRule,
	ConversionContext,
} from '../../core/interfaces/rules.js';
import {
	createConversionContext,
	DEFAULT_NAME_PRESERVATION,
} from '../../core/interfaces/rules.js';
import type {ProgramNode} from '../../core/interfaces/ast.js';

/**
 * Default conversion options
 */
export const DEFAULT_CONVERSION_OPTIONS: ConversionOptions = {
	preserveComments: true,
	preserveFormatting: false,
	useTypeInference: true,
	strictMode: true,
	indentStyle: 'tabs',
	indentSize: 1,
	lineEnding: 'lf',
	quoteStyle: 'single',
};

/**
 * File extensions for supported languages
 */
export const LANGUAGE_EXTENSIONS: Record<SupportedLanguage, string> = {
	python: '.py',
	typescript: '.ts',
	javascript: '.js',
};

/**
 * Abstract base class for language adapters
 * Provides common conversion pipeline logic
 */
export abstract class BaseAdapter implements ILanguageAdapter {
	abstract readonly sourceLanguage: SupportedLanguage;
	abstract readonly targetLanguage: SupportedLanguage;
	abstract readonly parser: IParser;
	abstract readonly generator: IGenerator;
	abstract readonly rules: IConversionRule[];

	/**
	 * Convert source code using the conversion pipeline
	 */
	convert(
		sourceCode: string,
		options: Partial<ConversionOptions> = {},
	): ConversionResult {
		const startTime = performance.now();
		const mergedOptions = {...DEFAULT_CONVERSION_OPTIONS, ...options};

		const errors: ConversionError[] = [];
		const warnings: ConversionWarning[] = [];

		try {
			// Step 1: Validate source code
			const validation = this.parser.validate(sourceCode);
			if (!validation.isValid) {
				return this.createFailureResult(
					sourceCode,
					validation.errors.map(e => ({
						message: e.message,
						line: e.line,
						column: e.column,
					})),
					startTime,
				);
			}

			warnings.push(
				...validation.warnings.map(w => ({
					message: w.message,
					line: w.line,
					column: w.column,
				})),
			);

			// Step 2: Parse source code into AST
			const ast = this.parser.parse(sourceCode);

			// Step 3: Create conversion context
			const context = this.createContext(mergedOptions);

			// Step 4: Transform AST using rules
			const transformedAst = this.transformAst(ast, context);

			// Step 5: Collect errors and warnings from context
			errors.push(...context.errors);
			warnings.push(...context.warnings);

			// Step 6: Generate target code
			let targetCode = this.generator.generate(transformedAst, context);

			// Step 7: Format output code
			targetCode = this.generator.format(targetCode);

			// Step 8: Calculate stats
			const stats = this.calculateStats(ast, transformedAst, startTime);

			return {
				success: errors.length === 0,
				sourceFile: '',
				targetFile: '',
				sourceCode,
				targetCode,
				errors,
				warnings,
				stats,
			};
		} catch (error) {
			const errorMessage =
				error instanceof Error ? error.message : 'Unknown error occurred';
			return this.createFailureResult(
				sourceCode,
				[{message: errorMessage}],
				startTime,
			);
		}
	}

	/**
	 * Get file extension for source language
	 */
	getSourceExtension(): string {
		return LANGUAGE_EXTENSIONS[this.sourceLanguage];
	}

	/**
	 * Get file extension for target language
	 */
	getTargetExtension(): string {
		return LANGUAGE_EXTENSIONS[this.targetLanguage];
	}

	/**
	 * Check if this adapter can handle the conversion
	 */
	canConvert(from: SupportedLanguage, to: SupportedLanguage): boolean {
		return from === this.sourceLanguage && to === this.targetLanguage;
	}

	/**
	 * Create conversion context with options
	 */
	protected createContext(_options: ConversionOptions): ConversionContext {
		const context = createConversionContext(
			this.sourceLanguage,
			this.targetLanguage,
			DEFAULT_NAME_PRESERVATION,
		);

		// Add type mappings from rules
		for (const rule of this.rules) {
			this.applyRuleToContext(rule, context);
		}

		return context;
	}

	/**
	 * Transform AST using conversion rules
	 */
	protected transformAst(
		ast: ProgramNode,
		context: ConversionContext,
	): ProgramNode {
		// Sort rules by priority
		const sortedRules = this.getSortedRules();

		// Apply rules to transform AST
		let transformedAst = ast;

		for (const rule of sortedRules) {
			transformedAst = this.applyRuleToAst(transformedAst, rule, context);
		}

		return transformedAst;
	}

	/**
	 * Get rules sorted by priority
	 */
	protected getSortedRules(): IConversionRule[] {
		const priorityOrder = {high: 0, normal: 1, low: 2};
		return [...this.rules].sort(
			(a, b) => priorityOrder[a.priority] - priorityOrder[b.priority],
		);
	}

	/**
	 * Apply a single rule to the AST recursively
	 */
	protected applyRuleToAst(
		ast: ProgramNode,
		rule: IConversionRule,
		context: ConversionContext,
	): ProgramNode {
		const transformedBody = ast.body.map(node => {
			if (rule.matches(node)) {
				return rule.transform(node, context);
			}

			return node;
		});

		return {
			...ast,
			body: transformedBody,
		};
	}

	/**
	 * Apply rule configuration to context (override in subclasses)
	 */
	protected applyRuleToContext(
		_rule: IConversionRule,
		_context: ConversionContext,
	): void {
		// Override in subclasses to add type mappings, etc.
	}

	/**
	 * Create a failure result
	 */
	protected createFailureResult(
		sourceCode: string,
		errors: ConversionError[],
		startTime: number,
	): ConversionResult {
		return {
			success: false,
			sourceFile: '',
			targetFile: '',
			sourceCode,
			targetCode: '',
			errors,
			warnings: [],
			stats: this.createEmptyStats(startTime),
		};
	}

	/**
	 * Calculate conversion statistics
	 */
	protected calculateStats(
		sourceAst: ProgramNode,
		_targetAst: ProgramNode,
		startTime: number,
	): ConversionStats {
		let classes = 0;
		let functions = 0;
		let variables = 0;
		let imports = 0;

		for (const node of sourceAst.body) {
			switch (node.type) {
				case 'ClassDeclaration': {
					classes++;
					break;
				}

				case 'FunctionDeclaration': {
					functions++;
					break;
				}

				case 'VariableDeclaration': {
					variables++;
					break;
				}

				case 'ImportDeclaration': {
					imports++;
					break;
				}
			}
		}

		return {
			classesConverted: classes,
			functionsConverted: functions,
			variablesConverted: variables,
			importsConverted: imports,
			linesOfCode: sourceAst.body.length,
			conversionTimeMs: performance.now() - startTime,
		};
	}

	/**
	 * Create empty stats for failed conversions
	 */
	protected createEmptyStats(startTime: number): ConversionStats {
		return {
			classesConverted: 0,
			functionsConverted: 0,
			variablesConverted: 0,
			importsConverted: 0,
			linesOfCode: 0,
			conversionTimeMs: performance.now() - startTime,
		};
	}
}
