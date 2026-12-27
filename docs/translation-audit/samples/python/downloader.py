import asyncio
import json
import subprocess
import time
from concurrent.futures import ThreadPoolExecutor
from contextlib import contextmanager
from functools import wraps
from typing import Optional

import requests


def retry(times=3):
    def decorator(func):
        @wraps(func)
        def wrapper(*args, **kwargs):
            for attempt in range(times):
                try:
                    return func(*args, **kwargs)
                except requests.RequestException as e:
                    if attempt == times - 1:
                        raise
                    time.sleep(2 ** attempt)
        return wrapper
    return decorator


@contextmanager
def timer(label):
    start = time.perf_counter()
    try:
        yield
    finally:
        print(f"{label}: {time.perf_counter() - start:.2f}s")


@retry(times=5)
def fetch(url: str, timeout: Optional[int] = 10) -> dict:
    response = requests.get(url, params={"page": 1}, headers={"Accept": "application/json"}, timeout=timeout)
    response.raise_for_status()
    return response.json()


async def worker(name, queue):
    while True:
        item = await queue.get()
        print(f"{name} got {item!r}")
        await asyncio.sleep(0.1)
        queue.task_done()


async def run():
    queue = asyncio.Queue()
    tasks = [asyncio.create_task(worker(f"w{i}", queue)) for i in range(3)]
    for n in range(10):
        queue.put_nowait(n)
    await queue.join()
    for t in tasks:
        t.cancel()
    await asyncio.gather(*tasks, return_exceptions=True)


def git_branch():
    out = subprocess.run(["git", "branch", "--show-current"], capture_output=True, text=True, check=True)
    return out.stdout.strip()


def kind(status):
    match status:
        case 200 | 201:
            return "ok"
        case 404:
            return "missing"
        case _:
            return "other"


if __name__ == "__main__":
    urls = [f"https://example.com/api/{n}" for n in range(1, 4)]
    with timer("download"), ThreadPoolExecutor(max_workers=4) as pool:
        results = list(pool.map(fetch, urls))
    with open("out.json", "w", encoding="utf-8") as f:
        json.dump(results, f, indent=2)
    asyncio.run(run())
