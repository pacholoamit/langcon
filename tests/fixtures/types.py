"""Python module with various type annotations for testing."""

from typing import List, Dict, Optional, Any, Tuple


class Person:
    """A person with typed attributes."""

    def __init__(self, name: str, age: int, email: Optional[str] = None):
        self.name = name
        self.age = age
        self.email = email

    def get_info(self) -> Dict[str, Any]:
        """Return person info as a dictionary."""
        return {
            "name": self.name,
            "age": self.age,
            "email": self.email
        }


def process_items(items: List[str]) -> List[str]:
    """Process a list of string items."""
    result: List[str] = []
    for item in items:
        result.append(item.upper())
    return result


def get_first_and_last(items: List[int]) -> Tuple[int, int]:
    """Get the first and last items from a list."""
    first = items[0]
    last = items[-1]
    return (first, last)


def merge_dicts(a: Dict[str, int], b: Dict[str, int]) -> Dict[str, int]:
    """Merge two dictionaries."""
    result: Dict[str, int] = {}
    for key in a:
        result[key] = a[key]
    for key in b:
        result[key] = b[key]
    return result


def find_by_name(people: List[Person], name: str) -> Optional[Person]:
    """Find a person by name."""
    for person in people:
        if person.name == name:
            return person
    return None
