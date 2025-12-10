/**
 * TypeScript code generator - converts AST to TypeScript source code
 */

import type {
	IGenerator,
	SupportedLanguage,
} from '../../core/interfaces/adapter.js';
import type {ConversionContext} from '../../core/interfaces/rules.js';
import type {
	ProgramNode,
	ASTNode,
	ClassDeclarationNode,
	FunctionDeclarationNode,
	MethodDeclarationNode,
	PropertyDeclarationNode,
	VariableDeclarationNode,
	ParameterNode,
	ImportDeclarationNode,
	ExportDeclarationNode,
	TypeAnnotationNode,
	BlockStatementNode,
	StatementNode,
	ExpressionNode,
	IdentifierNode,
	LiteralNode,
	TemplateLiteralNode,
	ListComprehensionNode,
	DictComprehensionNode,
	ReturnStatementNode,
	IfStatementNode,
	ForStatementNode,
	WhileStatementNode,
	TryStatementNode,
	ExpressionStatementNode,
	BinaryExpressionNode,
	UnaryExpressionNode,
	CallExpressionNode,
	MemberExpressionNode,
	AssignmentExpressionNode,
	ArrayExpressionNode,
	ObjectExpressionNode,
	ArrowFunctionExpressionNode,
	DecoratorNode,
	ThrowStatementNode,
} from '../../core/interfaces/ast.js';

/**
 * TypeScript generator implementation
 */
export class TypeScriptGenerator implements IGenerator {
	readonly language: SupportedLanguage = 'typescript';

	private indentChar = '\t';
	private indentLevel = 0;
	private quoteChar = "'";

	/**
	 * Generate TypeScript code from AST
	 */
	generate(ast: ProgramNode, context: ConversionContext): string {
		this.indentLevel = 0;
		const lines: string[] = [];

		// Generate imports first
		const imports = ast.body.filter(node => node.type === 'ImportDeclaration');
		const nonImports = ast.body.filter(
			node => node.type !== 'ImportDeclaration',
		);

		for (const node of imports) {
			const code = this.generateNode(node as ASTNode, context);
			if (code) {
				lines.push(code);
			}
		}

		if (imports.length > 0 && nonImports.length > 0) {
			lines.push('');
		}

		// Generate other declarations
		for (const node of nonImports) {
			const code = this.generateNode(node as ASTNode, context);
			if (code) {
				lines.push(code);
				lines.push('');
			}
		}

		return lines.join('\n').trim() + '\n';
	}

	/**
	 * Format generated code
	 */
	format(code: string): string {
		// Basic formatting - remove multiple blank lines
		return code.replace(/\n{3,}/g, '\n\n');
	}

	/**
	 * Generate code for a single AST node
	 */
	private generateNode(node: ASTNode, context: ConversionContext): string {
		switch (node.type) {
			case 'Program': {
				return this.generate(node as ProgramNode, context);
			}

			case 'ImportDeclaration': {
				return this.generateImport(node as ImportDeclarationNode);
			}

			case 'ExportDeclaration': {
				return this.generateExport(node as ExportDeclarationNode, context);
			}

			case 'ClassDeclaration': {
				return this.generateClass(node as ClassDeclarationNode, context);
			}

			case 'FunctionDeclaration': {
				return this.generateFunction(node as FunctionDeclarationNode, context);
			}

			case 'VariableDeclaration': {
				return this.generateVariable(node as VariableDeclarationNode, context);
			}

			case 'BlockStatement': {
				return this.generateBlock(node as BlockStatementNode, context);
			}

			case 'ReturnStatement': {
				return this.generateReturn(node as ReturnStatementNode, context);
			}

			case 'IfStatement': {
				return this.generateIf(node as IfStatementNode, context);
			}

			case 'ForStatement': {
				return this.generateFor(node as ForStatementNode, context);
			}

			case 'WhileStatement': {
				return this.generateWhile(node as WhileStatementNode, context);
			}

			case 'TryStatement': {
				return this.generateTry(node as TryStatementNode, context);
			}

			case 'ThrowStatement': {
				return this.generateThrow(node as ThrowStatementNode, context);
			}

			case 'ExpressionStatement': {
				return this.generateExpressionStatement(
					node as ExpressionStatementNode,
					context,
				);
			}

			default: {
				// Handle expressions directly
				if (this.isExpression(node)) {
					return this.generateExpression(node as ExpressionNode, context);
				}

				return '';
			}
		}
	}

