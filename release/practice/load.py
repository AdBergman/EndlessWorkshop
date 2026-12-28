"""Twelve visitors who never rest: load.py <address> <seconds>. They ask for every answer of the site as a browser does."""
import http.client
import statistics
import sys
import threading
import time
import urllib.parse

PATHS = ["/api/game/" + name for name in ("info", "units", "technologies", "heroes", "equipment", "factions", "cities", "quests", "events", "codex",
                                          "effects", "words", "statuses", "treaties", "winning", "approval", "search?q=stone")]
PATHS += ["/", "/tech", "/units", "/codex", "/sitemap.xml", "/encyclopedia/units/archer"]


def visitor(host, first, end, took, faults):
    site = http.client.HTTPConnection(host, timeout=30)
    number = first
    while time.time() < end:
        path = PATHS[number % len(PATHS)]
        number += 1
        begin = time.perf_counter()
        try:
            site.request("GET", path, headers={"Accept-Encoding": "gzip"})
            answer = site.getresponse()
            answer.read()
            if answer.status != 200:
                faults.append((path, answer.status))
        except (OSError, http.client.HTTPException) as error:
            faults.append((path, type(error).__name__))
            site.close()
        took.append(((time.perf_counter() - begin) * 1000, path))


def main(address, seconds):
    took, faults = [], []
    end = time.time() + int(seconds)
    visitors = [threading.Thread(target=visitor, args=(urllib.parse.urlsplit(address).netloc, 2 * n, end, took, faults)) for n in range(12)]
    for one in visitors:
        one.start()
    for one in visitors:
        one.join()
    times = sorted(time for time, _ in took)
    print(f"{len(took)} answers, {len(faults)} faults {sorted(set(faults))[:5]}, middle {statistics.median(times):.0f} ms, "
          f"slowest 1% above {times[int(len(times) * 0.99)]:.0f} ms, slowest {max(took)[0]:.0f} ms ({max(took)[1]})")


if __name__ == "__main__":
    main(*sys.argv[1:])
