import {useEffect, useState} from 'react';
import {Box, Text} from 'ink';
import {FileService} from './services/file-service.js';
import {PathResolver} from './services/path-resolver.js';
import {PythonToTypeScriptAdapter} from './adapters/python-to-typescript.js';
import {
	ConversionWizard,
	type WizardResult,
} from './components/ConversionWizard.js';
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
	type ConversionError,
} from './components/ErrorDisplay.js';

type AppState = 'wizard' | 'validating' | 'converting' | 'done' | 'error';

interface FileToConvert {
	sourcePath: string;
	targetPath: string;
	relativePath: string;
}

export default function App() {
	const [appState, setAppState] = useState<AppState>('wizard');
	const [wizardResult, setWizardResult] = useState<WizardResult | null>(null);
	const [validationError, setValidationError] = useState<string | null>(null);
	const [progress, setProgress] = useState<ConversionProgressProps>({
		currentFile: '',
		currentIndex: 0,
		totalFiles: 0,
		status: 'idle',
	});
	const [errors, setErrors] = useState<ConversionError[]>([]);
	const [stats, setStats] = useState<ConversionSummaryStats | null>(null);

	const handleWizardComplete = (result: WizardResult) => {
		setWizardResult(result);
		setAppState('validating');
	};

	useEffect(() => {
		if (appState !== 'validating' || !wizardResult) {
			return;
		}

		async function runConversion() {
			const {
				inputPath: rawInputPath,
				outputPath: rawOutputPath,
				sourceLanguage,
				targetLanguage,
				options,
			} = wizardResult!;

			// Currently only Python to TypeScript is supported
			if (
				!(
					sourceLanguage === 'python' &&
					(targetLanguage === 'typescript' || targetLanguage === 'javascript')
				)
			) {
				setValidationError(
					`Currently only Python to TypeScript conversion is supported. Got: ${sourceLanguage} → ${targetLanguage}`,
				);
				setAppState('error');
				return;
			}

			const fileService = new FileService();
			const pathResolver = new PathResolver();

			// Resolve input path
			const inputPath = pathResolver.resolve(rawInputPath);

			// Check if input exists
			if (!fileService.exists(inputPath)) {
				setValidationError(`Input path does not exist: ${inputPath}`);
				setAppState('error');
				return;
			}

			const isDirectory = fileService.isDirectory(inputPath);

			// Determine output path
			const outputDir = pathResolver.resolve(rawOutputPath);

			// Get source extension
			const sourceExt = pathResolver.languageToExtension(sourceLanguage);
			if (!sourceExt) {
				setValidationError(`Unknown source language: ${sourceLanguage}`);
				setAppState('error');
				return;
			}

			// Collect files to convert
			const filesToConvert: FileToConvert[] = [];

			if (isDirectory) {
				const files = fileService.readDirectory(inputPath, {
					recursive: options.recursive,
					extensions: [sourceExt],
					ignorePatterns: [],
				});

				for (const file of files) {
					const targetPath = pathResolver.transformPath(
						file.path,
						inputPath,
						outputDir,
						targetLanguage,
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
						`File extension .${ext} does not match source language ${sourceLanguage} (.${sourceExt})`,
					);
					setAppState('error');
					return;
				}

				const baseName = pathResolver.basename(inputPath, `.${ext}`);
				const targetExt = pathResolver.languageToExtension(targetLanguage);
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
					`No .${sourceExt} files found in ${inputPath}${options.recursive ? ' (recursive)' : ''}`,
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

					if (!options.dryRun) {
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
				sourceLanguage,
				targetLanguage,
			});

			setAppState('done');
		}

		runConversion().catch(err => {
			setValidationError(err instanceof Error ? err.message : String(err));
			setAppState('error');
		});
	}, [appState, wizardResult]);

	// Show wizard for initial setup
	if (appState === 'wizard') {
		return <ConversionWizard onComplete={handleWizardComplete} />;
	}

	// Validation error
	if (appState === 'error' && validationError) {
		return (
			<Box flexDirection="column">
				<ValidationError message={validationError} />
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
				{errors.length > 0 && <ErrorDisplay errors={errors} verbose={false} />}
				<ConversionSummary
					stats={stats}
					dryRun={wizardResult?.options.dryRun ?? false}
				/>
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