	/**
	 * Check if node is an expression
	 */
	private isExpression(node: ASTNode): boolean {
		return [
			'Identifier',
			'Literal',
			'TemplateLiteral',
			'BinaryExpression',
			'UnaryExpression',
			'CallExpression',
			'MemberExpression',
			'AssignmentExpression',
			'ArrayExpression',
			'ObjectExpression',
			'ArrowFunctionExpression',
			'ListComprehension',
			'DictComprehension',
		].includes(node.type);
	}

	/**
	 * Generate import declaration
	 */
	private generateImport(node: ImportDeclarationNode): string {
		const specifiers = node.specifiers;

		if (specifiers.length === 0) {
			return `import ${this.quoteChar}${node.source}${this.quoteChar};`;
		}

		const defaultImport = specifiers.find(s => s.isDefault && !s.isNamespace);
		const namespaceImport = specifiers.find(s => s.isNamespace);
		const namedImports = specifiers.filter(s => !s.isDefault && !s.isNamespace);

		const parts: string[] = [];

		if (defaultImport) {
			parts.push(defaultImport.local.name);
		}

		if (namespaceImport) {
			parts.push(`* as ${namespaceImport.local.name}`);
		}

		if (namedImports.length > 0) {
			const names = namedImports.map(s => {
				if (s.imported && s.imported.name !== s.local.name) {
					return `${s.imported.name} as ${s.local.name}`;
				}

				return s.local.name;
			});
			parts.push(`{ ${names.join(', ')} }`);
		}

		// Convert Python module path to TypeScript
		let source = node.source.replace(/\./g, '/');
		if (!source.startsWith('.') && !source.startsWith('@')) {
			source = './' + source;
		}

		return `import ${parts.join(', ')} from ${this.quoteChar}${source}${this.quoteChar};`;
	}

	/**
	 * Generate export declaration
	 */
	private generateExport(
		node: ExportDeclarationNode,
		context: ConversionContext,
	): string {
		if (node.declaration) {
			const decl = this.generateNode(node.declaration, context);
			return node.isDefault ? `export default ${decl}` : `export ${decl}`;
		}

		if (node.specifiers && node.specifiers.length > 0) {
			const names = node.specifiers.map(s => s.name).join(', ');
			if (node.source) {
				return `export { ${names} } from ${this.quoteChar}${node.source}${this.quoteChar};`;
			}

			return `export { ${names} };`;
		}

		return '';
	}

	/**
	 * Generate class declaration
	 */
	private generateClass(
		node: ClassDeclarationNode,
		context: ConversionContext,
	): string {
		const lines: string[] = [];

		// Generate JSDoc from docstring
		if (node.docstring) {
			lines.push(this.generateJSDoc(node.docstring, []));
		}

		// Decorators (as comments for now, since TS decorators need special config)
		if (node.decorators) {
			for (const decorator of node.decorators) {
				lines.push(this.generateDecorator(decorator, context));
			}
		}

		// Class declaration
		let declaration = '';
		if (node.isAbstract) {
			declaration += 'abstract ';
		}

		declaration += `class ${node.name.name}`;

		// Generic parameters
		if (node.genericParams && node.genericParams.length > 0) {
			const params = node.genericParams.map(p => p.name).join(', ');
			declaration += `<${params}>`;
		}

		// Inheritance
		if (node.superClass) {
			declaration += ` extends ${node.superClass.name}`;
		}

		// Interfaces
		if (node.interfaces && node.interfaces.length > 0) {
			const interfaces = node.interfaces.map(i => i.name).join(', ');
			declaration += ` implements ${interfaces}`;
		}

		declaration += ' {';
		lines.push(declaration);

		this.indentLevel++;

		// Properties first
		const properties = node.body.filter(m => m.type === 'PropertyDeclaration');
		const methods = node.body.filter(m => m.type === 'MethodDeclaration');

		for (const prop of properties) {
			lines.push(
				this.generateProperty(prop as PropertyDeclarationNode, context),
			);
		}

		if (properties.length > 0 && methods.length > 0) {
			lines.push('');
		}

		// Methods
		for (let i = 0; i < methods.length; i++) {
			lines.push(
				this.generateMethod(methods[i] as MethodDeclarationNode, context),
			);
			if (i < methods.length - 1) {
				lines.push('');
			}
		}

		this.indentLevel--;
		lines.push('}');

		return lines.join('\n');
	}

