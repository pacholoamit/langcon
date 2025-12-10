/**
 * Python to TypeScript conversion rules
 * Preserves class names, variable names, function names, etc.
 */

import type {
	IConversionRule,
	IConversionRuleSet,
	RulePriority,
	ConversionContext,
	TypeMapping,
	OperatorMapping,
	ImportMapping,
} from '../core/interfaces/rules.js';
import type {SupportedLanguage} from '../core/interfaces/adapter.js';
import type {
	ASTNode,
	ProgramNode,
	ClassDeclarationNode,
	FunctionDeclarationNode,
	MethodDeclarationNode,
	VariableDeclarationNode,
	TypeAnnotationNode,
	IdentifierNode,
} from '../core/interfaces/ast.js';

/**
 * Python to TypeScript type mappings
 */
export const PYTHON_TO_TS_TYPE_MAPPINGS: TypeMapping[] = [
	{sourceType: 'str', targetType: 'string'},
	{sourceType: 'int', targetType: 'number'},
	{sourceType: 'float', targetType: 'number'},
	{sourceType: 'bool', targetType: 'boolean'},
	{sourceType: 'None', targetType: 'void'},
	{sourceType: 'NoneType', targetType: 'null'},
	{sourceType: 'list', targetType: 'Array'},
	{sourceType: 'List', targetType: 'Array'},
	{sourceType: 'dict', targetType: 'Record'},
	{sourceType: 'Dict', targetType: 'Record'},
	{sourceType: 'set', targetType: 'Set'},
	{sourceType: 'Set', targetType: 'Set'},
	{sourceType: 'frozenset', targetType: 'ReadonlySet'},
	{sourceType: 'tuple', targetType: 'readonly'},
	{sourceType: 'Tuple', targetType: 'readonly'},
	{sourceType: 'Any', targetType: 'any'},
	{sourceType: 'object', targetType: 'object'},
	{sourceType: 'bytes', targetType: 'Uint8Array'},
	{sourceType: 'bytearray', targetType: 'Uint8Array'},
	{
		sourceType: 'Callable',
		targetType: 'Function',
		genericMapping: {
			'...': '...args: any[]',
		},
	},
	{sourceType: 'Optional', targetType: 'undefined'},
	{sourceType: 'Union', targetType: '|'},
	{sourceType: 'Literal', targetType: ''},
];

/**
 * Python to TypeScript operator mappings
 */
export const PYTHON_TO_TS_OPERATOR_MAPPINGS: OperatorMapping[] = [
	{sourceOperator: 'and', targetOperator: '&&'},
	{sourceOperator: 'or', targetOperator: '||'},
	{sourceOperator: 'not', targetOperator: '!'},
	{sourceOperator: 'is', targetOperator: '==='},
	{sourceOperator: 'is not', targetOperator: '!=='},
	{
		sourceOperator: '//',
		targetOperator: 'Math.floor(/',
		requiresParentheses: true,
	},
	{sourceOperator: '**', targetOperator: '**'},
	{sourceOperator: '@', targetOperator: '*'}, // Matrix multiplication -> regular
];

/**
 * Python to TypeScript import mappings
 */
export const PYTHON_TO_TS_IMPORT_MAPPINGS: ImportMapping[] = [
	{
		sourceModule: 'typing',
		targetModule: '', // TypeScript has built-in types
		namedImports: {
			List: 'Array',
			Dict: 'Record',
			Set: 'Set',
			Tuple: 'readonly',
			Optional: 'undefined',
			Any: 'any',
			Union: '|',
			Callable: 'Function',
		},
	},
	{
		sourceModule: 'dataclasses',
		targetModule: '', // Use TypeScript classes directly
	},
	{
		sourceModule: 'enum',
		targetModule: '', // TypeScript has built-in enums
	},
	{
		sourceModule: 'abc',
		targetModule: '', // TypeScript has abstract classes
	},
	{
		sourceModule: 'json',
		targetModule: '', // Use built-in JSON
	},
	{
		sourceModule: 're',
		targetModule: '', // Use built-in RegExp
	},
	{
		sourceModule: 'os.path',
		targetModule: 'path',
	},
	{
		sourceModule: 'pathlib',
		targetModule: 'path',
	},
];

/**
 * Abstract base class for conversion rules
 */
abstract class BaseConversionRule implements IConversionRule {
	abstract readonly id: string;
	abstract readonly description: string;
	readonly priority: RulePriority = 'normal';
	readonly sourceLanguage: SupportedLanguage = 'python';
	readonly targetLanguage: SupportedLanguage = 'typescript';

	abstract matches(node: ASTNode): boolean;
	abstract transform(node: ASTNode, context: ConversionContext): ASTNode;
}

/**
 * Rule: Preserve class names exactly
 */
export class PreserveClassNameRule extends BaseConversionRule {
	override readonly id = 'preserve-class-name';
	override readonly description =
		'Preserves class names exactly as defined in Python';
	override readonly priority: RulePriority = 'high';

