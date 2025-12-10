/**
 * Python parser - converts Python source code to AST
 */

import type {
	IParser,
	SupportedLanguage,
	ValidationResult,
	ValidationError,
	ValidationWarning,
} from '../../core/interfaces/adapter.js';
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
	TypeAnnotationNode,
	BlockStatementNode,
	StatementNode,
	ExpressionNode,
	IdentifierNode,
	LiteralNode,
	TemplateLiteralNode,
	ListComprehensionNode,
	DictComprehensionNode,
	ComprehensionClause,
	ReturnStatementNode,
	IfStatementNode,
	ForStatementNode,
	WhileStatementNode,
	TryStatementNode,
	ExpressionStatementNode,
	CallExpressionNode,
	MemberExpressionNode,
	AssignmentExpressionNode,
	DecoratorNode,
	ImportSpecifier,
} from '../../core/interfaces/ast.js';

/**
 * Token types for Python lexer
 */
type TokenType =
	| 'KEYWORD'
	| 'IDENTIFIER'
	| 'NUMBER'
	| 'STRING'
	| 'FSTRING'
	| 'OPERATOR'
	| 'DELIMITER'
	| 'NEWLINE'
	| 'INDENT'
	| 'DEDENT'
	| 'COMMENT'
	| 'EOF';

interface Token {
	type: TokenType;
	value: string;
	line: number;
	column: number;
}

/**
 * Python keywords
 */
const PYTHON_KEYWORDS = new Set([
	'False',
	'None',
	'True',
	'and',
	'as',
	'assert',
	'async',
	'await',
	'break',
	'class',
	'continue',
	'def',
	'del',
	'elif',
	'else',
	'except',
	'finally',
	'for',
	'from',
	'global',
	'if',
	'import',
	'in',
	'is',
	'lambda',
	'nonlocal',
	'not',
	'or',
	'pass',
	'raise',
	'return',
	'try',
	'while',
	'with',
	'yield',
]);

/**
 * Python to TypeScript type mapping
 */
const PYTHON_TYPE_MAP: Record<string, string> = {
	str: 'string',
	int: 'number',
	float: 'number',
	bool: 'boolean',
	None: 'void',
	list: 'Array',
	List: 'Array',
	dict: 'Record',
	Dict: 'Record',
	set: 'Set',
	Set: 'Set',
	tuple: 'readonly',
	Tuple: 'readonly',
	Any: 'any',
	Optional: 'undefined',
	Union: '|',
	Callable: 'Function',
};

/**
 * Python parser implementation
 */
export class PythonParser implements IParser {
	readonly language: SupportedLanguage = 'python';

	private tokens: Token[] = [];
	private current = 0;

	/**
	 * Parse Python source code into AST
	 */
	parse(sourceCode: string): ProgramNode {
		this.tokens = this.tokenize(sourceCode);
		this.current = 0;

		const body: ASTNode[] = [];

		while (!this.isAtEnd()) {
			const node = this.parseTopLevelStatement();
			if (node) {
				body.push(node);
			}
		}

		return {
			type: 'Program',
			body,
			sourceType: 'module',
		};
	}

	/**
	 * Validate Python source code
	 */
	validate(sourceCode: string): ValidationResult {
		const errors: ValidationError[] = [];
		const warnings: ValidationWarning[] = [];

		try {
			// Basic validation - check for syntax issues
			const lines = sourceCode.split('\n');
			let indentStack: number[] = [0];

			for (let i = 0; i < lines.length; i++) {
				const line = lines[i]!;
				const trimmed = line.trim();

				// Skip empty lines and comments
				if (trimmed === '' || trimmed.startsWith('#')) {
					continue;
				}

				// Check indentation
				const indent = this.getIndentation(line);
				const currentIndent = indentStack[indentStack.length - 1]!;

				if (indent > currentIndent) {
					indentStack.push(indent);
				} else if (indent < currentIndent) {
					while (
						indentStack.length > 1 &&
						indentStack[indentStack.length - 1]! > indent
					) {
						indentStack.pop();
					}

					if (indentStack[indentStack.length - 1] !== indent) {
						errors.push({
							message: 'Inconsistent indentation',
							line: i + 1,
							column: 1,
							severity: 'error',
						});
					}
				}

				// Check for common issues
				if (trimmed.endsWith(':') && i + 1 < lines.length) {
					const nextLine = lines[i + 1]!;
					const nextTrimmed = nextLine.trim();
					const nextIndent = this.getIndentation(nextLine);

					if (nextTrimmed !== '' && nextIndent <= indent) {
						warnings.push({
							message: 'Expected indented block after colon',
							line: i + 1,
							column: line.length,
							severity: 'warning',
						});
					}
				}
			}
		} catch (error) {
			errors.push({
				message: error instanceof Error ? error.message : 'Unknown error',
				line: 1,
				column: 1,
				severity: 'error',
			});
		}

		return {
			isValid: errors.length === 0,
			errors,
			warnings,
		};
	}

	/**
	 * Get indentation level of a line
	 */
	private getIndentation(line: string): number {
		let indent = 0;
		for (const char of line) {
			if (char === ' ') {
				indent++;
			} else if (char === '\t') {
				indent += 4;
			} else {
				break;
			}
		}

		return indent;
	}

	/**
	 * Preprocess source code to handle multi-line docstrings
	 * Converts multi-line triple-quoted strings to single-line representations
	 */
	private preprocessDocstrings(sourceCode: string): string {
		let result = sourceCode;
		const tripleQuotePatterns = ['"""', "'''"];

		for (const quote of tripleQuotePatterns) {
			let searchStart = 0;
			while (true) {
				const start = result.indexOf(quote, searchStart);
				if (start === -1) break;

				const end = result.indexOf(quote, start + 3);
				if (end === -1) break;

				// Extract the docstring content
				const content = result.slice(start + 3, end);
				// Replace newlines with a placeholder for single-line processing
				const normalized = content.replace(/\n/g, '\\n');
				// Replace the multi-line docstring with a normalized version
				result =
					result.slice(0, start) +
					quote +
					normalized +
					quote +
					result.slice(end + 3);

				searchStart = start + 6 + normalized.length;
			}
		}

		return result;
	}

