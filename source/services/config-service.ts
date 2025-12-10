/**
 * Configuration service for loading and managing project settings
 */

import * as fs from 'node:fs';
import * as path from 'node:path';

/**
 * Supported language identifiers
 */
export type SupportedLanguage = 'python' | 'typescript' | 'javascript';

/**
 * Configuration options for langcon
 */
export interface LangconConfig {
	/** Source language for conversion */
	sourceLanguage?: SupportedLanguage;
	/** Target language for conversion */
	targetLanguage?: SupportedLanguage;
	/** Input file or directory path */
	input?: string;
	/** Output directory path */
	output?: string;
	/** Whether to process directories recursively */
	recursive?: boolean;
	/** Whether to perform a dry run (no file writes) */
	dryRun?: boolean;
	/** File patterns to include (glob patterns) */
	include?: string[];
	/** File patterns to exclude (glob patterns) */
	exclude?: string[];
	/** Whether to preserve directory structure in output */
	preserveStructure?: boolean;
	/** Whether to overwrite existing files */
	overwrite?: boolean;
	/** Indentation style */
	indentation?: 'tabs' | 'spaces';
	/** Number of spaces for indentation (if using spaces) */
	indentSize?: number;
	/** Quote style for strings */
	quoteStyle?: 'single' | 'double';
	/** Whether to generate JSDoc comments from docstrings */
	generateJsdoc?: boolean;
}

/**
 * Default configuration values
 */
const DEFAULT_CONFIG: LangconConfig = {
	recursive: false,
	dryRun: false,
	include: ['**/*.py'],
	exclude: ['**/node_modules/**', '**/__pycache__/**', '**/venv/**'],
	preserveStructure: true,
	overwrite: false,
	indentation: 'tabs',
	indentSize: 4,
	quoteStyle: 'single',
	generateJsdoc: true,
};

/**
 * Config file names to search for (in order of priority)
 */
const CONFIG_FILE_NAMES = [
	'.langconrc',
	'.langconrc.json',
	'langcon.config.js',
	'langcon.config.json',
];

/**
 * Configuration service for loading project settings
 */
export class ConfigService {
	#config: LangconConfig = {...DEFAULT_CONFIG};
	#configPath: string | null = null;
	#basePath: string;

	constructor(basePath: string = process.cwd()) {
		this.#basePath = basePath;
	}

	/**
	 * Load configuration from file
	 * Searches for config files in the base path and parent directories
	 */
	load(): LangconConfig {
		const configFile = this.#findConfigFile();

		if (configFile) {
			try {
				const loadedConfig = this.#loadConfigFile(configFile);
				this.#config = {...DEFAULT_CONFIG, ...loadedConfig};
				this.#configPath = configFile;
			} catch (error) {
				console.error(
					`Error loading config from ${configFile}:`,
					error instanceof Error ? error.message : error,
				);
			}
		}

		return this.#config;
	}

	/**
	 * Get the current configuration
	 */
	getConfig(): LangconConfig {
		return {...this.#config};
	}

	/**
	 * Get the path to the loaded config file
	 */
	getConfigPath(): string | null {
		return this.#configPath;
	}

	/**
	 * Merge provided options with loaded configuration
	 * CLI options take precedence over config file
	 */
	merge(options: Partial<LangconConfig>): LangconConfig {
		// Filter out undefined values from options
		const filteredOptions = Object.fromEntries(
			Object.entries(options).filter(([, v]) => v !== undefined),
		);
		this.#config = {...this.#config, ...filteredOptions};
		return this.#config;
	}

	/**
	 * Find a config file by searching up the directory tree
	 */
	#findConfigFile(): string | null {
		let currentDir = this.#basePath;

		// Prevent infinite loops
		let maxDepth = 10;

		while (maxDepth > 0) {
			for (const fileName of CONFIG_FILE_NAMES) {
				const filePath = path.join(currentDir, fileName);
				if (fs.existsSync(filePath)) {
					return filePath;
				}
			}

			const parentDir = path.dirname(currentDir);
			if (parentDir === currentDir) {
				break; // Reached root
			}

			currentDir = parentDir;
			maxDepth--;
		}

		return null;
	}

	/**
	 * Load and parse a config file
	 */
	#loadConfigFile(filePath: string): LangconConfig {
		const ext = path.extname(filePath);
		const content = fs.readFileSync(filePath, 'utf8');

		if (ext === '.js') {
			// For JS config files, we need to evaluate them
			// Note: This is simplified - in production you'd use require() or import()
			throw new Error('JavaScript config files are not yet supported');
		}

		// JSON or RC file (assumed to be JSON)
		const parsed = JSON.parse(content) as LangconConfig;
		return this.#validateConfig(parsed);
	}

	/**
	 * Validate configuration values
	 */
	#validateConfig(config: LangconConfig): LangconConfig {
		const validLanguages = ['python', 'typescript', 'javascript'];

		if (
			config.sourceLanguage &&
			!validLanguages.includes(config.sourceLanguage)
		) {
			throw new Error(
				`Invalid source language: ${config.sourceLanguage}. ` +
					`Valid options: ${validLanguages.join(', ')}`,
			);
		}

		if (
			config.targetLanguage &&
			!validLanguages.includes(config.targetLanguage)
		) {
			throw new Error(
				`Invalid target language: ${config.targetLanguage}. ` +
					`Valid options: ${validLanguages.join(', ')}`,
			);
		}

		if (
			config.indentation &&
			!['tabs', 'spaces'].includes(config.indentation)
		) {
			throw new Error(
				`Invalid indentation: ${config.indentation}. Valid options: tabs, spaces`,
			);
		}

		if (
			config.quoteStyle &&
			!['single', 'double'].includes(config.quoteStyle)
		) {
			throw new Error(
				`Invalid quote style: ${config.quoteStyle}. Valid options: single, double`,
			);
		}

		if (
			config.indentSize !== undefined &&
			(typeof config.indentSize !== 'number' || config.indentSize < 1)
		) {
			throw new Error('Indent size must be a positive number');
		}

		return config;
	}

	/**
	 * Create a default config file in the specified directory
	 */
	static createDefaultConfig(directory: string): string {
		const configPath = path.join(directory, '.langconrc');
		const defaultConfig = {
			sourceLanguage: 'python',
			targetLanguage: 'typescript',
			recursive: true,
			dryRun: false,
			include: ['**/*.py'],
			exclude: ['**/node_modules/**', '**/__pycache__/**', '**/venv/**'],
			preserveStructure: true,
			overwrite: false,
			indentation: 'tabs',
			quoteStyle: 'single',
			generateJsdoc: true,
		};

		fs.writeFileSync(configPath, JSON.stringify(defaultConfig, null, 2));
		return configPath;
	}
}
