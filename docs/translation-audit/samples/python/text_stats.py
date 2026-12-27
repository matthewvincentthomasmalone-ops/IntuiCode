import re
import string
from collections import Counter
from functools import lru_cache
from itertools import chain

STOP_WORDS = {"the", "a", "and", "of", "to"}
WORD = re.compile(r"[a-z']+")


def words(text):
    return [w for w in WORD.findall(text.lower()) if w not in STOP_WORDS]


@lru_cache(maxsize=None)
def fib(n):
    return n if n < 2 else fib(n - 1) + fib(n - 2)


def is_palindrome(s):
    clean = "".join(ch for ch in s.lower() if ch.isalnum())
    return clean == clean[::-1]


def caesar(text, shift):
    result = ""
    for ch in text:
        if ch in string.ascii_lowercase:
            result += chr((ord(ch) - 97 + shift) % 26 + 97)
        else:
            result += ch
    return result


def chunks(items, size):
    for i in range(0, len(items), size):
        yield items[i:i + size]


def flatten(nested):
    return list(chain.from_iterable(nested))


def longest(lines):
    best = max(lines, key=len, default="")
    return best.strip()


def merge(a, b):
    merged = {**a, **b}
    for key, value in merged.items():
        if isinstance(value, dict) and key in a:
            merged[key] = {**a[key], **value}
    return merged


text = """The quick brown fox
jumps over the lazy dog and the cat."""

counts = Counter(words(text))
for i, (word, n) in enumerate(counts.most_common(3), start=1):
    print(i, word, n, sep="\t")

first, *rest = text.split()
print(first, len(rest))
print(is_palindrome("Never odd or even"))
squares = {n: n ** 2 for n in range(1, 6)}
evens = [n for n in squares.values() if n % 2 == 0]
print(squares, evens, sum(evens) / len(evens))
print(caesar("hello", 3), fib(30))
matrix = [[0] * 3 for _ in range(3)]
matrix[1][2] = 5
print(any(cell > 4 for row in matrix for cell in row))
pairs = dict(zip(["a", "b"], [1, 2]))
pairs.pop("a", None)
if (total := sum(pairs.values())) > 1:
    print(f"{total=}")