	/**
	 * Tokenize Python source code
	 */
	private tokenize(sourceCode: string): Token[] {
		// Preprocess to handle multi-line docstrings
		const processedCode = this.preprocessDocstrings(sourceCode);

		const tokens: Token[] = [];
		const lines = processedCode.split('\n');
		let indentStack = [0];

		for (let lineNum = 0; lineNum < lines.length; lineNum++) {
			const line = lines[lineNum]!;
			let column = 0;

			// Handle indentation
			const indent = this.getIndentation(line);
			const trimmed = line.trim();

			if (trimmed === '' || trimmed.startsWith('#')) {
				if (trimmed.startsWith('#')) {
					tokens.push({
						type: 'COMMENT',
						value: trimmed.slice(1).trim(),
						line: lineNum + 1,
						column: column + 1,
					});
				}

				continue;
			}

			const currentIndent = indentStack[indentStack.length - 1]!;

			if (indent > currentIndent) {
				tokens.push({
					type: 'INDENT',
					value: '',
					line: lineNum + 1,
					column: 1,
				});
				indentStack.push(indent);
			} else if (indent < currentIndent) {
				while (
					indentStack.length > 1 &&
					indentStack[indentStack.length - 1]! > indent
				) {
					tokens.push({
						type: 'DEDENT',
						value: '',
						line: lineNum + 1,
						column: 1,
					});
					indentStack.pop();
				}
			}

			// Tokenize the line content
			column = indent;
			while (column < line.length) {
				const char = line[column]!;

				// Skip whitespace
				if (char === ' ' || char === '\t') {
					column++;
					continue;
				}

				// Comments
				if (char === '#') {
					tokens.push({
						type: 'COMMENT',
						value: line.slice(column + 1).trim(),
						line: lineNum + 1,
						column: column + 1,
					});
					break;
				}

				// F-strings (f"..." or f'...')
				if (
					(char === 'f' || char === 'F') &&
					column + 1 < line.length &&
					(line[column + 1] === '"' || line[column + 1] === "'")
				) {
					const {token, endColumn} = this.tokenizeFString(
						line,
						column,
						lineNum + 1,
					);
					tokens.push(token);
					column = endColumn;
					continue;
				}

				// Strings
				if (char === '"' || char === "'") {
					const {token, endColumn} = this.tokenizeString(
						line,
						column,
						lineNum + 1,
					);
					tokens.push(token);
					column = endColumn;
					continue;
				}

				// Numbers
				if (/\d/.test(char)) {
					const {token, endColumn} = this.tokenizeNumber(
						line,
						column,
						lineNum + 1,
					);
					tokens.push(token);
					column = endColumn;
					continue;
				}

				// Identifiers and keywords
				if (/[a-zA-Z_]/.test(char)) {
					const {token, endColumn} = this.tokenizeIdentifier(
						line,
						column,
						lineNum + 1,
					);
					tokens.push(token);
					column = endColumn;
					continue;
				}

				// Operators and delimiters
				const {token, endColumn} = this.tokenizeOperator(
					line,
					column,
					lineNum + 1,
				);
				if (token) {
					tokens.push(token);
				}

				column = endColumn;
			}

			tokens.push({
				type: 'NEWLINE',
				value: '\n',
				line: lineNum + 1,
				column: line.length + 1,
			});
		}

		// Add remaining DEDENTs
		while (indentStack.length > 1) {
			tokens.push({
				type: 'DEDENT',
				value: '',
				line: lines.length,
				column: 1,
			});
			indentStack.pop();
		}

		tokens.push({
			type: 'EOF',
			value: '',
			line: lines.length,
			column: 1,
		});

		return tokens;
	}

	private tokenizeString(
		line: string,
		start: number,
		lineNum: number,
	): {token: Token; endColumn: number} {
		const quote = line[start]!;
		let end = start + 1;
		let value = '';

		// Check for triple quotes
		const isTriple = line.slice(start, start + 3) === quote.repeat(3);
		if (isTriple) {
			end = start + 3;
			const endQuote = line.indexOf(quote.repeat(3), end);
			if (endQuote !== -1) {
				value = line.slice(end, endQuote);
				end = endQuote + 3;
			}
		} else {
			while (end < line.length) {
				const char = line[end]!;
				if (char === '\\' && end + 1 < line.length) {
					value += char + line[end + 1]!;
					end += 2;
					continue;
				}

				if (char === quote) {
					end++;
					break;
				}

				value += char;
				end++;
			}
		}

		return {
			token: {
				type: 'STRING',
				value,
				line: lineNum,
				column: start + 1,
			},
			endColumn: end,
		};
	}

