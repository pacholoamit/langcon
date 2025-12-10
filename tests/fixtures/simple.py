"""Simple Python module for testing conversion."""


class Calculator:
    """A simple calculator class."""

    def __init__(self, initial_value: int = 0):
        """Initialize the calculator."""
        self.value = initial_value

    def add(self, x: int) -> int:
        """Add a number to the current value."""
        self.value = self.value + x
        return self.value

    def subtract(self, x: int) -> int:
        """Subtract a number from the current value."""
        self.value = self.value - x
        return self.value

    def multiply(self, x: int) -> int:
        """Multiply the current value by a number."""
        self.value = self.value * x
        return self.value

    def reset(self) -> None:
        """Reset the value to zero."""
        self.value = 0


def greet(name: str) -> str:
    """Return a greeting message."""
    return "Hello, " + name


def is_even(n: int) -> bool:
    """Check if a number is even."""
    return n % 2 == 0


# Constants
PI = 3.14159
MAX_VALUE = 100
