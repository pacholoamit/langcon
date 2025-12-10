import test from 'ava';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {PythonParser} from '../dist/adapters/python/parser.js';
import {TypeScriptGenerator} from '../dist/adapters/typescript/generator.js';
import {PythonToTypeScriptAdapter} from '../dist/adapters/python-to-typescript.js';
import {FileService} from '../dist/services/file-service.js';
import {PathResolver} from '../dist/services/path-resolver.js';
import {ConfigService} from '../dist/services/config-service.js';
import {createConversionContext} from '../dist/core/interfaces/rules.js';

// Parser Tests
test('PythonParser - parses simple function', t => {
	const parser = new PythonParser();
	const code = `def greet(name: str) -> str:
    return "Hello, " + name`;

	const ast = parser.parse(code);
	t.is(ast.type, 'Program');
	t.is(ast.body.length, 1);
	t.is(ast.body[0]?.type, 'FunctionDeclaration');
});

test('PythonParser - parses class with methods', t => {
	const parser = new PythonParser();
	const code = `class Calculator:
    def __init__(self, value: int):
        self.value = value

    def add(self, x: int) -> int:
        return self.value + x`;

	const ast = parser.parse(code);
	t.is(ast.type, 'Program');
	t.is(ast.body.length, 1);
	t.is(ast.body[0]?.type, 'ClassDeclaration');
});

test('PythonParser - parses variable assignments', t => {
	const parser = new PythonParser();
	const code = `x = 10
y: int = 20
name: str = "test"`;

	const ast = parser.parse(code);
	t.is(ast.type, 'Program');
	// Multiple statements may be parsed as multiple nodes
	t.true(ast.body.length >= 3);
});

test('PythonParser - validates syntax', t => {
	const parser = new PythonParser();
	const validCode = `def hello():
    pass`;

	const result = parser.validate(validCode);
	t.true(result.isValid);
	t.is(result.errors.length, 0);
});

// Generator Tests
test('TypeScriptGenerator - generates function', t => {
	const generator = new TypeScriptGenerator();
	const ast = {
		type: 'Program',
		body: [
			{
				type: 'FunctionDeclaration',
				name: {type: 'Identifier', name: 'greet'},
				parameters: [
					{
						type: 'Parameter',
						name: {type: 'Identifier', name: 'name'},
						typeAnnotation: {
							type: 'TypeAnnotation',
							typeName: 'string',
							isOptional: false,
							isArray: false,
						},
						isRest: false,
						isOptional: false,
					},
				],
				returnType: {
					type: 'TypeAnnotation',
					typeName: 'string',
					isOptional: false,
					isArray: false,
				},
				body: {
					type: 'BlockStatement',
					body: [
						{
							type: 'ReturnStatement',
							argument: {
								type: 'BinaryExpression',
								operator: '+',
								left: {type: 'Literal', value: 'Hello, ', raw: '"Hello, "'},
								right: {type: 'Identifier', name: 'name'},
							},
						},
					],
				},
				isAsync: false,
				isGenerator: false,
			},
		],
		sourceType: 'module',
	};

	const context = createConversionContext('python', 'typescript');
	const code = generator.generate(ast, context);
	t.true(code.includes('function greet'));
	t.true(code.includes('name: string'));
	t.true(code.includes(': string'));
});

test('TypeScriptGenerator - generates class', t => {
	const generator = new TypeScriptGenerator();
	const ast = {
		type: 'Program',
		body: [
			{
				type: 'ClassDeclaration',
				name: {type: 'Identifier', name: 'Calculator'},
				body: [
					{
						type: 'MethodDeclaration',
						name: {type: 'Identifier', name: 'add'},
						parameters: [
							{
								type: 'Parameter',
								name: {type: 'Identifier', name: 'x'},
								typeAnnotation: {
									type: 'TypeAnnotation',
									typeName: 'number',
									isOptional: false,
									isArray: false,
								},
								isRest: false,
								isOptional: false,
							},
						],
						returnType: {
							type: 'TypeAnnotation',
							typeName: 'number',
							isOptional: false,
							isArray: false,
						},
						body: {type: 'BlockStatement', body: []},
						isStatic: false,
						isPrivate: false,
						isProtected: false,
						isAsync: false,
						isAbstract: false,
					},
				],
				isAbstract: false,
			},
		],
		sourceType: 'module',
	};

	const context = createConversionContext('python', 'typescript');
	const code = generator.generate(ast, context);
	t.true(code.includes('class Calculator'));
	t.true(code.includes('add(x: number): number'));
});

// Adapter Tests
test('PythonToTypeScriptAdapter - converts simple function', t => {
	const adapter = new PythonToTypeScriptAdapter();
	const python = `def add(a: int, b: int) -> int:
    return a + b`;

	const result = adapter.convert(python);
	t.true(result.success);
	t.true(result.targetCode.includes('function add'));
	t.true(result.targetCode.includes('number'));
});

test('PythonToTypeScriptAdapter - converts class', t => {
	const adapter = new PythonToTypeScriptAdapter();
	const python = `class Point:
    def __init__(self, x: int, y: int):
        self.x = x
        self.y = y`;

	const result = adapter.convert(python);
	t.true(result.success);
	t.true(result.targetCode.includes('class Point'));
	t.true(result.targetCode.includes('constructor'));
});