	private tokenizeFString(
		line: string,
		start: number,
		lineNum: number,
	): {token: Token; endColumn: number} {
		// Skip the 'f' prefix
		const quote = line[start + 1]!;
		let end = start + 2;
		let value = '';

		// Parse the f-string content, keeping track of braces
		while (end < line.length) {
			const char = line[end]!;

			if (char === '\\' && end + 1 < line.length) {
				value += char + line[end + 1]!;
				end += 2;
				continue;
			}

			if (char === quote) {
				end++;
				break;
			}

			// Keep braces and their content as-is for later parsing
			if (char === '{') {
				// Handle escaped braces {{ -> {
				if (end + 1 < line.length && line[end + 1] === '{') {
					value += '{{';
					end += 2;
					continue;
				}

				// Find matching closing brace
				let braceDepth = 1;
				let braceEnd = end + 1;
				while (braceEnd < line.length && braceDepth > 0) {
					if (line[braceEnd] === '{') {
						braceDepth++;
					} else if (line[braceEnd] === '}') {
						braceDepth--;
					}

					braceEnd++;
				}

				value += line.slice(end, braceEnd);
				end = braceEnd;
				continue;
			}

			// Handle escaped braces }} -> }
			if (char === '}' && end + 1 < line.length && line[end + 1] === '}') {
				value += '}}';
				end += 2;
				continue;
			}

			value += char;
			end++;
		}

		return {
			token: {
				type: 'FSTRING',
				value,
				line: lineNum,
				column: start + 1,
			},
			endColumn: end,
		};
	}

	private tokenizeNumber(
		line: string,
		start: number,
		lineNum: number,
	): {token: Token; endColumn: number} {
		let end = start;
		let hasDecimal = false;

		while (end < line.length) {
			const char = line[end]!;
			if (/\d/.test(char)) {
				end++;
			} else if (char === '.' && !hasDecimal) {
				hasDecimal = true;
				end++;
			} else {
				break;
			}
		}

		return {
			token: {
				type: 'NUMBER',
				value: line.slice(start, end),
				line: lineNum,
				column: start + 1,
			},
			endColumn: end,
		};
	}

	private tokenizeIdentifier(
		line: string,
		start: number,
		lineNum: number,
	): {token: Token; endColumn: number} {
		let end = start;

		while (end < line.length && /[a-zA-Z0-9_]/.test(line[end]!)) {
			end++;
		}

		const value = line.slice(start, end);
		const type: TokenType = PYTHON_KEYWORDS.has(value)
			? 'KEYWORD'
			: 'IDENTIFIER';

		return {
			token: {
				type,
				value,
				line: lineNum,
				column: start + 1,
			},
			endColumn: end,
		};
	}

	private tokenizeOperator(
		line: string,
		start: number,
		lineNum: number,
	): {token: Token | null; endColumn: number} {
		const twoChar = line.slice(start, start + 2);
		const oneChar = line[start]!;

		// Two-character operators
		const twoCharOps = [
			'==',
			'!=',
			'<=',
			'>=',
			'+=',
			'-=',
			'*=',
			'/=',
			'//=',
			'**',
			'//',
			'->',
			':=',
			'<<',
			'>>',
		];
		if (twoCharOps.includes(twoChar)) {
			return {
				token: {
					type: 'OPERATOR',
					value: twoChar,
					line: lineNum,
					column: start + 1,
				},
				endColumn: start + 2,
			};
		}

		// Single-character operators and delimiters
		const operators = '+-*/%=<>!&|^~';
		const delimiters = '()[]{}:;,@.';

		if (operators.includes(oneChar)) {
			return {
				token: {
					type: 'OPERATOR',
					value: oneChar,
					line: lineNum,
					column: start + 1,
				},
				endColumn: start + 1,
			};
		}

		if (delimiters.includes(oneChar)) {
			return {
				token: {
					type: 'DELIMITER',
					value: oneChar,
					line: lineNum,
					column: start + 1,
				},
				endColumn: start + 1,
			};
		}

		return {token: null, endColumn: start + 1};
	}

	/**
	 * Check if at end of tokens
	 */
	private isAtEnd(): boolean {
		return (
			this.current >= this.tokens.length ||
			this.tokens[this.current]!.type === 'EOF'
		);
	}

	/**
	 * Get current token
	 */
	private peek(): Token {
		return this.tokens[this.current]!;
	}

	/**
	 * Advance to next token
	 */
	private advance(): Token {
		if (!this.isAtEnd()) {
			this.current++;
		}

		return this.tokens[this.current - 1]!;
	}

	/**
	 * Check if current token matches type and value
	 */
	private check(type: TokenType, value?: string): boolean {
		if (this.isAtEnd()) {
			return false;
		}

		const token = this.peek();
		if (token.type !== type) {
			return false;
		}

		if (value !== undefined && token.value !== value) {
			return false;
		}

		return true;
	}

	/**
	 * Match and consume token
	 */
	private match(type: TokenType, value?: string): boolean {
		if (this.check(type, value)) {
			this.advance();
			return true;
		}

		return false;
	}

	/**
	 * Skip newlines and comments
	 */
	private skipNewlines(): void {
		while (this.match('NEWLINE') || this.match('COMMENT')) {
			// Skip
		}
	}

	/**
	 * Parse top-level statement
	 */
	private parseTopLevelStatement(): ASTNode | null {
		this.skipNewlines();

		if (this.isAtEnd()) {
			return null;
		}

		// Decorators
		const decorators: DecoratorNode[] = [];
		while (this.check('DELIMITER', '@')) {
			decorators.push(this.parseDecorator());
			this.skipNewlines();
		}

		if (this.check('KEYWORD', 'class')) {
			return this.parseClassDeclaration(decorators);
		}

		if (this.check('KEYWORD', 'def') || this.check('KEYWORD', 'async')) {
			return this.parseFunctionDeclaration(decorators);
		}

		if (this.check('KEYWORD', 'import') || this.check('KEYWORD', 'from')) {
			return this.parseImportDeclaration();
		}

		return this.parseStatement();
	}

	/**
	 * Parse decorator
	 */
	private parseDecorator(): DecoratorNode {
		this.advance(); // @
		const name = this.parseIdentifier();
		let args: ExpressionNode[] | undefined;

		if (this.match('DELIMITER', '(')) {
			args = [];
			while (!this.check('DELIMITER', ')') && !this.isAtEnd()) {
				args.push(this.parseExpression());
				if (!this.match('DELIMITER', ',')) {
					break;
				}
			}

			this.match('DELIMITER', ')');
		}

		return {
			type: 'Decorator',
			name,
			arguments: args,
		};
	}

