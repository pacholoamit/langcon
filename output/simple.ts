'Simple Python module for testing conversion.';

class Calculator {
	constructor(initial_value: number = 0) {
		'Initialize the calculator.';
		this.value = initial_value;
	}

	add(x: number): number {
		'Add a number to the current value.';
		this.value = this.value + x;
		return this.value;
	}

	subtract(x: number): number {
		'Subtract a number from the current value.';
		this.value = this.value - x;
		return this.value;
	}

	multiply(x: number): number {
		'Multiply the current value by a number.';
		this.value = this.value * x;
		return this.value;
	}

	reset(): void {
		'Reset the value to zero.';
		this.value = 0;
	}
}

function greet(name: string): string {
	'Return a greeting message.';
	return 'Hello, ' + name;
}

function is_even(n: number): boolean {
	'Check if a number is even.';
	return n % 2 == 0;
}

let PI = 3.14159;

let MAX_VALUE = 100;
