/**
 * PathResolver - Path handling utilities for Langcon
 */

import * as path from 'node:path';

export type SupportedExtension = 'py' | 'ts' | 'js' | 'go' | 'rs' | 'java';

/**
 * Maps source language extensions to target language extensions
 */
const EXTENSION_MAP: Record<string, Record<string, string>> = {
	py: {
		ts: 'ts',
		typescript: 'ts',
		js: 'js',
		javascript: 'js',
		go: 'go',
		rust: 'rs',
		java: 'java',
	},
	ts: {
		py: 'py',
		python: 'py',
		js: 'js',
		javascript: 'js',
		go: 'go',
		rust: 'rs',
		java: 'java',
	},
	js: {
		py: 'py',
		python: 'py',
		ts: 'ts',
		typescript: 'ts',
		go: 'go',
		rust: 'rs',
		java: 'java',
	},
};

/**
 * Language name aliases to extension
 */
const LANGUAGE_TO_EXTENSION: Record<string, string> = {
	python: 'py',
	py: 'py',
	typescript: 'ts',
	ts: 'ts',
	javascript: 'js',
	js: 'js',
	go: 'go',
	golang: 'go',
	rust: 'rs',
	rs: 'rs',
	java: 'java',
};

export class PathResolver {
	private readonly basePath: string;

	constructor(basePath: string = process.cwd()) {
		this.basePath = basePath;
	}

	/**
	 * Resolve a path to absolute
	 */
	resolve(inputPath: string): string {
		if (path.isAbsolute(inputPath)) {
			return inputPath;
		}

		return path.resolve(this.basePath, inputPath);
	}

	/**
	 * Get relative path from base
	 */
	relative(absolutePath: string): string {
		return path.relative(this.basePath, absolutePath);
	}

	/**
	 * Get relative path between two paths
	 */
	relativeTo(from: string, to: string): string {
		return path.relative(from, to);
	}

	/**
	 * Join path segments
	 */
	join(...segments: string[]): string {
		return path.join(...segments);
	}

	/**
	 * Get directory name from path
	 */
	dirname(filePath: string): string {
		return path.dirname(filePath);
	}

	/**
	 * Get base name from path
	 */
	basename(filePath: string, ext?: string): string {
		return path.basename(filePath, ext);
	}

	/**
	 * Get extension from path (without dot)
	 */
	extname(filePath: string): string {
		const ext = path.extname(filePath);
		return ext.startsWith('.') ? ext.slice(1) : ext;
	}

	/**
	 * Map source extension to target extension
	 */
	mapExtension(sourceExt: string, targetLanguage: string): string | undefined {
		const normalizedSourceExt = sourceExt.toLowerCase().replace('.', '');
		const map = EXTENSION_MAP[normalizedSourceExt];

		if (!map) {
			return undefined;
		}

		return map[targetLanguage.toLowerCase()];
	}

	/**
	 * Transform a source file path to target file path
	 * Preserves directory structure
	 */
	transformPath(
		sourcePath: string,
		sourceDir: string,
		targetDir: string,
		targetLanguage: string,
	): string {
		// Get relative path from source directory
		const relativePath = path.relative(sourceDir, sourcePath);

		// Get source extension
		const sourceExt = this.extname(sourcePath);

		// Map to target extension
		const targetExt = this.mapExtension(sourceExt, targetLanguage);

		if (!targetExt) {
			throw new Error(
				`Cannot map extension .${sourceExt} to language ${targetLanguage}`,
			);
		}

		// Replace extension
		const relativeDir = path.dirname(relativePath);
		const baseName = path.basename(relativePath, `.${sourceExt}`);
		const targetFileName = `${baseName}.${targetExt}`;

		// Build target path
		return path.join(targetDir, relativeDir, targetFileName);
	}

	/**
	 * Normalize language name to extension
	 */
	languageToExtension(language: string): string | undefined {
		return LANGUAGE_TO_EXTENSION[language.toLowerCase()];
	}

	/**
	 * Get language name from extension
	 */
	extensionToLanguage(ext: string): string | undefined {
		const normalizedExt = ext.toLowerCase().replace('.', '');
		const entry = Object.entries(LANGUAGE_TO_EXTENSION).find(
			([, v]) => v === normalizedExt,
		);
		return entry ? entry[0] : undefined;
	}

	/**
	 * Check if extension is supported
	 */
	isExtensionSupported(ext: string): boolean {
		const normalizedExt = ext.toLowerCase().replace('.', '');
		return Object.values(LANGUAGE_TO_EXTENSION).includes(normalizedExt);
	}

	/**
	 * Get all files matching extension in output structure
	 */
	getOutputPath(
		inputPath: string,
		inputDir: string,
		outputDir: string,
		targetExt: string,
	): string {
		const relativePath = path.relative(inputDir, inputPath);
		const relativeDir = path.dirname(relativePath);
		const sourceExt = this.extname(inputPath);
		const baseName = path.basename(inputPath, `.${sourceExt}`);

		return path.join(outputDir, relativeDir, `${baseName}.${targetExt}`);
	}

	/**
	 * Ensure path ends with separator (for directories)
	 */
	ensureTrailingSeparator(dirPath: string): string {
		if (dirPath.endsWith(path.sep)) {
			return dirPath;
		}

		return dirPath + path.sep;
	}

	/**
	 * Remove trailing separator from path
	 */
	removeTrailingSeparator(dirPath: string): string {
		if (dirPath.endsWith(path.sep) && dirPath.length > 1) {
			return dirPath.slice(0, -1);
		}

		return dirPath;
	}

	/**
	 * Normalize path (resolve . and ..)
	 */
	normalize(inputPath: string): string {
		return path.normalize(inputPath);
	}
}
