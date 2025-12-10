/**
 * ConversionProgress - Progress indicator for file conversion
 */

import {Box, Text} from 'ink';

export interface ConversionProgressProps {
	currentFile: string;
	currentIndex: number;
	totalFiles: number;
	status: 'idle' | 'converting' | 'done' | 'error';
}

const PROGRESS_BAR_WIDTH = 30;

function getProgressBar(current: number, total: number): string {
	if (total === 0) return '░'.repeat(PROGRESS_BAR_WIDTH);

	const percentage = current / total;
	const filled = Math.round(percentage * PROGRESS_BAR_WIDTH);
	const empty = PROGRESS_BAR_WIDTH - filled;

	return '█'.repeat(filled) + '░'.repeat(empty);
}

function getStatusColor(
	status: ConversionProgressProps['status'],
): 'yellow' | 'green' | 'red' | 'gray' {
	switch (status) {
		case 'converting': {
			return 'yellow';
		}

		case 'done': {
			return 'green';
		}

		case 'error': {
			return 'red';
		}

		default: {
			return 'gray';
		}
	}
}

function getStatusText(status: ConversionProgressProps['status']): string {
	switch (status) {
		case 'converting': {
			return 'Converting...';
		}

		case 'done': {
			return 'Complete!';
		}

		case 'error': {
			return 'Error';
		}

		default: {
			return 'Ready';
		}
	}
}

export function ConversionProgress({
	currentFile,
	currentIndex,
	totalFiles,
	status,
}: ConversionProgressProps) {
	const percentage =
		totalFiles > 0 ? Math.round((currentIndex / totalFiles) * 100) : 0;
	const progressBar = getProgressBar(currentIndex, totalFiles);
	const statusColor = getStatusColor(status);
	const statusText = getStatusText(status);

	return (
		<Box flexDirection="column" marginY={1}>
			<Box>
				<Text bold color={statusColor}>
					{statusText}
				</Text>
				<Text> </Text>
				<Text dimColor>
					({currentIndex}/{totalFiles} files)
				</Text>
			</Box>

			<Box marginY={1}>
				<Text color="cyan">[</Text>
				<Text color={status === 'done' ? 'green' : 'yellow'}>
					{progressBar}
				</Text>
				<Text color="cyan">]</Text>
				<Text> {percentage}%</Text>
			</Box>

			{currentFile && status === 'converting' && (
				<Box>
					<Text dimColor>Current: </Text>
					<Text color="white">{currentFile}</Text>
				</Box>
			)}
		</Box>
	);
}
