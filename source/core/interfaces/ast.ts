/**
 * Language-agnostic AST node definitions
 * These nodes serve as the intermediate representation between languages
 */

export type ASTNodeType =
	| 'Program'
	| 'ClassDeclaration'
	| 'FunctionDeclaration'
	| 'MethodDeclaration'
	| 'PropertyDeclaration'
	| 'VariableDeclaration'
	| 'Parameter'
	| 'ImportDeclaration'
	| 'ExportDeclaration'
	| 'ReturnStatement'
	| 'IfStatement'
	| 'ForStatement'
	| 'WhileStatement'
	| 'TryStatement'
	| 'ThrowStatement'
	| 'ExpressionStatement'
	| 'BinaryExpression'
	| 'UnaryExpression'
	| 'CallExpression'
	| 'MemberExpression'
	| 'AssignmentExpression'
	| 'Identifier'
	| 'Literal'
	| 'TemplateLiteral'
	| 'ArrayExpression'
	| 'ObjectExpression'
	| 'ArrowFunctionExpression'
	| 'ListComprehension'
	| 'DictComprehension'
	| 'BlockStatement'
	| 'Comment'
	| 'Decorator'
	| 'TypeAnnotation'
	| 'GenericType';

export interface SourceLocation {
	line: number;
	column: number;
}

export interface SourceRange {
	start: SourceLocation;
	end: SourceLocation;
}

export interface BaseASTNode {
	type: ASTNodeType;
	location?: SourceRange;
	leadingComments?: CommentNode[];
	trailingComments?: CommentNode[];
}

export interface ProgramNode extends BaseASTNode {
	type: 'Program';
	body: ASTNode[];
	sourceType: 'module' | 'script';
}

export interface IdentifierNode extends BaseASTNode {
	type: 'Identifier';
	name: string;
	originalName?: string; // Preserved from source language
}

export interface LiteralNode extends BaseASTNode {
	type: 'Literal';
	value: string | number | boolean | null;
	raw?: string;
}

export interface TemplateLiteralNode extends BaseASTNode {
	type: 'TemplateLiteral';
	quasis: string[]; // String parts between expressions
	expressions: ExpressionNode[]; // Interpolated expressions
}

export interface ComprehensionClause {
	variable: IdentifierNode;
	iterable: ExpressionNode;
	condition?: ExpressionNode; // Optional if condition
}

export interface ListComprehensionNode extends BaseASTNode {
	type: 'ListComprehension';
	expression: ExpressionNode; // The expression to generate (e.g., x * 2)
	clauses: ComprehensionClause[]; // for...in clauses with optional if conditions
}

export interface DictComprehensionNode extends BaseASTNode {
	type: 'DictComprehension';
	keyExpression: ExpressionNode; // Key expression (e.g., k)
	valueExpression: ExpressionNode; // Value expression (e.g., v * 2)
	clauses: ComprehensionClause[]; // for...in clauses with optional if conditions
}

export interface TypeAnnotationNode extends BaseASTNode {
	type: 'TypeAnnotation';
	typeName: string;
	isOptional: boolean;
	isArray: boolean;
	genericParams?: TypeAnnotationNode[];
}

export interface GenericTypeNode extends BaseASTNode {
	type: 'GenericType';
	name: string;
	constraints?: TypeAnnotationNode[];
}

export interface ParameterNode extends BaseASTNode {
	type: 'Parameter';
	name: IdentifierNode;
	typeAnnotation?: TypeAnnotationNode;
	defaultValue?: ExpressionNode;
	isRest: boolean;
	isOptional: boolean;
}

export interface FunctionDeclarationNode extends BaseASTNode {
	type: 'FunctionDeclaration';
	name: IdentifierNode;
	parameters: ParameterNode[];
	returnType?: TypeAnnotationNode;
	body: BlockStatementNode;
	isAsync: boolean;
	isGenerator: boolean;
	decorators?: DecoratorNode[];
	genericParams?: GenericTypeNode[];
	docstring?: string; // Python docstring for JSDoc generation
}

export interface MethodDeclarationNode extends BaseASTNode {
	type: 'MethodDeclaration';
	name: IdentifierNode;
	parameters: ParameterNode[];
	returnType?: TypeAnnotationNode;
	body: BlockStatementNode;
	isAsync: boolean;
	isStatic: boolean;
	isPrivate: boolean;
	isProtected: boolean;
	isAbstract: boolean;
	decorators?: DecoratorNode[];
	genericParams?: GenericTypeNode[];
	docstring?: string; // Python docstring for JSDoc generation
}

export interface PropertyDeclarationNode extends BaseASTNode {
	type: 'PropertyDeclaration';
	name: IdentifierNode;
	typeAnnotation?: TypeAnnotationNode;
	value?: ExpressionNode;
	isStatic: boolean;
	isPrivate: boolean;
	isProtected: boolean;
	isReadonly: boolean;
}

export interface ClassDeclarationNode extends BaseASTNode {
	type: 'ClassDeclaration';
	name: IdentifierNode;
	superClass?: IdentifierNode;
	interfaces?: IdentifierNode[];
	body: Array<MethodDeclarationNode | PropertyDeclarationNode>;
	isAbstract: boolean;
	decorators?: DecoratorNode[];
	genericParams?: GenericTypeNode[];
	docstring?: string; // Python docstring for JSDoc generation
}