	/**
	 * Parse class declaration
	 */
	private parseClassDeclaration(
		decorators: DecoratorNode[],
	): ClassDeclarationNode {
		this.advance(); // class
		const name = this.parseIdentifier();

		let superClass: IdentifierNode | undefined;
		const interfaces: IdentifierNode[] = [];

		if (this.match('DELIMITER', '(')) {
			// Parse inheritance
			while (!this.check('DELIMITER', ')') && !this.isAtEnd()) {
				const baseClass = this.parseIdentifier();
				if (!superClass) {
					superClass = baseClass;
				} else {
					interfaces.push(baseClass);
				}

				if (!this.match('DELIMITER', ',')) {
					break;
				}
			}

			this.match('DELIMITER', ')');
		}

		this.match('DELIMITER', ':');
		this.skipNewlines();
		this.match('INDENT');

		// Check for class docstring (string literal as first item)
		let docstring: string | undefined;
		if (this.check('STRING')) {
			const token = this.advance();
			docstring = token.value.replace(/\\n/g, '\n');
			this.skipNewlines();
		}

		const body: Array<MethodDeclarationNode | PropertyDeclarationNode> = [];

		while (!this.check('DEDENT') && !this.isAtEnd()) {
			this.skipNewlines();

			if (this.check('DEDENT') || this.isAtEnd()) {
				break;
			}

			// Decorators for methods
			const methodDecorators: DecoratorNode[] = [];
			while (this.check('DELIMITER', '@')) {
				methodDecorators.push(this.parseDecorator());
				this.skipNewlines();
			}

			if (this.check('KEYWORD', 'def') || this.check('KEYWORD', 'async')) {
				body.push(this.parseMethodDeclaration(methodDecorators));
			} else if (this.check('IDENTIFIER')) {
				body.push(this.parsePropertyDeclaration());
			} else if (this.check('KEYWORD', 'pass')) {
				this.advance();
				this.skipNewlines();
			} else {
				this.advance(); // Skip unknown
				this.skipNewlines();
			}
		}

		this.match('DEDENT');

		return {
			type: 'ClassDeclaration',
			name,
			superClass,
			interfaces: interfaces.length > 0 ? interfaces : undefined,
			body,
			isAbstract: false,
			decorators: decorators.length > 0 ? decorators : undefined,
			docstring,
		};
	}

	/**
	 * Parse method declaration
	 */
	private parseMethodDeclaration(
		decorators: DecoratorNode[],
	): MethodDeclarationNode {
		const isAsync = this.match('KEYWORD', 'async');
		this.match('KEYWORD', 'def');

		const name = this.parseIdentifier();
		const isPrivate = name.name.startsWith('_') && !name.name.startsWith('__');
		const isStatic = decorators.some(d => d.name.name === 'staticmethod');

		this.match('DELIMITER', '(');
		const parameters = this.parseParameters();
		this.match('DELIMITER', ')');

		let returnType: TypeAnnotationNode | undefined;
		if (this.match('OPERATOR', '->')) {
			returnType = this.parseTypeAnnotation();
		}

		this.match('DELIMITER', ':');
		const body = this.parseBlock();

		// Extract docstring from first statement if present
		const docstring = this.extractDocstring(body);

		return {
			type: 'MethodDeclaration',
			name,
			parameters,
			returnType,
			body,
			isAsync,
			isStatic,
			isPrivate,
			isProtected: false,
			isAbstract: false,
			decorators: decorators.length > 0 ? decorators : undefined,
			docstring,
		};
	}

	/**
	 * Parse property declaration
	 */
	private parsePropertyDeclaration(): PropertyDeclarationNode {
		const name = this.parseIdentifier();
		let typeAnnotation: TypeAnnotationNode | undefined;
		let value: ExpressionNode | undefined;

		if (this.match('DELIMITER', ':')) {
			typeAnnotation = this.parseTypeAnnotation();
		}

		if (this.match('OPERATOR', '=')) {
			value = this.parseExpression();
		}

		this.skipNewlines();

		return {
			type: 'PropertyDeclaration',
			name,
			typeAnnotation,
			value,
			isStatic: false,
			isPrivate: name.name.startsWith('_'),
			isProtected: false,
			isReadonly: false,
		};
	}

	/**
	 * Parse function declaration
	 */
	private parseFunctionDeclaration(
		decorators: DecoratorNode[],
	): FunctionDeclarationNode {
		const isAsync = this.match('KEYWORD', 'async');
		this.match('KEYWORD', 'def');

		const name = this.parseIdentifier();

		this.match('DELIMITER', '(');
		const parameters = this.parseParameters();
		this.match('DELIMITER', ')');

		let returnType: TypeAnnotationNode | undefined;
		if (this.match('OPERATOR', '->')) {
			returnType = this.parseTypeAnnotation();
		}

		this.match('DELIMITER', ':');
		const body = this.parseBlock();

		// Extract docstring from first statement if present
		const docstring = this.extractDocstring(body);

		return {
			type: 'FunctionDeclaration',
			name,
			parameters,
			returnType,
			body,
			isAsync,
			isGenerator: false,
			decorators: decorators.length > 0 ? decorators : undefined,
			docstring,
		};
	}

