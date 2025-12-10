import {Box, Text} from 'ink';
import {Select} from '@inkjs/ui';

interface LanguageOption {
	label: string;
	value: string;
}

const LANGUAGES: LanguageOption[] = [
	{label: 'Python', value: 'python'},
	{label: 'TypeScript', value: 'typescript'},
	{label: 'JavaScript', value: 'javascript'},
];

interface LanguageSelectProps {
	label: string;
	onSelect: (language: string) => void;
	excludeLanguage?: string;
}

export function LanguageSelect({
	label,
	onSelect,
	excludeLanguage,
}: LanguageSelectProps) {
	const options = excludeLanguage
		? LANGUAGES.filter(lang => lang.value !== excludeLanguage)
		: LANGUAGES;

	return (
		<Box flexDirection="column" marginY={1}>
			<Text bold color="cyan">
				{label}
			</Text>
			<Box marginTop={1}>
				<Select options={options} onChange={onSelect} />
			</Box>
		</Box>
	);
}