	/**
	 * Generate method declaration
	 */
	private generateMethod(
		node: MethodDeclarationNode,
		context: ConversionContext,
	): string {
		const lines: string[] = [];
		const indent = this.getIndent();

		// Generate JSDoc from docstring
		if (node.docstring) {
			const jsdoc = this.generateJSDoc(node.docstring, node.parameters);
			// Add indent to each line of JSDoc
			lines.push(
				...jsdoc
					.split('\n')
					.map((line: string) => (line ? indent + line : line)),
			);
		}

		// Decorators
		if (node.decorators) {
			for (const decorator of node.decorators) {
				// Skip Python-specific decorators
				if (
					decorator.name.name === 'staticmethod' ||
					decorator.name.name === 'classmethod'
				) {
					continue;
				}

				lines.push(indent + this.generateDecorator(decorator, context));
			}
		}

		// Method signature
		let signature = indent;

		// Access modifiers
		if (node.isPrivate) {
			signature += 'private ';
		} else if (node.isProtected) {
			signature += 'protected ';
		}

		if (node.isStatic) {
			signature += 'static ';
		}

		if (node.isAbstract) {
			signature += 'abstract ';
		}

		if (node.isAsync) {
			signature += 'async ';
		}

		// Method name - handle Python __init__ -> constructor
		let methodName = node.name.name;
		if (methodName === '__init__') {
			methodName = 'constructor';
		} else if (methodName.startsWith('__') && methodName.endsWith('__')) {
			// Convert dunder methods
			methodName = methodName.slice(2, -2);
		}

		signature += methodName;

		// Generic parameters
		if (node.genericParams && node.genericParams.length > 0) {
			const params = node.genericParams.map(p => p.name).join(', ');
			signature += `<${params}>`;
		}

		// Parameters - skip 'self' for Python methods
		const params = node.parameters.filter(p => p.name.name !== 'self');
		signature += '(';
		signature += params.map(p => this.generateParameter(p)).join(', ');
		signature += ')';

		// Return type (skip for constructor)
		if (methodName !== 'constructor' && node.returnType) {
			signature += ': ' + this.generateType(node.returnType);
		}

		signature += ' {';
		lines.push(signature);

		// Body
		this.indentLevel++;
		const bodyLines = this.generateBlockBody(node.body, context);
		lines.push(...bodyLines);
		this.indentLevel--;

		lines.push(indent + '}');

		return lines.join('\n');
	}

	/**
	 * Generate property declaration
	 */
	private generateProperty(
		node: PropertyDeclarationNode,
		context: ConversionContext,
	): string {
		const indent = this.getIndent();
		let declaration = indent;

		// Access modifiers
		if (node.isPrivate) {
			declaration += 'private ';
		} else if (node.isProtected) {
			declaration += 'protected ';
		}

		if (node.isStatic) {
			declaration += 'static ';
		}

		if (node.isReadonly) {
			declaration += 'readonly ';
		}

		declaration += node.name.name;

		// Type annotation
		if (node.typeAnnotation) {
			declaration += ': ' + this.generateType(node.typeAnnotation);
		}

		// Initial value
		if (node.value) {
			declaration += ' = ' + this.generateExpression(node.value, context);
		}

		declaration += ';';

		return declaration;
	}

	/**
	 * Generate function declaration
	 */
	private generateFunction(
		node: FunctionDeclarationNode,
		context: ConversionContext,
	): string {
		const lines: string[] = [];

		// Generate JSDoc from docstring
		if (node.docstring) {
			lines.push(this.generateJSDoc(node.docstring, node.parameters));
		}

		// Decorators
		if (node.decorators) {
			for (const decorator of node.decorators) {
				lines.push(this.generateDecorator(decorator, context));
			}
		}

		// Function signature
		let signature = '';

		if (node.isAsync) {
			signature += 'async ';
		}

		signature += `function ${node.name.name}`;

		// Generic parameters
		if (node.genericParams && node.genericParams.length > 0) {
			const params = node.genericParams.map(p => p.name).join(', ');
			signature += `<${params}>`;
		}

		// Parameters
		signature += '(';
		signature += node.parameters.map(p => this.generateParameter(p)).join(', ');
		signature += ')';

		// Return type
		if (node.returnType) {
			signature += ': ' + this.generateType(node.returnType);
		}

		signature += ' {';
		lines.push(signature);

		// Body
		this.indentLevel++;
		const bodyLines = this.generateBlockBody(node.body, context);
		lines.push(...bodyLines);
		this.indentLevel--;

		lines.push('}');

		return lines.join('\n');
	}