	override matches(node: ASTNode): boolean {
		return node.type === 'ClassDeclaration';
	}

	override transform(node: ASTNode, _context: ConversionContext): ASTNode {
		const classNode = node as ClassDeclarationNode;

		// Ensure original name is preserved
		return {
			...classNode,
			name: {
				...classNode.name,
				name: classNode.name.originalName ?? classNode.name.name,
				originalName: classNode.name.originalName ?? classNode.name.name,
			},
		};
	}
}

/**
 * Rule: Preserve function names exactly
 */
export class PreserveFunctionNameRule extends BaseConversionRule {
	override readonly id = 'preserve-function-name';
	override readonly description =
		'Preserves function names exactly as defined in Python';
	override readonly priority: RulePriority = 'high';

	override matches(node: ASTNode): boolean {
		return node.type === 'FunctionDeclaration';
	}

	override transform(node: ASTNode, _context: ConversionContext): ASTNode {
		const funcNode = node as FunctionDeclarationNode;

		return {
			...funcNode,
			name: {
				...funcNode.name,
				name: funcNode.name.originalName ?? funcNode.name.name,
				originalName: funcNode.name.originalName ?? funcNode.name.name,
			},
		};
	}
}

/**
 * Rule: Preserve method names exactly (except dunder methods)
 */
export class PreserveMethodNameRule extends BaseConversionRule {
	override readonly id = 'preserve-method-name';
	override readonly description =
		'Preserves method names, converting Python dunder methods to TypeScript equivalents';
	override readonly priority: RulePriority = 'high';

	private readonly methodMappings: Record<string, string> = {
		__init__: 'constructor',
		__str__: 'toString',
		__repr__: 'toString',
		__len__: 'length',
		__iter__: '[Symbol.iterator]',
		__next__: 'next',
		__eq__: 'equals',
		__ne__: 'notEquals',
		__lt__: 'lessThan',
		__le__: 'lessThanOrEqual',
		__gt__: 'greaterThan',
		__ge__: 'greaterThanOrEqual',
		__add__: 'add',
		__sub__: 'subtract',
		__mul__: 'multiply',
		__truediv__: 'divide',
		__getitem__: 'get',
		__setitem__: 'set',
		__delitem__: 'delete',
		__contains__: 'includes',
		__call__: 'invoke',
		__enter__: 'enter',
		__exit__: 'exit',
	};

	override matches(node: ASTNode): boolean {
		return node.type === 'MethodDeclaration';
	}

	override transform(node: ASTNode, _context: ConversionContext): ASTNode {
		const methodNode = node as MethodDeclarationNode;
		const originalName = methodNode.name.originalName ?? methodNode.name.name;

		// Check if it's a dunder method that needs conversion
		const mappedName = this.methodMappings[originalName];

		return {
			...methodNode,
			name: {
				...methodNode.name,
				name: mappedName ?? originalName,
				originalName,
			},
		};
	}
}

/**
 * Rule: Preserve variable names exactly
 */
export class PreserveVariableNameRule extends BaseConversionRule {
	override readonly id = 'preserve-variable-name';
	override readonly description =
		'Preserves variable names exactly as defined in Python';
	override readonly priority: RulePriority = 'high';

	override matches(node: ASTNode): boolean {
		return node.type === 'VariableDeclaration';
	}

	override transform(node: ASTNode, _context: ConversionContext): ASTNode {
		const varNode = node as VariableDeclarationNode;

		return {
			...varNode,
			name: {
				...varNode.name,
				name: varNode.name.originalName ?? varNode.name.name,
				originalName: varNode.name.originalName ?? varNode.name.name,
			},
		};
	}
}

/**
 * Rule: Convert Python types to TypeScript types
 */
export class TypeConversionRule extends BaseConversionRule {
	override readonly id = 'type-conversion';
	override readonly description =
		'Converts Python type annotations to TypeScript types';

	private readonly typeMap: Map<string, string>;

	constructor() {
		super();
		this.typeMap = new Map(
			PYTHON_TO_TS_TYPE_MAPPINGS.map(m => [m.sourceType, m.targetType]),
		);
	}

	override matches(node: ASTNode): boolean {
		return (
			node.type === 'FunctionDeclaration' ||
			node.type === 'MethodDeclaration' ||
			node.type === 'VariableDeclaration' ||
			node.type === 'ClassDeclaration'
		);
	}

	override transform(node: ASTNode, context: ConversionContext): ASTNode {
		switch (node.type) {
			case 'FunctionDeclaration': {
				return this.transformFunction(node as FunctionDeclarationNode, context);
			}

			case 'MethodDeclaration': {
				return this.transformMethod(node as MethodDeclarationNode, context);
			}

			case 'VariableDeclaration': {
				return this.transformVariable(node as VariableDeclarationNode);
			}

			default: {
				return node;
			}
		}
	}