	/**
	 * Parse parameters
	 */
	private parseParameters(): ParameterNode[] {
		const parameters: ParameterNode[] = [];

		while (!this.check('DELIMITER', ')') && !this.isAtEnd()) {
			// Skip *args and **kwargs for now
			if (this.match('OPERATOR', '*')) {
				if (this.check('IDENTIFIER')) {
					const name = this.parseIdentifier();
					parameters.push({
						type: 'Parameter',
						name,
						isRest: true,
						isOptional: false,
					});
				}

				if (!this.match('DELIMITER', ',')) {
					break;
				}

				continue;
			}

			const name = this.parseIdentifier();
			let typeAnnotation: TypeAnnotationNode | undefined;
			let defaultValue: ExpressionNode | undefined;

			if (this.match('DELIMITER', ':')) {
				typeAnnotation = this.parseTypeAnnotation();
			}

			if (this.match('OPERATOR', '=')) {
				defaultValue = this.parseExpression();
			}

			parameters.push({
				type: 'Parameter',
				name,
				typeAnnotation,
				defaultValue,
				isRest: false,
				isOptional: defaultValue !== undefined,
			});

			if (!this.match('DELIMITER', ',')) {
				break;
			}
		}

		return parameters;
	}

	/**
	 * Parse type annotation
	 */
	private parseTypeAnnotation(): TypeAnnotationNode {
		const token = this.advance();
		let typeName = token.value;

		// Map Python types to TypeScript
		if (PYTHON_TYPE_MAP[typeName]) {
			typeName = PYTHON_TYPE_MAP[typeName]!;
		}

		let isArray = false;
		let genericParams: TypeAnnotationNode[] | undefined;

		// Handle generic types like List[int], Dict[str, int]
		if (this.match('DELIMITER', '[')) {
			if (typeName === 'Array' || typeName === 'list' || typeName === 'List') {
				isArray = true;
				typeName = this.parseTypeAnnotation().typeName;
			} else {
				genericParams = [];
				while (!this.check('DELIMITER', ']') && !this.isAtEnd()) {
					genericParams.push(this.parseTypeAnnotation());
					if (!this.match('DELIMITER', ',')) {
						break;
					}
				}
			}

			this.match('DELIMITER', ']');
		}

		return {
			type: 'TypeAnnotation',
			typeName,
			isOptional: false,
			isArray,
			genericParams,
		};
	}

	/**
	 * Parse import declaration
	 */
	private parseImportDeclaration(): ImportDeclarationNode {
		const specifiers: ImportSpecifier[] = [];
		let source = '';

		if (this.match('KEYWORD', 'from')) {
			// from module import ...
			source = this.parseModulePath();
			this.match('KEYWORD', 'import');

			if (this.match('OPERATOR', '*')) {
				specifiers.push({
					local: {type: 'Identifier', name: '*'},
					isDefault: false,
					isNamespace: true,
				});
			} else {
				while (!this.check('NEWLINE') && !this.isAtEnd()) {
					const imported = this.parseIdentifier();
					let local = imported;

					if (this.match('KEYWORD', 'as')) {
						local = this.parseIdentifier();
					}

					specifiers.push({
						local,
						imported,
						isDefault: false,
						isNamespace: false,
					});

					if (!this.match('DELIMITER', ',')) {
						break;
					}
				}
			}
		} else {
			// import module
			this.advance(); // import
			source = this.parseModulePath();

			if (this.match('KEYWORD', 'as')) {
				const alias = this.parseIdentifier();
				specifiers.push({
					local: alias,
					isDefault: true,
					isNamespace: false,
				});
			} else {
				specifiers.push({
					local: {type: 'Identifier', name: source.split('.').pop() ?? source},
					isDefault: true,
					isNamespace: false,
				});
			}
		}

		this.skipNewlines();

		return {
			type: 'ImportDeclaration',
			source,
			specifiers,
		};
	}

	/**
	 * Parse module path (handles dotted imports)
	 */
	private parseModulePath(): string {
		let path = this.advance().value;

		while (this.match('DELIMITER', '.')) {
			path += '.' + this.advance().value;
		}

		return path;
	}

	/**
	 * Parse block (indented statements)
	 */
	private parseBlock(): BlockStatementNode {
		const body: StatementNode[] = [];

		this.skipNewlines();
		this.match('INDENT');

		while (!this.check('DEDENT') && !this.isAtEnd()) {
			this.skipNewlines();

			if (this.check('DEDENT') || this.isAtEnd()) {
				break;
			}

			const statement = this.parseStatement();
			if (statement) {
				body.push(statement as StatementNode);
			}
		}

		this.match('DEDENT');

		return {
			type: 'BlockStatement',
			body,
		};
	}

	/**
	 * Parse statement
	 */
	private parseStatement(): ASTNode | null {
		this.skipNewlines();

		if (this.isAtEnd()) {
			return null;
		}

		if (this.check('KEYWORD', 'return')) {
			return this.parseReturnStatement();
		}

		if (this.check('KEYWORD', 'if')) {
			return this.parseIfStatement();
		}

		if (this.check('KEYWORD', 'for')) {
			return this.parseForStatement();
		}

		if (this.check('KEYWORD', 'while')) {
			return this.parseWhileStatement();
		}

		if (this.check('KEYWORD', 'try')) {
			return this.parseTryStatement();
		}

		if (this.check('KEYWORD', 'pass')) {
			this.advance();
			this.skipNewlines();
			return null;
		}

		// Variable assignment or expression
		return this.parseExpressionStatement();
	}

	/**
	 * Parse return statement
	 */
	private parseReturnStatement(): ReturnStatementNode {
		this.advance(); // return
		let argument: ExpressionNode | undefined;

		if (!this.check('NEWLINE') && !this.isAtEnd()) {
			argument = this.parseExpression();
		}

		this.skipNewlines();

		return {
			type: 'ReturnStatement',
			argument,
		};
	}

