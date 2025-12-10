import '';

'Python module with various type annotations for testing.';

class Person {
	constructor(name: string, age: number, email: undefined<string> = null) {
		this.name = name;
		this.age = age;
		this.email = email;
	}

	get_info(): Record<string, any> {
		'Return person info as a dictionary.';
		return { 
:  };
		'name';
		:;
		this.name;
		,;
		'age';
		:;
		this.age;
		,;
		'email';
		:;
		this.email;
	}
}

;

function process_items(items: string[]): string[] {
	'Process a list of string items.';
	result;
	:;
	List[str] = [];
	for (const item of items) {
		result.append(item.upper());
	}
	return result;
}

function get_first_and_last(items: number[]): readonly<number, number> {
	'Get the first and last items from a list.';
	let first = items[0];
	let last = items[-1];
	return first;
	,;
	last;
	);
}

function merge_dicts(a: Record<string, number>, b: Record<string, number>): Record<string, number> {
	'Merge two dictionaries.';
	result;
	:;
	Dict[str];
	,;
	int;
	let ] = {};
	for (const key of a) {
		result[key] = a[key];
	}
	for (const key of b) {
		result[key] = b[key];
	}
	return result;
}

function find_by_name(people: Person[], name: string): undefined<Person> {
	'Find a person by name.';
	for (const person of people) {
		if (person.name == name) {
			return person;
		}
	}
	return null;
}
