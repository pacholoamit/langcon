/**
 * ConversionSummary - Display conversion statistics after completion
 */

import {Box, Text} from 'ink';

export interface ConversionSummaryStats {
	totalFiles: number;
	convertedFiles: number;
	skippedFiles: number;
	errorFiles: number;
	totalTime: number;
	sourceLanguage: string;
	targetLanguage: string;
}

export interface ConversionSummaryProps {
	stats: ConversionSummaryStats;
	dryRun?: boolean;
}

function formatTime(ms: number): string {
	if (ms < 1000) {
		return `${ms}ms`;
	}

	const seconds = ms / 1000;
	if (seconds < 60) {
		return `${seconds.toFixed(2)}s`;
	}

	const minutes = Math.floor(seconds / 60);
	const remainingSeconds = seconds % 60;
	return `${minutes}m ${remainingSeconds.toFixed(0)}s`;
}

export function ConversionSummary({
	stats,
	dryRun = false,
}: ConversionSummaryProps) {
	const successRate =
		stats.totalFiles > 0
			? Math.round((stats.convertedFiles / stats.totalFiles) * 100)
			: 0;

	const hasErrors = stats.errorFiles > 0;
	const allSuccessful = stats.convertedFiles === stats.totalFiles;

	return (
		<Box
			flexDirection="column"
			marginY={1}
			borderStyle="round"
			paddingX={2}
			paddingY={1}
		>
			<Box marginBottom={1}>
				<Text
					bold
					color={allSuccessful ? 'green' : hasErrors ? 'yellow' : 'cyan'}
				>
					{dryRun ? '📋 Dry Run Summary' : '✨ Conversion Summary'}
				</Text>
			</Box>

			<Box flexDirection="column" gap={0}>
				<Box>
					<Text dimColor>Language: </Text>
					<Text color="cyan">{stats.sourceLanguage}</Text>
					<Text dimColor> → </Text>
					<Text color="green">{stats.targetLanguage}</Text>
				</Box>

				<Box marginTop={1}>
					<Text dimColor>Total files: </Text>
					<Text bold>{stats.totalFiles}</Text>
				</Box>

				<Box>
					<Text dimColor>Converted: </Text>
					<Text color="green">{stats.convertedFiles}</Text>
				</Box>

				{stats.skippedFiles > 0 && (
					<Box>
						<Text dimColor>Skipped: </Text>
						<Text color="yellow">{stats.skippedFiles}</Text>
					</Box>
				)}

				{stats.errorFiles > 0 && (
					<Box>
						<Text dimColor>Errors: </Text>
						<Text color="red">{stats.errorFiles}</Text>
					</Box>
				)}

				<Box marginTop={1}>
					<Text dimColor>Success rate: </Text>
					<Text
						color={
							successRate === 100
								? 'green'
								: successRate >= 80
									? 'yellow'
									: 'red'
						}
					>
						{successRate}%
					</Text>
				</Box>

				<Box>
					<Text dimColor>Time: </Text>
					<Text>{formatTime(stats.totalTime)}</Text>
				</Box>
			</Box>

			{dryRun && (
				<Box marginTop={1}>
					<Text color="yellow" italic>
						No files were written (dry run mode)
					</Text>
				</Box>
			)}
		</Box>
	);
}