	/**
	 * Generate variable declaration
	 */
	private generateVariable(
		node: VariableDeclarationNode,
		context: ConversionContext,
	): string {
		const indent = this.getIndent();
		let declaration = indent + node.kind + ' ' + node.name.name;

		if (node.typeAnnotation) {
			declaration += ': ' + this.generateType(node.typeAnnotation);
		}

		if (node.init) {
			declaration += ' = ' + this.generateExpression(node.init, context);
		}

		declaration += ';';

		return declaration;
	}

	/**
	 * Generate parameter
	 */
	private generateParameter(node: ParameterNode): string {
		let param = '';

		if (node.isRest) {
			param += '...';
		}

		param += node.name.name;

		if (node.isOptional && !node.defaultValue) {
			param += '?';
		}

		if (node.typeAnnotation) {
			param += ': ' + this.generateType(node.typeAnnotation);
		}

		if (node.defaultValue) {
			param += ' = ' + this.generateExpressionSimple(node.defaultValue);
		}

		return param;
	}

	/**
	 * Generate type annotation
	 */
	private generateType(node: TypeAnnotationNode): string {
		let type = node.typeName;

		// Handle generic parameters
		if (node.genericParams && node.genericParams.length > 0) {
			const params = node.genericParams
				.map(p => this.generateType(p))
				.join(', ');
			type += `<${params}>`;
		}

		if (node.isArray) {
			type += '[]';
		}

		if (node.isOptional) {
			type += ' | undefined';
		}

		return type;
	}

	/**
	 * Generate block statement
	 */
	private generateBlock(
		node: BlockStatementNode,
		context: ConversionContext,
	): string {
		const lines = this.generateBlockBody(node, context);
		return lines.join('\n');
	}

	/**
	 * Generate block body
	 */
	private generateBlockBody(
		node: BlockStatementNode,
		context: ConversionContext,
	): string[] {
		const lines: string[] = [];

		for (const stmt of node.body) {
			const code = this.generateStatement(stmt, context);
			if (code) {
				lines.push(code);
			}
		}

		return lines;
	}

	/**
	 * Generate statement
	 */
	private generateStatement(
		node: StatementNode,
		context: ConversionContext,
	): string {
		switch (node.type) {
			case 'ReturnStatement': {
				return this.generateReturn(node as ReturnStatementNode, context);
			}

			case 'IfStatement': {
				return this.generateIf(node as IfStatementNode, context);
			}

			case 'ForStatement': {
				return this.generateFor(node as ForStatementNode, context);
			}

			case 'WhileStatement': {
				return this.generateWhile(node as WhileStatementNode, context);
			}

			case 'TryStatement': {
				return this.generateTry(node as TryStatementNode, context);
			}

			case 'ThrowStatement': {
				return this.generateThrow(node as ThrowStatementNode, context);
			}

			case 'ExpressionStatement': {
				return this.generateExpressionStatement(
					node as ExpressionStatementNode,
					context,
				);
			}

			case 'VariableDeclaration': {
				return this.generateVariable(node as VariableDeclarationNode, context);
			}

			case 'BlockStatement': {
				return this.generateBlock(node as BlockStatementNode, context);
			}

			default: {
				return '';
			}
		}
	}

	/**
	 * Generate return statement
	 */
	private generateReturn(
		node: ReturnStatementNode,
		context: ConversionContext,
	): string {
		const indent = this.getIndent();
		if (node.argument) {
			return (
				indent +
				'return ' +
				this.generateExpression(node.argument, context) +
				';'
			);
		}

		return indent + 'return;';
	}

