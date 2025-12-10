/**
 * ErrorDisplay - Formatted error messages with context
 */

import {Box, Text} from 'ink';

export interface ConversionError {
	file: string;
	message: string;
	line?: number;
	column?: number;
	snippet?: string;
	suggestion?: string;
}

export interface ErrorDisplayProps {
	errors: ConversionError[];
	verbose?: boolean;
}

function SingleError({
	error,
	verbose = false,
}: {
	error: ConversionError;
	verbose?: boolean;
}) {
	return (
		<Box flexDirection="column" marginY={1}>
			<Box>
				<Text color="red" bold>
					✖ Error
				</Text>
				<Text color="red">: </Text>
				<Text>{error.message}</Text>
			</Box>

			<Box marginLeft={2}>
				<Text dimColor>File: </Text>
				<Text color="cyan">{error.file}</Text>
				{error.line !== undefined && (
					<>
						<Text dimColor>:</Text>
						<Text color="yellow">{error.line}</Text>
						{error.column !== undefined && (
							<>
								<Text dimColor>:</Text>
								<Text color="yellow">{error.column}</Text>
							</>
						)}
					</>
				)}
			</Box>

			{verbose && error.snippet && (
				<Box flexDirection="column" marginLeft={2} marginTop={1}>
					<Text dimColor>Code snippet:</Text>
					<Box
						borderStyle="single"
						borderColor="gray"
						paddingX={1}
						marginTop={1}
					>
						<Text>{error.snippet}</Text>
					</Box>
				</Box>
			)}

			{error.suggestion && (
				<Box marginLeft={2} marginTop={1}>
					<Text color="green">💡 Suggestion: </Text>
					<Text>{error.suggestion}</Text>
				</Box>
			)}
		</Box>
	);
}

export function ErrorDisplay({errors, verbose = false}: ErrorDisplayProps) {
	if (errors.length === 0) {
		return null;
	}

	return (
		<Box flexDirection="column" marginY={1}>
			<Box marginBottom={1}>
				<Text bold color="red">
					{errors.length} error{errors.length === 1 ? '' : 's'} occurred:
				</Text>
			</Box>

			{errors.map((error, index) => (
				<SingleError key={index} error={error} verbose={verbose} />
			))}
		</Box>
	);
}

/**
 * Display a single validation error
 */
export function ValidationError({message}: {message: string}) {
	return (
		<Box marginY={1}>
			<Text color="red" bold>
				✖ Validation Error:{' '}
			</Text>
			<Text color="red">{message}</Text>
		</Box>
	);
}

/**
 * Display help hint
 */
export function HelpHint() {
	return (
		<Box marginY={1}>
			<Text dimColor>Run </Text>
			<Text color="cyan">langcon --help</Text>
			<Text dimColor> for usage information.</Text>
		</Box>
	);
}
