import {useEffect, useState} from 'react';
import {Box, Text} from 'ink';
import type {CliFlags} from './cli.js';
import {FileService} from './services/file-service.js';
import {PathResolver} from './services/path-resolver.js';
import {PythonToTypeScriptAdapter} from './adapters/python-to-typescript.js';
import {
	ConversionProgress,
	type ConversionProgressProps,
} from './components/ConversionProgress.js';
import {
	ConversionSummary,
	type ConversionSummaryStats,
} from './components/ConversionSummary.js';
import {
	ErrorDisplay,
	ValidationError,
	HelpHint,
	type ConversionError,
} from './components/ErrorDisplay.js';

type Props = {
	flags: CliFlags;
};

type AppState = 'idle' | 'validating' | 'converting' | 'done' | 'error';

interface FileToConvert {
	sourcePath: string;
	targetPath: string;
	relativePath: string;
}

function validateFlags(flags: CliFlags): string | null {
	if (!flags.input) {
		return 'Missing required option: --input (-i)';
	}

	if (!flags.from) {
		return 'Missing required option: --from (-f)';
	}

	if (!flags.to) {
		return 'Missing required option: --to (-t)';
	}

	const supportedLanguages = [
		'python',
		'py',
		'typescript',
		'ts',
		'javascript',
		'js',
	];
	if (!supportedLanguages.includes(flags.from.toLowerCase())) {
		return `Unsupported source language: ${flags.from}. Supported: ${supportedLanguages.join(', ')}`;
	}

	if (!supportedLanguages.includes(flags.to.toLowerCase())) {
		return `Unsupported target language: ${flags.to}. Supported: ${supportedLanguages.join(', ')}`;
	}

	// Currently only Python to TypeScript is supported
	const normalizedFrom = flags.from.toLowerCase();
	const normalizedTo = flags.to.toLowerCase();
	if (
		!(
			(normalizedFrom === 'python' || normalizedFrom === 'py') &&
			(normalizedTo === 'typescript' || normalizedTo === 'ts')
		)
	) {
		return `Currently only Python to TypeScript conversion is supported. Got: ${flags.from} → ${flags.to}`;
	}

	return null;
}

function normalizeLanguage(lang: string): string {
	const lower = lang.toLowerCase();
	if (lower === 'py') return 'python';
	if (lower === 'ts') return 'typescript';
	if (lower === 'js') return 'javascript';
	return lower;
}

