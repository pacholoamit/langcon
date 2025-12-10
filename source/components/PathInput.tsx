import {Box, Text} from 'ink';
import {TextInput} from '@inkjs/ui';

interface PathInputProps {
	label: string;
	placeholder?: string;
	onSubmit: (path: string) => void;
	optional?: boolean;
}

export function PathInput({
	label,
	placeholder = 'Enter path...',
	onSubmit,
	optional = false,
}: PathInputProps) {
	const handleSubmit = (value: string) => {
		const trimmed = value.trim();
		if (trimmed || optional) {
			onSubmit(trimmed);
		}
	};

	return (
		<Box flexDirection="column" marginY={1}>
			<Text bold color="cyan">
				{label}
				{optional && <Text dimColor> (optional, press Enter to skip)</Text>}
			</Text>
			<Box marginTop={1}>
				<Text dimColor>{'> '}</Text>
				<TextInput placeholder={placeholder} onSubmit={handleSubmit} />
			</Box>
		</Box>
	);
}