	/**
	 * Generate if statement
	 */
	private generateIf(
		node: IfStatementNode,
		context: ConversionContext,
	): string {
		const lines: string[] = [];
		const indent = this.getIndent();

		lines.push(
			indent + 'if (' + this.generateExpression(node.test, context) + ') {',
		);

		this.indentLevel++;
		lines.push(...this.generateBlockBody(node.consequent, context));
		this.indentLevel--;

		if (node.alternate) {
			if (node.alternate.type === 'IfStatement') {
				lines.push(
					indent +
						'} else ' +
						this.generateIf(node.alternate, context).trimStart(),
				);
			} else {
				lines.push(indent + '} else {');
				this.indentLevel++;
				lines.push(...this.generateBlockBody(node.alternate, context));
				this.indentLevel--;
				lines.push(indent + '}');
			}
		} else {
			lines.push(indent + '}');
		}

		return lines.join('\n');
	}

	/**
	 * Generate for statement
	 */
	private generateFor(
		node: ForStatementNode,
		context: ConversionContext,
	): string {
		const lines: string[] = [];
		const indent = this.getIndent();

		const keyword = node.isForOf ? 'of' : 'in';
		lines.push(
			indent +
				`for (const ${node.variable.name} ${keyword} ${this.generateExpression(node.iterable, context)}) {`,
		);

		this.indentLevel++;
		lines.push(...this.generateBlockBody(node.body, context));
		this.indentLevel--;

		lines.push(indent + '}');

		return lines.join('\n');
	}

	/**
	 * Generate while statement
	 */
	private generateWhile(
		node: WhileStatementNode,
		context: ConversionContext,
	): string {
		const lines: string[] = [];
		const indent = this.getIndent();

		lines.push(
			indent + 'while (' + this.generateExpression(node.test, context) + ') {',
		);

		this.indentLevel++;
		lines.push(...this.generateBlockBody(node.body, context));
		this.indentLevel--;

		lines.push(indent + '}');

		return lines.join('\n');
	}

	/**
	 * Generate try statement
	 */
	private generateTry(
		node: TryStatementNode,
		context: ConversionContext,
	): string {
		const lines: string[] = [];
		const indent = this.getIndent();

		lines.push(indent + 'try {');

		this.indentLevel++;
		lines.push(...this.generateBlockBody(node.block, context));
		this.indentLevel--;

		if (node.handler) {
			const param = node.handler.param ? node.handler.param.name : 'error';
			lines.push(indent + `} catch (${param}) {`);

			this.indentLevel++;
			lines.push(...this.generateBlockBody(node.handler.body, context));
			this.indentLevel--;
		}

		if (node.finalizer) {
			lines.push(indent + '} finally {');

			this.indentLevel++;
			lines.push(...this.generateBlockBody(node.finalizer, context));
			this.indentLevel--;
		}

		lines.push(indent + '}');

		return lines.join('\n');
	}

	/**
	 * Generate throw statement
	 */
	private generateThrow(
		node: ThrowStatementNode,
		context: ConversionContext,
	): string {
		const indent = this.getIndent();
		return (
			indent + 'throw ' + this.generateExpression(node.argument, context) + ';'
		);
	}

	/**
	 * Generate expression statement
	 */
	private generateExpressionStatement(
		node: ExpressionStatementNode,
		context: ConversionContext,
	): string {
		const indent = this.getIndent();
		return indent + this.generateExpression(node.expression, context) + ';';
	}

	/**
	 * Generate expression
	 */
	private generateExpression(
		node: ExpressionNode,
		context: ConversionContext,
	): string {
		switch (node.type) {
			case 'Identifier': {
				return this.generateIdentifier(node as IdentifierNode);
			}

			case 'Literal': {
				return this.generateLiteral(node as LiteralNode);
			}

			case 'TemplateLiteral': {
				return this.generateTemplateLiteral(
					node as TemplateLiteralNode,
					context,
				);
			}

			case 'BinaryExpression': {
				return this.generateBinary(node as BinaryExpressionNode, context);
			}

			case 'UnaryExpression': {
				return this.generateUnary(node as UnaryExpressionNode, context);
			}

			case 'CallExpression': {
				return this.generateCall(node as CallExpressionNode, context);
			}

			case 'MemberExpression': {
				return this.generateMember(node as MemberExpressionNode, context);
			}

			case 'AssignmentExpression': {
				return this.generateAssignment(
					node as AssignmentExpressionNode,
					context,
				);
			}

			case 'ArrayExpression': {
				return this.generateArray(node as ArrayExpressionNode, context);
			}

			case 'ObjectExpression': {
				return this.generateObject(node as ObjectExpressionNode, context);
			}

			case 'ArrowFunctionExpression': {
				return this.generateArrowFunction(
					node as ArrowFunctionExpressionNode,
					context,
				);
			}

			case 'ListComprehension': {
				return this.generateListComprehension(
					node as ListComprehensionNode,
					context,
				);
			}

			case 'DictComprehension': {
				return this.generateDictComprehension(
					node as DictComprehensionNode,
					context,
				);
			}

			default: {
				return '';
			}
		}
	}

