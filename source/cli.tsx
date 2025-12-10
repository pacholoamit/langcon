#!/usr/bin/env node
import {render} from 'ink';
import meow from 'meow';
import App from './app.js';

const cli = meow(
	`
	Usage
	  $ langcon [options]

	Options
	  -i, --input <path>       Input file or directory path
	  -o, --output <path>      Output directory path
	  -f, --from <language>    Source language (python, typescript, javascript)
	  -t, --to <language>      Target language (python, typescript, javascript)
	  -r, --recursive          Process directories recursively
	  --dry-run                Preview changes without writing files
	  -v, --verbose            Enable verbose output
	  --ignore <patterns>      Comma-separated patterns to ignore
	  --preserve-structure     Keep directory structure in output (default: true)
	  -h, --help               Show this help message
	  --version                Show version number

	Supported Languages
	  python (py)              Python source files (.py)
	  typescript (ts)          TypeScript source files (.ts)
	  javascript (js)          JavaScript source files (.js)

	Examples
	  $ langcon -i ./src/main.py -o ./dist -f python -t typescript
	  $ langcon -i ./python-project -o ./ts-output -f py -t ts -r
	  $ langcon -i ./src -o ./out -f python -t typescript --dry-run
	  $ langcon -i ./code.py -f python -t typescript --verbose
`,
	{
		importMeta: import.meta,
		flags: {
			input: {
				type: 'string',
				shortFlag: 'i',
			},
			output: {
				type: 'string',
				shortFlag: 'o',
			},
			from: {
				type: 'string',
				shortFlag: 'f',
			},
			to: {
				type: 'string',
				shortFlag: 't',
			},
			recursive: {
				type: 'boolean',
				shortFlag: 'r',
				default: false,
			},
			dryRun: {
				type: 'boolean',
				default: false,
			},
			verbose: {
				type: 'boolean',
				shortFlag: 'v',
				default: false,
			},
			ignore: {
				type: 'string',
			},
			preserveStructure: {
				type: 'boolean',
				default: true,
			},
		},
	},
);

export interface CliFlags {
	input?: string;
	output?: string;
	from?: string;
	to?: string;
	recursive: boolean;
	dryRun: boolean;
	verbose: boolean;
	ignore?: string;
	preserveStructure: boolean;
}

render(<App flags={cli.flags as CliFlags} />);
