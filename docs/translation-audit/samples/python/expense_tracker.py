"""Track expenses in a CSV file."""
import argparse
import csv
import sys
from collections import defaultdict
from dataclasses import dataclass, field
from datetime import date, datetime
from pathlib import Path

DATA_FILE = Path.home() / ".expenses.csv"
CATEGORIES = ("food", "rent", "travel", "fun")


@dataclass
class Expense:
    amount: float
    category: str
    note: str = ""
    when: date = field(default_factory=date.today)

    def __post_init__(self):
        if self.amount <= 0:
            raise ValueError(f"Amount must be positive, got {self.amount}")

    @property
    def month(self) -> str:
        return self.when.strftime("%Y-%m")


def load(path: Path = DATA_FILE) -> list[Expense]:
    if not path.exists():
        return []
    with path.open(newline="") as f:
        reader = csv.DictReader(f)
        return [
            Expense(float(row["amount"]), row["category"], row["note"], datetime.strptime(row["when"], "%Y-%m-%d").date())
            for row in reader
        ]


def save(expenses, path=DATA_FILE):
    with open(path, "w", newline="") as f:
        writer = csv.writer(f)
        writer.writerow(["amount", "category", "note", "when"])
        for e in expenses:
            writer.writerow([e.amount, e.category, e.note, e.when.isoformat()])


def summarise(expenses):
    totals = defaultdict(float)
    for e in expenses:
        totals[e.category] += e.amount
    for name, total in sorted(totals.items(), key=lambda pair: pair[1], reverse=True):
        print(f"{name:<10} {total:>8.2f}")
    print("-" * 20)
    print(f"Total: {sum(totals.values()):,.2f}")


def main():
    parser = argparse.ArgumentParser(description="Track your expenses")
    sub = parser.add_subparsers(dest="command", required=True)
    add = sub.add_parser("add", help="add an expense")
    add.add_argument("amount", type=float)
    add.add_argument("category", choices=CATEGORIES)
    add.add_argument("--note", default="")
    sub.add_parser("report")
    args = parser.parse_args()

    expenses = load()
    if args.command == "add":
        expenses.append(Expense(args.amount, args.category, args.note))
        save(expenses)
        print("Saved.")
    elif args.command == "report":
        summarise(expenses)
    else:
        sys.exit(1)


if __name__ == "__main__":
    main()