	private transformFunction(
		node: FunctionDeclarationNode,
		_context: ConversionContext,
	): FunctionDeclarationNode {
		return {
			...node,
			parameters: node.parameters.map(p => ({
				...p,
				typeAnnotation: p.typeAnnotation
					? this.convertType(p.typeAnnotation)
					: undefined,
			})),
			returnType: node.returnType
				? this.convertType(node.returnType)
				: undefined,
		};
	}

	private transformMethod(
		node: MethodDeclarationNode,
		_context: ConversionContext,
	): MethodDeclarationNode {
		return {
			...node,
			parameters: node.parameters.map(p => ({
				...p,
				typeAnnotation: p.typeAnnotation
					? this.convertType(p.typeAnnotation)
					: undefined,
			})),
			returnType: node.returnType
				? this.convertType(node.returnType)
				: undefined,
		};
	}

	private transformVariable(
		node: VariableDeclarationNode,
	): VariableDeclarationNode {
		return {
			...node,
			typeAnnotation: node.typeAnnotation
				? this.convertType(node.typeAnnotation)
				: undefined,
		};
	}

	private convertType(type: TypeAnnotationNode): TypeAnnotationNode {
		const mappedType = this.typeMap.get(type.typeName) ?? type.typeName;

		return {
			...type,
			typeName: mappedType,
			genericParams: type.genericParams?.map(p => this.convertType(p)),
		};
	}
}

/**
 * Rule: Convert Python self parameter to TypeScript this
 */
export class SelfToThisRule extends BaseConversionRule {
	override readonly id = 'self-to-this';
	override readonly description =
		'Converts Python self parameter usage to TypeScript this';

	override matches(node: ASTNode): boolean {
		return node.type === 'MethodDeclaration';
	}

	override transform(node: ASTNode, _context: ConversionContext): ASTNode {
		const methodNode = node as MethodDeclarationNode;

		// Filter out 'self' parameter
		const parameters = methodNode.parameters.filter(
			p => p.name.name !== 'self',
		);

		return {
			...methodNode,
			parameters,
		};
	}
}

/**
 * Rule: Skip Python typing imports (TypeScript has built-in types)
 */
export class SkipTypingImportsRule extends BaseConversionRule {
	override readonly id = 'skip-typing-imports';
	override readonly description = 'Removes Python typing module imports';
	override readonly priority: RulePriority = 'high';

	private readonly skipModules = new Set([
		'typing',
		'typing_extensions',
		'dataclasses',
		'abc',
		'enum',
	]);

	override matches(node: ASTNode): boolean {
		if (node.type !== 'ImportDeclaration') {
			return false;
		}

		const importNode = node as {type: string; source: string};
		return this.skipModules.has(importNode.source);
	}

	override transform(_node: ASTNode, _context: ConversionContext): ASTNode {
		// Return an empty import that will be filtered out
		return {
			type: 'ImportDeclaration',
			source: '',
			specifiers: [],
		} as ASTNode;
	}
}

/**
 * Python to TypeScript conversion rule set
 */
export class PythonToTypeScriptRuleSet implements IConversionRuleSet {
	readonly sourceLanguage: SupportedLanguage = 'python';
	readonly targetLanguage: SupportedLanguage = 'typescript';

	readonly rules: IConversionRule[] = [
		new PreserveClassNameRule(),
		new PreserveFunctionNameRule(),
		new PreserveMethodNameRule(),
		new PreserveVariableNameRule(),
		new TypeConversionRule(),
		new SelfToThisRule(),
		new SkipTypingImportsRule(),
	];

	/**
	 * Get rules sorted by priority
	 */
	getSortedRules(): IConversionRule[] {
		const priorityOrder: Record<RulePriority, number> = {
			high: 0,
			normal: 1,
			low: 2,
		};
		return [...this.rules].sort(
			(a, b) => priorityOrder[a.priority] - priorityOrder[b.priority],
		);
	}

	/**
	 * Find matching rule for a node
	 */
	findMatchingRule(node: ASTNode): IConversionRule | undefined {
		for (const rule of this.getSortedRules()) {
			if (rule.matches(node)) {
				return rule;
			}
		}

		return undefined;
	}

	/**
	 * Apply all matching rules to transform AST
	 */
	transform(ast: ProgramNode, context: ConversionContext): ProgramNode {
		const transformedBody = ast.body.map(node => {
			let transformedNode = node;

			for (const rule of this.getSortedRules()) {
				if (rule.matches(transformedNode)) {
					transformedNode = rule.transform(transformedNode, context);
				}
			}

			return transformedNode;
		});

		// Filter out empty imports
		const filteredBody = transformedBody.filter(node => {
			if (node.type === 'ImportDeclaration') {
				const importNode = node as {source: string; specifiers: unknown[]};
				return importNode.source !== '' || importNode.specifiers.length > 0;
			}

			return true;
		});

		return {
			...ast,
			body: filteredBody,
		};
	}
}

/**
 * Create identifier with preserved original name
 */
export function createPreservedIdentifier(
	name: string,
	originalName?: string,
): IdentifierNode {
	return {
		type: 'Identifier',
		name,
		originalName: originalName ?? name,
	};
}