	/**
	 * Parse if statement
	 */
	private parseIfStatement(): IfStatementNode {
		this.advance(); // if
		const test = this.parseExpression();
		this.match('DELIMITER', ':');
		const consequent = this.parseBlock();

		let alternate: BlockStatementNode | IfStatementNode | undefined;

		this.skipNewlines();
		if (this.check('KEYWORD', 'elif')) {
			this.advance();
			const elifTest = this.parseExpression();
			this.match('DELIMITER', ':');
			const elifBlock = this.parseBlock();
			alternate = {
				type: 'IfStatement',
				test: elifTest,
				consequent: elifBlock,
			};
		} else if (this.match('KEYWORD', 'else')) {
			this.match('DELIMITER', ':');
			alternate = this.parseBlock();
		}

		return {
			type: 'IfStatement',
			test,
			consequent,
			alternate,
		};
	}

	/**
	 * Parse for statement
	 */
	private parseForStatement(): ForStatementNode {
		this.advance(); // for
		const variable = this.parseIdentifier();
		this.match('KEYWORD', 'in');
		const iterable = this.parseExpression();
		this.match('DELIMITER', ':');
		const body = this.parseBlock();

		return {
			type: 'ForStatement',
			variable,
			iterable,
			body,
			isForOf: true,
		};
	}

	/**
	 * Parse while statement
	 */
	private parseWhileStatement(): WhileStatementNode {
		this.advance(); // while
		const test = this.parseExpression();
		this.match('DELIMITER', ':');
		const body = this.parseBlock();

		return {
			type: 'WhileStatement',
			test,
			body,
		};
	}

	/**
	 * Parse try statement
	 */
	private parseTryStatement(): TryStatementNode {
		this.advance(); // try
		this.match('DELIMITER', ':');
		const block = this.parseBlock();

		let handler: {param?: IdentifierNode; body: BlockStatementNode} | undefined;
		let finalizer: BlockStatementNode | undefined;

		this.skipNewlines();
		if (this.match('KEYWORD', 'except')) {
			let param: IdentifierNode | undefined;

			if (this.check('IDENTIFIER')) {
				this.advance(); // Exception type
				if (this.match('KEYWORD', 'as')) {
					param = this.parseIdentifier();
				}
			}

			this.match('DELIMITER', ':');
			const handlerBody = this.parseBlock();
			handler = {param, body: handlerBody};
		}

		this.skipNewlines();
		if (this.match('KEYWORD', 'finally')) {
			this.match('DELIMITER', ':');
			finalizer = this.parseBlock();
		}

		return {
			type: 'TryStatement',
			block,
			handler,
			finalizer,
		};
	}

	/**
	 * Parse expression statement
	 */
	private parseExpressionStatement():
		| ExpressionStatementNode
		| VariableDeclarationNode {
		const expr = this.parseExpression();

		// Check if this is an assignment
		if (
			expr.type === 'AssignmentExpression' &&
			(expr as AssignmentExpressionNode).left.type === 'Identifier'
		) {
			const assignment = expr as AssignmentExpressionNode;
			this.skipNewlines();

			return {
				type: 'VariableDeclaration',
				name: assignment.left as IdentifierNode,
				init: assignment.right,
				kind: 'let',
			};
		}

		this.skipNewlines();

		return {
			type: 'ExpressionStatement',
			expression: expr,
		};
	}

	/**
	 * Parse expression
	 */
	private parseExpression(): ExpressionNode {
		return this.parseAssignment();
	}

	/**
	 * Parse assignment expression
	 */
	private parseAssignment(): ExpressionNode {
		const left = this.parseOr();

		if (
			this.match('OPERATOR', '=') ||
			this.match('OPERATOR', '+=') ||
			this.match('OPERATOR', '-=')
		) {
			const operator = this.tokens[this.current - 1]!.value;
			const right = this.parseAssignment();

			return {
				type: 'AssignmentExpression',
				operator,
				left,
				right,
			};
		}

		return left;
	}

	/**
	 * Parse or expression
	 */
	private parseOr(): ExpressionNode {
		let left = this.parseAnd();

		while (this.match('KEYWORD', 'or')) {
			const right = this.parseAnd();
			left = {
				type: 'BinaryExpression',
				operator: '||',
				left,
				right,
			};
		}

		return left;
	}

	/**
	 * Parse and expression
	 */
	private parseAnd(): ExpressionNode {
		let left = this.parseComparison();

		while (this.match('KEYWORD', 'and')) {
			const right = this.parseComparison();
			left = {
				type: 'BinaryExpression',
				operator: '&&',
				left,
				right,
			};
		}

		return left;
	}

	/**
	 * Parse comparison expression
	 */
	private parseComparison(): ExpressionNode {
		let left = this.parseTerm();

		while (
			this.check('OPERATOR', '==') ||
			this.check('OPERATOR', '!=') ||
			this.check('OPERATOR', '<') ||
			this.check('OPERATOR', '>') ||
			this.check('OPERATOR', '<=') ||
			this.check('OPERATOR', '>=') ||
			this.check('KEYWORD', 'in') ||
			this.check('KEYWORD', 'is')
		) {
			const operator = this.advance().value;
			const right = this.parseTerm();

			let mappedOperator = operator;
			if (operator === 'is') {
				mappedOperator = '===';
			} else if (operator === 'in') {
				// This will need special handling in the generator
				mappedOperator = 'in';
			}

			left = {
				type: 'BinaryExpression',
				operator: mappedOperator,
				left,
				right,
			};
		}

		return left;
	}

	/**
	 * Parse term (addition/subtraction)
	 */
	private parseTerm(): ExpressionNode {
		let left = this.parseFactor();

		while (this.check('OPERATOR', '+') || this.check('OPERATOR', '-')) {
			const operator = this.advance().value;
			const right = this.parseFactor();
			left = {
				type: 'BinaryExpression',
				operator,
				left,
				right,
			};
		}

		return left;
	}

