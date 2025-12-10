/**
 * FileService - File system operations for Langcon
 */

import * as fs from 'node:fs';
import * as path from 'node:path';

export type FileConflictResolution = 'overwrite' | 'skip' | 'rename';

export interface FileInfo {
	path: string;
	relativePath: string;
	extension: string;
	size: number;
}

export interface FileServiceOptions {
	recursive?: boolean;
	extensions?: string[];
	ignorePatterns?: string[];
}

export interface WriteOptions {
	conflictResolution?: FileConflictResolution;
	createDirectories?: boolean;
}

export class FileService {
	/**
	 * Read file contents as string
	 */
	readFile(filePath: string): string {
		return fs.readFileSync(filePath, 'utf-8');
	}

	/**
	 * Write content to a file
	 */
	writeFile(
		filePath: string,
		content: string,
		options: WriteOptions = {},
	): {written: boolean; path: string} {
		const {conflictResolution = 'overwrite', createDirectories = true} =
			options;

		if (createDirectories) {
			const dir = path.dirname(filePath);
			this.ensureDirectory(dir);
		}

		if (fs.existsSync(filePath)) {
			switch (conflictResolution) {
				case 'skip': {
					return {written: false, path: filePath};
				}

				case 'rename': {
					const newPath = this.getUniqueFilePath(filePath);
					fs.writeFileSync(newPath, content, 'utf-8');
					return {written: true, path: newPath};
				}

				case 'overwrite':
				default: {
					fs.writeFileSync(filePath, content, 'utf-8');
					return {written: true, path: filePath};
				}
			}
		}

		fs.writeFileSync(filePath, content, 'utf-8');
		return {written: true, path: filePath};
	}

	/**
	 * Read directory contents with filtering options
	 */
	readDirectory(dirPath: string, options: FileServiceOptions = {}): FileInfo[] {
		const {recursive = false, extensions = [], ignorePatterns = []} = options;
		const files: FileInfo[] = [];

		this.scanDirectory(dirPath, dirPath, files, {
			recursive,
			extensions,
			ignorePatterns,
		});

		return files;
	}

	/**
	 * Check if path exists
	 */
	exists(filePath: string): boolean {
		return fs.existsSync(filePath);
	}

	/**
	 * Check if path is a directory
	 */
	isDirectory(filePath: string): boolean {
		try {
			return fs.statSync(filePath).isDirectory();
		} catch {
			return false;
		}
	}

	/**
	 * Check if path is a file
	 */
	isFile(filePath: string): boolean {
		try {
			return fs.statSync(filePath).isFile();
		} catch {
			return false;
		}
	}

	/**
	 * Ensure directory exists, create if it doesn't
	 */
	ensureDirectory(dirPath: string): void {
		if (!fs.existsSync(dirPath)) {
			fs.mkdirSync(dirPath, {recursive: true});
		}
	}

	/**
	 * Get file extension (without dot)
	 */
	getExtension(filePath: string): string {
		const ext = path.extname(filePath);
		return ext.startsWith('.') ? ext.slice(1) : ext;
	}

	/**
	 * Get file size in bytes
	 */
	getFileSize(filePath: string): number {
		try {
			return fs.statSync(filePath).size;
		} catch {
			return 0;
		}
	}

	private scanDirectory(
		basePath: string,
		currentPath: string,
		files: FileInfo[],
		options: FileServiceOptions,
	): void {
		const entries = fs.readdirSync(currentPath, {withFileTypes: true});

		for (const entry of entries) {
			const fullPath = path.join(currentPath, entry.name);
			const relativePath = path.relative(basePath, fullPath);

			if (this.shouldIgnore(relativePath, options.ignorePatterns ?? [])) {
				continue;
			}

			if (entry.isDirectory()) {
				if (options.recursive) {
					this.scanDirectory(basePath, fullPath, files, options);
				}
			} else if (entry.isFile()) {
				const ext = this.getExtension(fullPath);

				if (
					options.extensions &&
					options.extensions.length > 0 &&
					!options.extensions.includes(ext)
				) {
					continue;
				}

				files.push({
					path: fullPath,
					relativePath,
					extension: ext,
					size: this.getFileSize(fullPath),
				});
			}
		}
	}

	private shouldIgnore(relativePath: string, patterns: string[]): boolean {
		for (const pattern of patterns) {
			if (this.matchPattern(relativePath, pattern)) {
				return true;
			}
		}

		return false;
	}

	private matchPattern(filePath: string, pattern: string): boolean {
		// Simple glob matching
		if (pattern.startsWith('**/')) {
			const suffix = pattern.slice(3);
			return filePath.includes(suffix) || filePath.endsWith(suffix);
		}

		if (pattern.startsWith('*.')) {
			const ext = pattern.slice(2);
			return filePath.endsWith(`.${ext}`);
		}

		if (pattern.endsWith('/**')) {
			const prefix = pattern.slice(0, -3);
			return filePath.startsWith(prefix);
		}

		return filePath.includes(pattern);
	}

	private getUniqueFilePath(filePath: string): string {
		const dir = path.dirname(filePath);
		const ext = path.extname(filePath);
		const base = path.basename(filePath, ext);

		let counter = 1;
		let newPath = path.join(dir, `${base}_${counter}${ext}`);

		while (fs.existsSync(newPath)) {
			counter++;
			newPath = path.join(dir, `${base}_${counter}${ext}`);
		}

		return newPath;
	}
}