	/**
	 * Generate expression without context (for simple expressions)
	 */
	private generateExpressionSimple(node: ExpressionNode): string {
		const dummyContext = {} as ConversionContext;
		return this.generateExpression(node, dummyContext);
	}

	/**
	 * Generate identifier
	 */
	private generateIdentifier(node: IdentifierNode): string {
		// Handle Python special variables
		const name = node.name;

		// Convert self to this
		if (name === 'self') {
			return 'this';
		}

		// Preserve original name
		return node.originalName ?? name;
	}

	/**
	 * Generate literal
	 */
	private generateLiteral(node: LiteralNode): string {
		if (node.value === null) {
			return 'null';
		}

		if (typeof node.value === 'string') {
			return this.quoteChar + this.escapeString(node.value) + this.quoteChar;
		}

		if (typeof node.value === 'boolean') {
			return node.value ? 'true' : 'false';
		}

		return String(node.value);
	}

	/**
	 * Generate template literal (from Python f-strings)
	 */
	private generateTemplateLiteral(
		node: TemplateLiteralNode,
		context: ConversionContext,
	): string {
		let result = '`';

		for (let i = 0; i < node.quasis.length; i++) {
			// Escape backticks and ${} in the quasi parts
			result += this.escapeTemplateLiteral(node.quasis[i]!);

			// Add expression if there is one
			if (i < node.expressions.length) {
				result +=
					'${' + this.generateExpression(node.expressions[i]!, context) + '}';
			}
		}

		result += '`';
		return result;
	}

