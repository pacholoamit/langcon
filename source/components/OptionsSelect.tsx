import {Box, Text} from 'ink';
import {Select} from '@inkjs/ui';

interface OptionsSelectProps {
	onSelect: (options: ConversionOptions) => void;
}

export interface ConversionOptions {
	recursive: boolean;
	dryRun: boolean;
	verbose: boolean;
	preserveStructure: boolean;
}

const OPTIONS = [
	{label: 'Convert (write files)', value: 'convert'},
	{label: 'Dry run (preview only)', value: 'dryrun'},
	{label: 'Convert recursively', value: 'recursive'},
	{label: 'Dry run recursively', value: 'dryrun-recursive'},
];

export function OptionsSelect({onSelect}: OptionsSelectProps) {
	const handleSelect = (value: string) => {
		const options: ConversionOptions = {
			recursive: value.includes('recursive'),
			dryRun: value.includes('dryrun'),
			verbose: false,
			preserveStructure: true,
		};
		onSelect(options);
	};

	return (
		<Box flexDirection="column" marginY={1}>
			<Text bold color="cyan">
				Select conversion mode:
			</Text>
			<Box marginTop={1}>
				<Select options={OPTIONS} onChange={handleSelect} />
			</Box>
		</Box>
	);
}