	/**
	 * Parse factor (multiplication/division)
	 */
	private parseFactor(): ExpressionNode {
		let left = this.parseUnary();

		while (
			this.check('OPERATOR', '*') ||
			this.check('OPERATOR', '/') ||
			this.check('OPERATOR', '//') ||
			this.check('OPERATOR', '%')
		) {
			let operator = this.advance().value;
			// Convert floor division
			if (operator === '//') {
				operator = '/';
			}

			const right = this.parseUnary();
			left = {
				type: 'BinaryExpression',
				operator,
				left,
				right,
			};
		}

		return left;
	}

	/**
	 * Parse unary expression
	 */
	private parseUnary(): ExpressionNode {
		if (this.match('KEYWORD', 'not') || this.match('OPERATOR', '-')) {
			const operator =
				this.tokens[this.current - 1]!.value === 'not' ? '!' : '-';
			const argument = this.parseUnary();
			return {
				type: 'UnaryExpression',
				operator,
				argument,
				prefix: true,
			};
		}

		return this.parseCall();
	}

	/**
	 * Parse call expression
	 */
	private parseCall(): ExpressionNode {
		let expr = this.parsePrimary();

		while (true) {
			if (this.match('DELIMITER', '(')) {
				const args: ExpressionNode[] = [];

				while (!this.check('DELIMITER', ')') && !this.isAtEnd()) {
					args.push(this.parseExpression());
					if (!this.match('DELIMITER', ',')) {
						break;
					}
				}

				this.match('DELIMITER', ')');

				expr = {
					type: 'CallExpression',
					callee: expr,
					arguments: args,
				} as CallExpressionNode;
			} else if (this.match('DELIMITER', '.')) {
				const property = this.parseIdentifier();
				expr = {
					type: 'MemberExpression',
					object: expr,
					property,
					computed: false,
				} as MemberExpressionNode;
			} else if (this.match('DELIMITER', '[')) {
				const property = this.parseExpression();
				this.match('DELIMITER', ']');
				expr = {
					type: 'MemberExpression',
					object: expr,
					property,
					computed: true,
				} as MemberExpressionNode;
			} else {
				break;
			}
		}

		return expr;
	}

	/**
	 * Parse primary expression
	 */
	private parsePrimary(): ExpressionNode {
		// Literals
		if (this.check('NUMBER')) {
			const token = this.advance();
			return {
				type: 'Literal',
				value: Number.parseFloat(token.value),
				raw: token.value,
			} as LiteralNode;
		}

		if (this.check('STRING')) {
			const token = this.advance();
			return {
				type: 'Literal',
				value: token.value,
				raw: `"${token.value}"`,
			} as LiteralNode;
		}

		// F-strings -> Template literals
		if (this.check('FSTRING')) {
			const token = this.advance();
			return this.parseFStringValue(token.value);
		}

		if (this.check('KEYWORD', 'True')) {
			this.advance();
			return {type: 'Literal', value: true, raw: 'true'} as LiteralNode;
		}

		if (this.check('KEYWORD', 'False')) {
			this.advance();
			return {type: 'Literal', value: false, raw: 'false'} as LiteralNode;
		}

		if (this.check('KEYWORD', 'None')) {
			this.advance();
			return {type: 'Literal', value: null, raw: 'null'} as LiteralNode;
		}

		// Parenthesized expression
		if (this.match('DELIMITER', '(')) {
			const expr = this.parseExpression();
			this.match('DELIMITER', ')');
			return expr;
		}

		// List literal or list comprehension
		if (this.match('DELIMITER', '[')) {
			// Check if this is a list comprehension
			// We need to peek ahead to see if there's a 'for' keyword
			if (!this.check('DELIMITER', ']') && !this.isAtEnd()) {
				const firstExpr = this.parseExpression();

				// Check for 'for' keyword - indicates list comprehension
				if (this.check('KEYWORD', 'for')) {
					return this.parseListComprehension(firstExpr);
				}

				// Regular list literal
				const elements: ExpressionNode[] = [firstExpr];
				while (this.match('DELIMITER', ',')) {
					if (this.check('DELIMITER', ']')) break;
					elements.push(this.parseExpression());
				}

				this.match('DELIMITER', ']');
				return {
					type: 'ArrayExpression',
					elements,
				};
			}

			// Empty list
			this.match('DELIMITER', ']');
			return {
				type: 'ArrayExpression',
				elements: [],
			};
		}

		// Dict literal or dict comprehension
		if (this.match('DELIMITER', '{')) {
			// Check for empty dict
			if (this.check('DELIMITER', '}')) {
				this.advance();
				return {
					type: 'ObjectExpression',
					properties: [],
				};
			}

			const key = this.parseExpression();
			this.match('DELIMITER', ':');
			const value = this.parseExpression();

			// Check for 'for' keyword - indicates dict comprehension
			if (this.check('KEYWORD', 'for')) {
				return this.parseDictComprehension(key, value);
			}

			// Regular dict literal
			const properties: Array<{
				key: IdentifierNode | LiteralNode;
				value: ExpressionNode;
				computed: boolean;
				shorthand: boolean;
			}> = [
				{
					key: key as IdentifierNode | LiteralNode,
					value,
					computed: false,
					shorthand: false,
				},
			];

			while (this.match('DELIMITER', ',')) {
				if (this.check('DELIMITER', '}')) break;
				const nextKey = this.parseExpression();
				this.match('DELIMITER', ':');
				const nextValue = this.parseExpression();
				properties.push({
					key: nextKey as IdentifierNode | LiteralNode,
					value: nextValue,
					computed: false,
					shorthand: false,
				});
			}

			this.match('DELIMITER', '}');

			return {
				type: 'ObjectExpression',
				properties,
			};
		}

		// Identifier
		return this.parseIdentifier();
	}

