/**
 * Conversion rules interface for transforming AST nodes
 */

import type {
	ASTNode,
	TypeAnnotationNode,
	IdentifierNode,
	ProgramNode,
} from './ast.js';
import type {SupportedLanguage} from './adapter.js';

/**
 * Type mapping between languages
 */
export interface TypeMapping {
	sourceType: string;
	targetType: string;
	genericMapping?: Record<string, string>;
}

/**
 * Name preservation strategy
 */
export type NamePreservationStrategy =
	| 'exact' // Keep exact name
	| 'camelCase' // Convert to camelCase
	| 'snake_case' // Convert to snake_case
	| 'PascalCase' // Convert to PascalCase
	| 'SCREAMING_SNAKE_CASE'; // Convert to SCREAMING_SNAKE_CASE

/**
 * Operator mapping between languages
 */
export interface OperatorMapping {
	sourceOperator: string;
	targetOperator: string;
	requiresParentheses?: boolean;
}

/**
 * Import mapping between languages
 */
export interface ImportMapping {
	sourceModule: string;
	targetModule: string;
	namedImports?: Record<string, string>;
}

/**
 * Conversion context maintains state during conversion
 */
export interface ConversionContext {
	sourceLanguage: SupportedLanguage;
	targetLanguage: SupportedLanguage;
	currentScope: ScopeContext;
	typeMappings: TypeMapping[];
	operatorMappings: OperatorMapping[];
	importMappings: ImportMapping[];
	namePreservation: NamePreservationConfig;
	indentLevel: number;
	errors: ContextError[];
	warnings: ContextWarning[];
}

export interface ScopeContext {
	variables: Map<string, VariableInfo>;
	functions: Map<string, FunctionInfo>;
	classes: Map<string, ClassInfo>;
	parent?: ScopeContext;
}

export interface VariableInfo {
	name: string;
	originalName: string;
	type?: TypeAnnotationNode;
	isConstant: boolean;
}

export interface FunctionInfo {
	name: string;
	originalName: string;
	parameters: string[];
	returnType?: TypeAnnotationNode;
}

export interface ClassInfo {
	name: string;
	originalName: string;
	methods: string[];
	properties: string[];
}

export interface ContextError {
	message: string;
	node?: ASTNode;
}

export interface ContextWarning {
	message: string;
	node?: ASTNode;
	suggestion?: string;
}

/**
 * Configuration for name preservation
 */
export interface NamePreservationConfig {
	classes: NamePreservationStrategy;
	functions: NamePreservationStrategy;
	methods: NamePreservationStrategy;
	variables: NamePreservationStrategy;
	constants: NamePreservationStrategy;
	parameters: NamePreservationStrategy;
	properties: NamePreservationStrategy;
}

/**
 * Default name preservation config - preserves all names exactly
 */
export const DEFAULT_NAME_PRESERVATION: NamePreservationConfig = {
	classes: 'exact',
	functions: 'exact',
	methods: 'exact',
	variables: 'exact',
	constants: 'exact',
	parameters: 'exact',
	properties: 'exact',
};

/**
 * Rule priority for ordering transformations
 */
export type RulePriority = 'high' | 'normal' | 'low';

/**
 * Conversion rule interface - defines a single transformation rule
 */
export interface IConversionRule {
	/**
	 * Unique identifier for this rule
	 */
	readonly id: string;

	/**
	 * Human-readable description
	 */
	readonly description: string;

	/**
	 * Rule priority for ordering
	 */
	readonly priority: RulePriority;

	/**
	 * Source language this rule applies to
	 */
	readonly sourceLanguage: SupportedLanguage;

	/**
	 * Target language this rule produces
	 */
	readonly targetLanguage: SupportedLanguage;

	/**
	 * Check if this rule applies to a given AST node
	 */
	matches(node: ASTNode): boolean;

	/**
	 * Transform the AST node according to this rule
	 */
	transform(node: ASTNode, context: ConversionContext): ASTNode;
}

/**
 * Rule set interface - collection of conversion rules
 */
export interface IConversionRuleSet {
	/**
	 * Source language for this rule set
	 */
	readonly sourceLanguage: SupportedLanguage;

	/**
	 * Target language for this rule set
	 */
	readonly targetLanguage: SupportedLanguage;

	/**
	 * All rules in this set
	 */
	readonly rules: IConversionRule[];

	/**
	 * Get rules sorted by priority
	 */
	getSortedRules(): IConversionRule[];

	/**
	 * Find matching rule for a node
	 */
	findMatchingRule(node: ASTNode): IConversionRule | undefined;

	/**
	 * Apply all matching rules to transform AST
	 */
	transform(ast: ProgramNode, context: ConversionContext): ProgramNode;
}

/**
 * Utility functions for name conversion
 */
export function convertName(
	name: string,
	strategy: NamePreservationStrategy,
): string {
	switch (strategy) {
		case 'exact': {
			return name;
		}

		case 'camelCase': {
			return toCamelCase(name);
		}

		case 'snake_case': {
			return toSnakeCase(name);
		}

		case 'PascalCase': {
			return toPascalCase(name);
		}

		case 'SCREAMING_SNAKE_CASE': {
			return toScreamingSnakeCase(name);
		}

		default: {
			return name;
		}
	}
}

function toCamelCase(name: string): string {
	return name
		.replace(/_([a-z])/g, (_, letter: string) => letter.toUpperCase())
		.replace(/^([A-Z])/, (_, letter: string) => letter.toLowerCase());
}

function toSnakeCase(name: string): string {
	return name
		.replace(/([A-Z])/g, '_$1')
		.toLowerCase()
		.replace(/^_/, '');
}

function toPascalCase(name: string): string {
	const camel = toCamelCase(name);
	return camel.charAt(0).toUpperCase() + camel.slice(1);
}

function toScreamingSnakeCase(name: string): string {
	return toSnakeCase(name).toUpperCase();
}

/**
 * Create a new conversion context
 */
export function createConversionContext(
	sourceLanguage: SupportedLanguage,
	targetLanguage: SupportedLanguage,
	namePreservation: NamePreservationConfig = DEFAULT_NAME_PRESERVATION,
): ConversionContext {
	return {
		sourceLanguage,
		targetLanguage,
		currentScope: {
			variables: new Map(),
			functions: new Map(),
			classes: new Map(),
		},
		typeMappings: [],
		operatorMappings: [],
		importMappings: [],
		namePreservation,
		indentLevel: 0,
		errors: [],
		warnings: [],
	};
}

/**
 * Create a child scope
 */
export function createChildScope(parent: ScopeContext): ScopeContext {
	return {
		variables: new Map(),
		functions: new Map(),
		classes: new Map(),
		parent,
	};
}

/**
 * Look up a variable in scope chain
 */
export function lookupVariable(
	scope: ScopeContext,
	name: string,
): VariableInfo | undefined {
	const variable = scope.variables.get(name);
	if (variable) {
		return variable;
	}

	if (scope.parent) {
		return lookupVariable(scope.parent, name);
	}

	return undefined;
}

/**
 * Create an identifier node with preserved name
 */
export function createIdentifier(
	name: string,
	originalName?: string,
): IdentifierNode {
	return {
		type: 'Identifier',
		name,
		originalName: originalName ?? name,
	};
}