test('PythonToTypeScriptAdapter - handles empty input', t => {
	const adapter = new PythonToTypeScriptAdapter();
	const result = adapter.convert('');
	t.true(result.success);
});

// FileService Tests
test('FileService - checks file existence', t => {
	const fileService = new FileService();
	t.true(fileService.exists('./package.json'));
	t.false(fileService.exists('./nonexistent-file-xyz.txt'));
});

test('FileService - identifies directories', t => {
	const fileService = new FileService();
	t.true(fileService.isDirectory('./source'));
	t.false(fileService.isDirectory('./package.json'));
});

test('FileService - gets file extension', t => {
	const fileService = new FileService();
	t.is(fileService.getExtension('test.py'), 'py');
	t.is(fileService.getExtension('app.tsx'), 'tsx');
	t.is(fileService.getExtension('file.test.ts'), 'ts');
});

// PathResolver Tests
test('PathResolver - resolves relative paths', t => {
	const resolver = new PathResolver('/home/user/project');
	const resolved = resolver.resolve('./src/app.ts');
	t.true(resolved.includes('src'));
	t.true(resolved.includes('app.ts'));
});

test('PathResolver - maps extensions correctly', t => {
	const resolver = new PathResolver();
	t.is(resolver.mapExtension('py', 'typescript'), 'ts');
	t.is(resolver.mapExtension('py', 'ts'), 'ts');
	t.is(resolver.mapExtension('ts', 'python'), 'py');
});

test('PathResolver - normalizes language names', t => {
	const resolver = new PathResolver();
	t.is(resolver.languageToExtension('python'), 'py');
	t.is(resolver.languageToExtension('typescript'), 'ts');
	t.is(resolver.languageToExtension('javascript'), 'js');
	t.is(resolver.languageToExtension('py'), 'py');
	t.is(resolver.languageToExtension('ts'), 'ts');
});

test('PathResolver - checks supported extensions', t => {
	const resolver = new PathResolver();
	t.true(resolver.isExtensionSupported('py'));
	t.true(resolver.isExtensionSupported('ts'));
	t.true(resolver.isExtensionSupported('js'));
	t.false(resolver.isExtensionSupported('xyz'));
});

// F-string Tests
test('PythonParser - parses f-strings', t => {
	const parser = new PythonParser();
	const code = `message = f"Hello, {name}"`;

	const ast = parser.parse(code);
	t.is(ast.type, 'Program');
	t.is(ast.body.length, 1);
	t.is(ast.body[0]?.type, 'VariableDeclaration');
	t.is(ast.body[0]?.init?.type, 'TemplateLiteral');
});

test('PythonParser - parses f-strings with multiple expressions', t => {
	const parser = new PythonParser();
	const code = `greeting = f"{name} is {age} years old"`;

	const ast = parser.parse(code);
	t.is(ast.body[0]?.init?.type, 'TemplateLiteral');
	t.is(ast.body[0]?.init?.quasis?.length, 3);
	t.is(ast.body[0]?.init?.expressions?.length, 2);
});

test('PythonToTypeScriptAdapter - converts f-strings to template literals', t => {
	const adapter = new PythonToTypeScriptAdapter();
	const python = `def greet(name: str) -> str:
    return f"Hello, {name}!"`;

	const result = adapter.convert(python);
	t.true(result.success);
	// eslint-disable-next-line no-template-curly-in-string
	t.true(result.targetCode.includes('`Hello, ${name}!`'));
});

test('PythonToTypeScriptAdapter - converts complex f-strings', t => {
	const adapter = new PythonToTypeScriptAdapter();
	const python = `message = f"{user.name} has {count} items"`;

	const result = adapter.convert(python);
	t.true(result.success);
	t.true(result.targetCode.includes('`${'));
	t.true(result.targetCode.includes('} has ${'));
	t.true(result.targetCode.includes('} items`'));
});

// Integration Tests
test('Integration - full conversion pipeline', t => {
	const adapter = new PythonToTypeScriptAdapter();
	const fileService = new FileService();

	const pythonCode = fileService.readFile('./tests/fixtures/simple.py');
	const result = adapter.convert(pythonCode);

	t.true(result.success);
	t.true(result.targetCode.includes('class Calculator'));
	t.true(result.targetCode.includes('constructor'));
	t.true(result.targetCode.includes('function greet'));
	t.true(result.targetCode.includes('function is_even'));
});

test('Integration - type conversion', t => {
	const adapter = new PythonToTypeScriptAdapter();
	const fileService = new FileService();

	const pythonCode = fileService.readFile('./tests/fixtures/types.py');
	const result = adapter.convert(pythonCode);

	t.true(result.success);
	t.true(result.targetCode.includes('class Person'));
	t.true(result.targetCode.includes('string'));
	t.true(result.targetCode.includes('number'));
});