	/**
	 * Escape string for template literal
	 */
	private escapeTemplateLiteral(str: string): string {
		return str
			.replace(/\\/g, '\\\\')
			.replace(/`/g, '\\`')
			.replace(/\$\{/g, '\\${');
	}

	/**
	 * Escape string for output
	 */
	private escapeString(str: string): string {
		return str
			.replace(/\\/g, '\\\\')
			.replace(/'/g, "\\'")
			.replace(/"/g, '\\"')
			.replace(/\n/g, '\\n')
			.replace(/\r/g, '\\r')
			.replace(/\t/g, '\\t');
	}

	/**
	 * Generate JSDoc comment from Python docstring
	 * Parses Google-style docstrings and converts to JSDoc format
	 */
	private generateJSDoc(
		docstring: string,
		parameters: ParameterNode[],
	): string {
		const lines: string[] = ['/**'];
		const docLines = docstring.trim().split('\n');

		// Parse the docstring sections
		let currentSection = 'description';
		let descriptionLines: string[] = [];
		const args: Array<{name: string; description: string}> = [];
		let returnDesc = '';

		for (const line of docLines) {
			const trimmed = line.trim();

			// Check for section headers (Google style)
			if (trimmed === 'Args:' || trimmed === 'Arguments:') {
				currentSection = 'args';
				continue;
			}

			if (trimmed === 'Returns:' || trimmed === 'Return:') {
				currentSection = 'returns';
				continue;
			}

			if (trimmed === 'Raises:' || trimmed === 'Yields:') {
				currentSection = 'other';
				continue;
			}

			// Process content based on current section
			switch (currentSection) {
				case 'description': {
					if (trimmed) {
						descriptionLines.push(trimmed);
					}

					break;
				}

				case 'args': {
					// Parse "name: description" or "name (type): description"
					const argMatch = /^\s*(\w+)(?:\s*\([^)]+\))?:\s*(.*)$/.exec(trimmed);
					if (argMatch) {
						args.push({name: argMatch[1]!, description: argMatch[2] ?? ''});
					} else if (args.length > 0 && trimmed) {
						// Continuation of previous arg description
						args[args.length - 1]!.description += ' ' + trimmed;
					}

					break;
				}

				case 'returns': {
					if (trimmed) {
						returnDesc += (returnDesc ? ' ' : '') + trimmed;
					}

					break;
				}
				// No default
			}
		}

		// Add description
		for (const desc of descriptionLines) {
			lines.push(` * ${desc}`);
		}

		// Add blank line before params if there are any
		if ((args.length > 0 || returnDesc) && descriptionLines.length > 0) {
			lines.push(' *');
		}

		// Add @param tags
		for (const arg of args) {
			// Find matching parameter type
			const param = parameters.find(p => p.name.name === arg.name);
			const typeStr = param?.typeAnnotation
				? `{${this.generateType(param.typeAnnotation)}} `
				: '';
			lines.push(` * @param ${typeStr}${arg.name} - ${arg.description}`);
		}

		// Add @returns tag
		if (returnDesc) {
			lines.push(` * @returns ${returnDesc}`);
		}

		lines.push(' */');
		return lines.join('\n');
	}

	/**
	 * Generate list comprehension as array methods
	 * Python: [x * 2 for x in items if x > 0]
	 * TypeScript: items.filter(x => x > 0).map(x => x * 2)
	 */
	private generateListComprehension(
		node: ListComprehensionNode,
		context: ConversionContext,
	): string {
		if (node.clauses.length === 0) {
			return '[]';
		}

		// Get the first clause (we support single clause for now)
		const clause = node.clauses[0]!;
		const varName = this.generateIdentifier(clause.variable);
		const iterable = this.generateExpression(clause.iterable, context);
		const expr = this.generateExpression(node.expression, context);

		// Build the chain: iterable.filter().map()
		let result = iterable;

		// Add filter if there's a condition
		if (clause.condition) {
			const condition = this.generateExpression(clause.condition, context);
			result += `.filter(${varName} => ${condition})`;
		}

		// Add map for the expression (unless it's just the variable)
		if (expr !== varName) {
			result += `.map(${varName} => ${expr})`;
		}

		return result;
	}

	/**
	 * Generate dict comprehension as Object.fromEntries
	 * Python: {k: v * 2 for k, v in items.items()}
	 * TypeScript: Object.fromEntries(items.map(([k, v]) => [k, v * 2]))
	 */
	private generateDictComprehension(
		node: DictComprehensionNode,
		context: ConversionContext,
	): string {
		if (node.clauses.length === 0) {
			return '{}';
		}

		// Get the first clause
		const clause = node.clauses[0]!;
		const varName = this.generateIdentifier(clause.variable);
		const iterable = this.generateExpression(clause.iterable, context);
		const keyExpr = this.generateExpression(node.keyExpression, context);
		const valueExpr = this.generateExpression(node.valueExpression, context);

		// Build the chain
		let innerExpr = iterable;

		// Add filter if there's a condition
		if (clause.condition) {
			const condition = this.generateExpression(clause.condition, context);
			innerExpr += `.filter(${varName} => ${condition})`;
		}

		// Map to key-value pairs
		innerExpr += `.map(${varName} => [${keyExpr}, ${valueExpr}])`;

		return `Object.fromEntries(${innerExpr})`;
	}

	/**
	 * Generate binary expression
	 */
	private generateBinary(
		node: BinaryExpressionNode,
		context: ConversionContext,
	): string {
		const left = this.generateExpression(node.left, context);
		const right = this.generateExpression(node.right, context);

		// Handle Python-specific operators
		let operator = node.operator;

		// Python 'in' operator becomes includes() for arrays
		if (operator === 'in') {
			return `${right}.includes(${left})`;
		}

		// Convert Python == to TypeScript ===
		if (operator === '==') {
			operator = '===';
		}

		// Convert Python != to TypeScript !==
		if (operator === '!=') {
			operator = '!==';
		}

		return `${left} ${operator} ${right}`;
	}

	/**
	 * Generate unary expression
	 */
	private generateUnary(
		node: UnaryExpressionNode,
		context: ConversionContext,
	): string {
		const argument = this.generateExpression(node.argument, context);

		if (node.prefix) {
			return node.operator + argument;
		}

		return argument + node.operator;
	}

	/**
	 * Generate call expression
	 */
	private generateCall(
		node: CallExpressionNode,
		context: ConversionContext,
	): string {
		let callee = this.generateExpression(node.callee, context);

		// Handle Python built-in function conversions
		callee = this.convertBuiltinFunction(callee);

		const args = node.arguments.map(a => this.generateExpression(a, context));

		return `${callee}(${args.join(', ')})`;
	}

	/**
	 * Convert Python built-in functions to TypeScript equivalents
	 */
	private convertBuiltinFunction(name: string): string {
		const builtinMap: Record<string, string> = {
			print: 'console.log',
			len: 'length', // Will need special handling
			str: 'String',
			int: 'Number',
			float: 'Number',
			bool: 'Boolean',
			list: 'Array.from',
			dict: 'Object',
			range: 'Array.from',
			enumerate: 'entries', // Will need special handling
			zip: 'zip', // May need polyfill
			map: 'map', // Array method
			filter: 'filter', // Array method
			isinstance: 'instanceof', // Needs special handling
			type: 'typeof',
		};

		return builtinMap[name] ?? name;
	}

	/**
	 * Generate member expression
	 */
	private generateMember(
		node: MemberExpressionNode,
		context: ConversionContext,
	): string {
		const object = this.generateExpression(node.object, context);
		const property = this.generateExpression(node.property, context);

		if (node.computed) {
			return `${object}[${property}]`;
		}

		return `${object}.${property}`;
	}

	/**
	 * Generate assignment expression
	 */
	private generateAssignment(
		node: AssignmentExpressionNode,
		context: ConversionContext,
	): string {
		const left = this.generateExpression(node.left, context);
		const right = this.generateExpression(node.right, context);

		return `${left} ${node.operator} ${right}`;
	}

	/**
	 * Generate array expression
	 */
	private generateArray(
		node: ArrayExpressionNode,
		context: ConversionContext,
	): string {
		const elements = node.elements.map(e =>
			this.generateExpression(e, context),
		);

		return `[${elements.join(', ')}]`;
	}

	/**
	 * Generate object expression
	 */
	private generateObject(
		node: ObjectExpressionNode,
		context: ConversionContext,
	): string {
		if (node.properties.length === 0) {
			return '{}';
		}

		const props = node.properties.map(p => {
			const key =
				p.key.type === 'Identifier'
					? (p.key as IdentifierNode).name
					: this.generateLiteral(p.key as LiteralNode);
			const value = this.generateExpression(p.value, context);

			if (p.shorthand) {
				return key;
			}

			return `${key}: ${value}`;
		});

		return `{ ${props.join(', ')} }`;
	}

	/**
	 * Generate arrow function expression
	 */
	private generateArrowFunction(
		node: ArrowFunctionExpressionNode,
		context: ConversionContext,
	): string {
		let fn = '';

		if (node.isAsync) {
			fn += 'async ';
		}

		// Parameters
		const params = node.parameters.map(p => this.generateParameter(p));
		if (params.length === 1 && !node.parameters[0]?.typeAnnotation) {
			fn += params[0];
		} else {
			fn += `(${params.join(', ')})`;
		}

		// Return type
		if (node.returnType) {
			fn += ': ' + this.generateType(node.returnType);
		}

		fn += ' => ';

		// Body
		if (node.body.type === 'BlockStatement') {
			fn += '{\n';
			this.indentLevel++;
			fn += this.generateBlockBody(
				node.body as BlockStatementNode,
				context,
			).join('\n');
			this.indentLevel--;
			fn += '\n' + this.getIndent() + '}';
		} else {
			fn += this.generateExpression(node.body as ExpressionNode, context);
		}

		return fn;
	}

	/**
	 * Generate decorator
	 */
	private generateDecorator(
		node: DecoratorNode,
		_context: ConversionContext,
	): string {
		let decorator = '@' + node.name.name;

		if (node.arguments && node.arguments.length > 0) {
			const args = node.arguments.map(a => this.generateExpressionSimple(a));
			decorator += `(${args.join(', ')})`;
		}

		return decorator;
	}

	/**
	 * Get current indentation
	 */
	private getIndent(): string {
		return this.indentChar.repeat(this.indentLevel);
	}
}