export default function App({flags}: Props) {
	const [appState, setAppState] = useState<AppState>('idle');
	const [validationError, setValidationError] = useState<string | null>(null);
	const [progress, setProgress] = useState<ConversionProgressProps>({
		currentFile: '',
		currentIndex: 0,
		totalFiles: 0,
		status: 'idle',
	});
	const [errors, setErrors] = useState<ConversionError[]>([]);
	const [stats, setStats] = useState<ConversionSummaryStats | null>(null);

	useEffect(() => {
		async function runConversion() {
			// Validate flags
			const error = validateFlags(flags);
			if (error) {
				setValidationError(error);
				setAppState('error');
				return;
			}

			setAppState('validating');

			const fileService = new FileService();
			const pathResolver = new PathResolver();

			// Resolve input path
			const inputPath = pathResolver.resolve(flags.input!);

			// Check if input exists
			if (!fileService.exists(inputPath)) {
				setValidationError(`Input path does not exist: ${inputPath}`);
				setAppState('error');
				return;
			}

			const isDirectory = fileService.isDirectory(inputPath);

			// Determine output path
			let outputDir: string;
			if (flags.output) {
				outputDir = pathResolver.resolve(flags.output);
			} else {
				// Default to current directory
				outputDir = process.cwd();
			}

			// Get source extension
			const sourceExt = pathResolver.languageToExtension(flags.from!);
			if (!sourceExt) {
				setValidationError(`Unknown source language: ${flags.from}`);
				setAppState('error');
				return;
			}

			// Collect files to convert
			const filesToConvert: FileToConvert[] = [];

			if (isDirectory) {
				const ignorePatterns = flags.ignore
					? flags.ignore.split(',').map(p => p.trim())
					: [];

				const files = fileService.readDirectory(inputPath, {
					recursive: flags.recursive,
					extensions: [sourceExt],
					ignorePatterns,
				});

				for (const file of files) {
					const targetPath = pathResolver.transformPath(
						file.path,
						inputPath,
						outputDir,
						flags.to!,
					);

					filesToConvert.push({
						sourcePath: file.path,
						targetPath,
						relativePath: file.relativePath,
					});
				}
			} else {
				// Single file
				const ext = pathResolver.extname(inputPath);
				if (ext !== sourceExt) {
					setValidationError(
						`File extension .${ext} does not match source language ${flags.from} (.${sourceExt})`,
					);
					setAppState('error');
					return;
				}

				const baseName = pathResolver.basename(inputPath, `.${ext}`);
				const targetExt = pathResolver.languageToExtension(flags.to!);
				const targetPath = pathResolver.join(
					outputDir,
					`${baseName}.${targetExt}`,
				);

				filesToConvert.push({
					sourcePath: inputPath,
					targetPath,
					relativePath: pathResolver.basename(inputPath),
				});
			}

			if (filesToConvert.length === 0) {
				setValidationError(
					`No .${sourceExt} files found in ${inputPath}${flags.recursive ? ' (recursive)' : ''}`,
				);
				setAppState('error');
				return;
			}

			// Start conversion
			setAppState('converting');
			setProgress({
				currentFile: '',
				currentIndex: 0,
				totalFiles: filesToConvert.length,
				status: 'converting',
			});

			const adapter = new PythonToTypeScriptAdapter();
			const conversionErrors: ConversionError[] = [];
			let convertedCount = 0;
			let skippedCount = 0;
			const startTime = Date.now();

			for (let i = 0; i < filesToConvert.length; i++) {
				const file = filesToConvert[i]!;

				setProgress({
					currentFile: file.relativePath,
					currentIndex: i,
					totalFiles: filesToConvert.length,
					status: 'converting',
				});

				try {
					const sourceCode = fileService.readFile(file.sourcePath);
					const result = adapter.convert(sourceCode);

					if (!result.success) {
						conversionErrors.push({
							file: file.relativePath,
							message: result.errors.join('; '),
						});
						continue;
					}

					if (!flags.dryRun) {
						const {written} = fileService.writeFile(
							file.targetPath,
							result.targetCode,
						);
						if (written) {
							convertedCount++;
						} else {
							skippedCount++;
						}
					} else {
						convertedCount++;
						if (flags.verbose) {
							// In dry run mode, we count as "would convert"
						}
					}
				} catch (err) {
					conversionErrors.push({
						file: file.relativePath,
						message: err instanceof Error ? err.message : String(err),
					});
				}
			}

			const endTime = Date.now();

			setProgress({
				currentFile: '',
				currentIndex: filesToConvert.length,
				totalFiles: filesToConvert.length,
				status: 'done',
			});

			setErrors(conversionErrors);
			setStats({
				totalFiles: filesToConvert.length,
				convertedFiles: convertedCount,
				skippedFiles: skippedCount,
				errorFiles: conversionErrors.length,
				totalTime: endTime - startTime,
				sourceLanguage: normalizeLanguage(flags.from!),
				targetLanguage: normalizeLanguage(flags.to!),
			});

			setAppState('done');
		}

		// Only run if we have input (not just showing help)
		if (flags.input) {
			runConversion().catch(err => {
				setValidationError(err instanceof Error ? err.message : String(err));
				setAppState('error');
			});
		}
	}, [flags]);

	// Show help prompt if no input provided
	if (!flags.input) {
		return (
			<Box flexDirection="column" marginY={1}>
				<Text bold color="cyan">
					Langcon - Code Language Converter
				</Text>
				<HelpHint />
			</Box>
		);
	}

	// Validation error
	if (appState === 'error' && validationError) {
		return (
			<Box flexDirection="column">
				<ValidationError message={validationError} />
				<HelpHint />
			</Box>
		);
	}

	// Converting
	if (appState === 'validating' || appState === 'converting') {
		return (
			<Box flexDirection="column">
				<Text bold color="cyan">
					Langcon - Converting Code
				</Text>
				<ConversionProgress {...progress} />
			</Box>
		);
	}

	// Done
	if (appState === 'done' && stats) {
		return (
			<Box flexDirection="column">
				<Text bold color="cyan">
					Langcon - Conversion Complete
				</Text>
				{errors.length > 0 && (
					<ErrorDisplay errors={errors} verbose={flags.verbose} />
				)}
				<ConversionSummary stats={stats} dryRun={flags.dryRun} />
			</Box>
		);
	}

	// Idle state (shouldn't normally be seen)
	return (
		<Box>
			<Text dimColor>Initializing...</Text>
		</Box>
	);
}