	/**
	 * Parse identifier
	 */
	private parseIdentifier(): IdentifierNode {
		const token = this.advance();
		return {
			type: 'Identifier',
			name: token.value,
			originalName: token.value,
		};
	}

	/**
	 * Parse f-string value into a TemplateLiteralNode
	 * F-string: f"Hello {name}, you are {age} years old"
	 * Template:  `Hello ${name}, you are ${age} years old`
	 */
	private parseFStringValue(value: string): TemplateLiteralNode {
		const quasis: string[] = [];
		const expressions: ExpressionNode[] = [];

		let currentQuasi = '';
		let i = 0;

		while (i < value.length) {
			const char = value[i]!;

			// Handle escaped braces
			if (char === '{' && i + 1 < value.length && value[i + 1] === '{') {
				currentQuasi += '{';
				i += 2;
				continue;
			}

			if (char === '}' && i + 1 < value.length && value[i + 1] === '}') {
				currentQuasi += '}';
				i += 2;
				continue;
			}

			// Expression start
			if (char === '{') {
				quasis.push(currentQuasi);
				currentQuasi = '';

				// Find the matching closing brace
				let braceDepth = 1;
				let exprStart = i + 1;
				let exprEnd = exprStart;

				while (exprEnd < value.length && braceDepth > 0) {
					if (value[exprEnd] === '{') {
						braceDepth++;
					} else if (value[exprEnd] === '}') {
						braceDepth--;
					}

					if (braceDepth > 0) {
						exprEnd++;
					}
				}

				// Extract and parse the expression
				const exprStr = value.slice(exprStart, exprEnd);

				// Handle format specifiers (e.g., {value:.2f} -> just use value)
				const colonIdx = exprStr.indexOf(':');
				const cleanExpr =
					colonIdx !== -1 ? exprStr.slice(0, colonIdx) : exprStr;

				// Create an identifier or parse as expression
				const trimmedExpr = cleanExpr.trim();
				if (/^[a-zA-Z_][a-zA-Z0-9_]*$/.test(trimmedExpr)) {
					// Simple identifier
					expressions.push({
						type: 'Identifier',
						name: trimmedExpr,
						originalName: trimmedExpr,
					} as IdentifierNode);
				} else {
					// More complex expression - parse it
					const exprParser = new PythonParser();
					try {
						const ast = exprParser.parse(`x = ${trimmedExpr}`);
						if (
							ast.body.length > 0 &&
							ast.body[0]?.type === 'VariableDeclaration'
						) {
							const varDecl = ast.body[0] as VariableDeclarationNode;
							if (varDecl.init) {
								expressions.push(varDecl.init);
							} else {
								expressions.push({
									type: 'Identifier',
									name: trimmedExpr,
								} as IdentifierNode);
							}
						} else {
							expressions.push({
								type: 'Identifier',
								name: trimmedExpr,
							} as IdentifierNode);
						}
					} catch {
						// Fallback to identifier
						expressions.push({
							type: 'Identifier',
							name: trimmedExpr,
						} as IdentifierNode);
					}
				}

				i = exprEnd + 1;
				continue;
			}

			currentQuasi += char;
			i++;
		}

		// Add the final quasi
		quasis.push(currentQuasi);

		return {
			type: 'TemplateLiteral',
			quasis,
			expressions,
		};
	}

	/**
	 * Parse list comprehension: [expr for var in iterable if condition]
	 */
	private parseListComprehension(
		expression: ExpressionNode,
	): ListComprehensionNode {
		const clauses = this.parseComprehensionClauses();
		this.match('DELIMITER', ']');

		return {
			type: 'ListComprehension',
			expression,
			clauses,
		};
	}

	/**
	 * Parse dict comprehension: {key: value for var in iterable if condition}
	 */
	private parseDictComprehension(
		keyExpression: ExpressionNode,
		valueExpression: ExpressionNode,
	): DictComprehensionNode {
		const clauses = this.parseComprehensionClauses();
		this.match('DELIMITER', '}');

		return {
			type: 'DictComprehension',
			keyExpression,
			valueExpression,
			clauses,
		};
	}

	/**
	 * Parse comprehension clauses (for...in with optional if)
	 */
	private parseComprehensionClauses(): ComprehensionClause[] {
		const clauses: ComprehensionClause[] = [];

		while (this.check('KEYWORD', 'for')) {
			this.advance(); // consume 'for'

			const variable = this.parseIdentifier();
			this.match('KEYWORD', 'in');
			const iterable = this.parseOr(); // Use parseOr to avoid consuming 'if'

			let condition: ExpressionNode | undefined;
			if (this.check('KEYWORD', 'if')) {
				this.advance(); // consume 'if'
				condition = this.parseOr(); // Use parseOr to avoid consuming 'for'
			}

			clauses.push({
				variable,
				iterable,
				condition,
			});
		}

		return clauses;
	}

	/**
	 * Extract docstring from function/method body
	 * Returns the docstring text if the first statement is a string literal
	 */
	private extractDocstring(body: BlockStatementNode): string | undefined {
		if (body.body.length === 0) {
			return undefined;
		}

		const firstStmt = body.body[0];
		if (
			firstStmt?.type === 'ExpressionStatement' &&
			firstStmt.expression.type === 'Literal' &&
			typeof firstStmt.expression.value === 'string'
		) {
			// This is a docstring - remove it from the body
			const docstring = firstStmt.expression.value;
			body.body.shift(); // Remove the docstring from the body
			// Restore newlines that were escaped during preprocessing
			return docstring.replace(/\\n/g, '\n');
		}

		return undefined;
	}
}
