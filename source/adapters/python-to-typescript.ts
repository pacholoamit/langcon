/**
 * Python to TypeScript adapter
 * Implements the full conversion pipeline from Python to TypeScript
 */

import type {
	IParser,
	IGenerator,
	SupportedLanguage,
} from '../core/interfaces/adapter.js';
import type {IConversionRule} from '../core/interfaces/rules.js';
import {BaseAdapter} from './base/adapter.js';
import {PythonParser} from './python/parser.js';
import {TypeScriptGenerator} from './typescript/generator.js';
import {PythonToTypeScriptRuleSet} from '../rules/python-to-ts.js';

/**
 * Python to TypeScript language adapter
 */
export class PythonToTypeScriptAdapter extends BaseAdapter {
	readonly sourceLanguage: SupportedLanguage = 'python';
	readonly targetLanguage: SupportedLanguage = 'typescript';

	readonly parser: IParser;
	readonly generator: IGenerator;
	readonly rules: IConversionRule[];

	private readonly ruleSet: PythonToTypeScriptRuleSet;

	constructor() {
		super();
		this.parser = new PythonParser();
		this.generator = new TypeScriptGenerator();
		this.ruleSet = new PythonToTypeScriptRuleSet();
		this.rules = this.ruleSet.rules;
	}
}