// List Comprehension Tests
test('PythonParser - parses list comprehension', t => {
	const parser = new PythonParser();
	const code = `result = [x * 2 for x in items]`;

	const ast = parser.parse(code);
	t.is(ast.type, 'Program');
	t.is(ast.body.length, 1);
	t.is(ast.body[0]?.type, 'VariableDeclaration');
	t.is(ast.body[0]?.init?.type, 'ListComprehension');
});

test('PythonParser - parses list comprehension with condition', t => {
	const parser = new PythonParser();
	const code = `evens = [x for x in numbers if x % 2 == 0]`;

	const ast = parser.parse(code);
	t.is(ast.body[0]?.init?.type, 'ListComprehension');
	t.truthy(ast.body[0]?.init?.clauses?.[0]?.condition);
});

test('PythonToTypeScriptAdapter - converts list comprehension to map', t => {
	const adapter = new PythonToTypeScriptAdapter();
	const python = `result = [x * 2 for x in items]`;

	const result = adapter.convert(python);
	t.true(result.success);
	t.true(result.targetCode.includes('items.map(x => x * 2)'));
});

test('PythonToTypeScriptAdapter - converts list comprehension with filter', t => {
	const adapter = new PythonToTypeScriptAdapter();
	const python = `evens = [x for x in numbers if x % 2 == 0]`;

	const result = adapter.convert(python);
	t.true(result.success);
	t.true(result.targetCode.includes('.filter(x => x % 2 === 0)'));
});

test('PythonToTypeScriptAdapter - converts list comprehension with filter and map', t => {
	const adapter = new PythonToTypeScriptAdapter();
	const python = `doubled_evens = [x * 2 for x in numbers if x > 0]`;

	const result = adapter.convert(python);
	t.true(result.success);
	t.true(result.targetCode.includes('.filter(x => x > 0)'));
	t.true(result.targetCode.includes('.map(x => x * 2)'));
});

// JSDoc Generation Tests
test('PythonToTypeScriptAdapter - converts docstring to JSDoc', t => {
	const adapter = new PythonToTypeScriptAdapter();
	const python = `def greet(name: str) -> str:
    """Greet a person by name.

    Args:
        name: The name of the person to greet

    Returns:
        A greeting message
    """
    return f"Hello, {name}!"`;

	const result = adapter.convert(python);
	t.true(result.success);
	t.true(result.targetCode.includes('/**'));
	t.true(result.targetCode.includes('* Greet a person by name.'));
	t.true(result.targetCode.includes('@param {string} name'));
	t.true(result.targetCode.includes('@returns'));
	t.true(result.targetCode.includes('*/'));
});

test('PythonToTypeScriptAdapter - converts simple docstring without sections', t => {
	const adapter = new PythonToTypeScriptAdapter();
	const python = `def hello():
    """Say hello to the world."""
    print("Hello!")`;

	const result = adapter.convert(python);
	t.true(result.success);
	t.true(result.targetCode.includes('/**'));
	t.true(result.targetCode.includes('* Say hello to the world.'));
	t.true(result.targetCode.includes('*/'));
});

// ConfigService Tests
test('ConfigService - returns default config when no file exists', t => {
	const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'langcon-test-'));
	const configService = new ConfigService(tempDir);
	const config = configService.load();

	t.is(config.recursive, false);
	t.is(config.dryRun, false);
	t.is(config.indentation, 'tabs');
	t.is(config.generateJsdoc, true);

	fs.rmSync(tempDir, {recursive: true});
});

test('ConfigService - loads config from .langconrc file', t => {
	const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'langcon-test-'));
	const configPath = path.join(tempDir, '.langconrc');

	fs.writeFileSync(
		configPath,
		JSON.stringify({
			sourceLanguage: 'python',
			targetLanguage: 'typescript',
			recursive: true,
			indentation: 'spaces',
			indentSize: 2,
		}),
	);

	const configService = new ConfigService(tempDir);
	const config = configService.load();

	t.is(config.sourceLanguage, 'python');
	t.is(config.targetLanguage, 'typescript');
	t.is(config.recursive, true);
	t.is(config.indentation, 'spaces');
	t.is(config.indentSize, 2);
	t.is(configService.getConfigPath(), configPath);

	fs.rmSync(tempDir, {recursive: true});
});

test('ConfigService - merges options with loaded config', t => {
	const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'langcon-test-'));
	const configPath = path.join(tempDir, '.langconrc');

	fs.writeFileSync(
		configPath,
		JSON.stringify({
			sourceLanguage: 'python',
			recursive: true,
		}),
	);

	const configService = new ConfigService(tempDir);
	configService.load();
	const merged = configService.merge({dryRun: true});

	t.is(merged.sourceLanguage, 'python');
	t.is(merged.recursive, true);
	t.is(merged.dryRun, true);

	fs.rmSync(tempDir, {recursive: true});
});

test('ConfigService - creates default config file', t => {
	const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'langcon-test-'));
	const configPath = ConfigService.createDefaultConfig(tempDir);

	t.true(fs.existsSync(configPath));
	const content = JSON.parse(fs.readFileSync(configPath, 'utf8'));
	t.is(content.sourceLanguage, 'python');
	t.is(content.targetLanguage, 'typescript');

	fs.rmSync(tempDir, {recursive: true});
});
