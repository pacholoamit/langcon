import {useState} from 'react';
import {Box, Text} from 'ink';
import {LanguageSelect} from './LanguageSelect.js';
import {PathInput} from './PathInput.js';
import {OptionsSelect, type ConversionOptions} from './OptionsSelect.js';

export interface WizardResult {
	inputPath: string;
	outputPath: string;
	sourceLanguage: string;
	targetLanguage: string;
	options: ConversionOptions;
}

interface ConversionWizardProps {
	onComplete: (result: WizardResult) => void;
}

type WizardStep =
	| 'source-language'
	| 'target-language'
	| 'input-path'
	| 'output-path'
	| 'options';

export function ConversionWizard({onComplete}: ConversionWizardProps) {
	const [step, setStep] = useState<WizardStep>('source-language');
	const [sourceLanguage, setSourceLanguage] = useState<string>('');
	const [targetLanguage, setTargetLanguage] = useState<string>('');
	const [inputPath, setInputPath] = useState<string>('');
	const [outputPath, setOutputPath] = useState<string>('');

	const handleSourceLanguage = (lang: string) => {
		setSourceLanguage(lang);
		setStep('target-language');
	};

	const handleTargetLanguage = (lang: string) => {
		setTargetLanguage(lang);
		setStep('input-path');
	};

	const handleInputPath = (path: string) => {
		setInputPath(path);
		setStep('output-path');
	};

	const handleOutputPath = (path: string) => {
		setOutputPath(path);
		setStep('options');
	};

	const handleOptions = (options: ConversionOptions) => {
		onComplete({
			inputPath,
			outputPath: outputPath || process.cwd(),
			sourceLanguage,
			targetLanguage,
			options,
		});
	};

	const getStepNumber = (): number => {
		switch (step) {
			case 'source-language': {
				return 1;
			}

			case 'target-language': {
				return 2;
			}

			case 'input-path': {
				return 3;
			}

			case 'output-path': {
				return 4;
			}

			case 'options': {
				return 5;
			}

			default: {
				return 1;
			}
		}
	};

	return (
		<Box flexDirection="column">
			<Box marginBottom={1}>
				<Text bold color="cyan">
					Langcon - Code Language Converter
				</Text>
			</Box>

			<Box marginBottom={1}>
				<Text dimColor>
					Step {getStepNumber()}/5
					{sourceLanguage && ` • From: ${sourceLanguage}`}
					{targetLanguage && ` → To: ${targetLanguage}`}
				</Text>
			</Box>

			{step === 'source-language' && (
				<LanguageSelect
					label="Select source language:"
					onSelect={handleSourceLanguage}
				/>
			)}

			{step === 'target-language' && (
				<LanguageSelect
					label="Select target language:"
					onSelect={handleTargetLanguage}
					excludeLanguage={sourceLanguage}
				/>
			)}

			{step === 'input-path' && (
				<PathInput
					label="Enter input file or directory path:"
					placeholder="./src or ./file.py"
					onSubmit={handleInputPath}
				/>
			)}

			{step === 'output-path' && (
				<PathInput
					label="Enter output directory path:"
					placeholder="./output (current directory if empty)"
					onSubmit={handleOutputPath}
					optional
				/>
			)}

			{step === 'options' && <OptionsSelect onSelect={handleOptions} />}
		</Box>
	);
}