export interface VariableDeclarationNode extends BaseASTNode {
	type: 'VariableDeclaration';
	name: IdentifierNode;
	typeAnnotation?: TypeAnnotationNode;
	init?: ExpressionNode;
	kind: 'const' | 'let' | 'var';
}

export interface ImportSpecifier {
	local: IdentifierNode;
	imported?: IdentifierNode;
	isDefault: boolean;
	isNamespace: boolean;
}

export interface ImportDeclarationNode extends BaseASTNode {
	type: 'ImportDeclaration';
	source: string;
	specifiers: ImportSpecifier[];
}

export interface ExportDeclarationNode extends BaseASTNode {
	type: 'ExportDeclaration';
	declaration?: DeclarationNode;
	specifiers?: IdentifierNode[];
	source?: string;
	isDefault: boolean;
}

export interface BlockStatementNode extends BaseASTNode {
	type: 'BlockStatement';
	body: StatementNode[];
}

export interface ReturnStatementNode extends BaseASTNode {
	type: 'ReturnStatement';
	argument?: ExpressionNode;
}

export interface IfStatementNode extends BaseASTNode {
	type: 'IfStatement';
	test: ExpressionNode;
	consequent: BlockStatementNode;
	alternate?: BlockStatementNode | IfStatementNode;
}

export interface ForStatementNode extends BaseASTNode {
	type: 'ForStatement';
	variable: IdentifierNode;
	iterable: ExpressionNode;
	body: BlockStatementNode;
	isForOf: boolean; // for...of vs for...in
}

export interface WhileStatementNode extends BaseASTNode {
	type: 'WhileStatement';
	test: ExpressionNode;
	body: BlockStatementNode;
}

export interface TryStatementNode extends BaseASTNode {
	type: 'TryStatement';
	block: BlockStatementNode;
	handler?: {
		param?: IdentifierNode;
		body: BlockStatementNode;
	};
	finalizer?: BlockStatementNode;
}

export interface ThrowStatementNode extends BaseASTNode {
	type: 'ThrowStatement';
	argument: ExpressionNode;
}

export interface ExpressionStatementNode extends BaseASTNode {
	type: 'ExpressionStatement';
	expression: ExpressionNode;
}

export interface BinaryExpressionNode extends BaseASTNode {
	type: 'BinaryExpression';
	operator: string;
	left: ExpressionNode;
	right: ExpressionNode;
}

export interface UnaryExpressionNode extends BaseASTNode {
	type: 'UnaryExpression';
	operator: string;
	argument: ExpressionNode;
	prefix: boolean;
}

export interface CallExpressionNode extends BaseASTNode {
	type: 'CallExpression';
	callee: ExpressionNode;
	arguments: ExpressionNode[];
}

export interface MemberExpressionNode extends BaseASTNode {
	type: 'MemberExpression';
	object: ExpressionNode;
	property: ExpressionNode;
	computed: boolean;
}

export interface AssignmentExpressionNode extends BaseASTNode {
	type: 'AssignmentExpression';
	operator: string;
	left: ExpressionNode;
	right: ExpressionNode;
}

export interface ArrayExpressionNode extends BaseASTNode {
	type: 'ArrayExpression';
	elements: ExpressionNode[];
}

export interface ObjectPropertyNode {
	key: IdentifierNode | LiteralNode;
	value: ExpressionNode;
	computed: boolean;
	shorthand: boolean;
}

export interface ObjectExpressionNode extends BaseASTNode {
	type: 'ObjectExpression';
	properties: ObjectPropertyNode[];
}

export interface ArrowFunctionExpressionNode extends BaseASTNode {
	type: 'ArrowFunctionExpression';
	parameters: ParameterNode[];
	body: BlockStatementNode | ExpressionNode;
	isAsync: boolean;
	returnType?: TypeAnnotationNode;
}

export interface CommentNode extends BaseASTNode {
	type: 'Comment';
	value: string;
	isBlock: boolean;
}

export interface DecoratorNode extends BaseASTNode {
	type: 'Decorator';
	name: IdentifierNode;
	arguments?: ExpressionNode[];
}

export type ExpressionNode =
	| IdentifierNode
	| LiteralNode
	| TemplateLiteralNode
	| BinaryExpressionNode
	| UnaryExpressionNode
	| CallExpressionNode
	| MemberExpressionNode
	| AssignmentExpressionNode
	| ArrayExpressionNode
	| ObjectExpressionNode
	| ArrowFunctionExpressionNode
	| ListComprehensionNode
	| DictComprehensionNode;

export type StatementNode =
	| ExpressionStatementNode
	| ReturnStatementNode
	| IfStatementNode
	| ForStatementNode
	| WhileStatementNode
	| TryStatementNode
	| ThrowStatementNode
	| BlockStatementNode
	| VariableDeclarationNode;

export type DeclarationNode =
	| FunctionDeclarationNode
	| ClassDeclarationNode
	| VariableDeclarationNode;

export type ASTNode =
	| ProgramNode
	| DeclarationNode
	| StatementNode
	| ExpressionNode
	| MethodDeclarationNode
	| PropertyDeclarationNode
	| ImportDeclarationNode
	| ExportDeclarationNode
	| ParameterNode
	| TypeAnnotationNode
	| GenericTypeNode
	| CommentNode
	| DecoratorNode;
