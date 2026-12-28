"""Opens every saved build at the running site and compares it with site.sqlite: open-every-build.py <site.sqlite> <address of the site>

Prints numbers only, because the log of a release is public. The links of builds with something to look at go to the error output, and
server.sh keeps that in a file on the server. Fails when a build does not open or is not shown as it was saved.
"""
import collections
import http.client
import json
import sqlite3
import sys
import urllib.parse


def saved_builds(file):
    database = sqlite3.connect(f"file:{file}?mode=ro", uri=True)
    steps = collections.defaultdict(list)
    for build, technology in database.execute("SELECT build_id, technology_key FROM tech_build_technology ORDER BY build_id, position"):
        steps[build].append(technology)
    for build, link, name, faction, day in database.execute("SELECT id, uuid, name, faction, created_at FROM tech_build ORDER BY id"):
        yield link, name, faction, day[:7], steps[build]


def main(file, address):
    site = http.client.HTTPConnection(urllib.parse.urlsplit(address).netloc, timeout=30)
    months = collections.defaultdict(collections.Counter)
    for link, name, faction, month, steps in saved_builds(file):
        site.request("GET", "/api/builds/" + link)
        answer = site.getresponse()
        text = answer.read()
        found = {"builds": 1, "steps": len(steps)}
        if answer.status == 200:
            build = json.loads(text)
            shown = build["technologies"]
            found["open"] = 1
            found["as saved"] = (build["name"], build["selectedFaction"], [step["stored"] for step in shown]) == (name, faction, steps)
            found["steps no longer in the game"] = sum("technology" not in step and "oldName" in step for step in shown)
            found["steps not found"] = sum("technology" not in step and "oldName" not in step for step in shown)
            found["without a faction of today"] = "faction" not in build
        else:
            print(link, "answers", answer.status, file=sys.stderr)
        months[month].update(found)
        odd = [what for what in ("steps no longer in the game", "steps not found", "without a faction of today") if found.get(what)]
        if answer.status == 200 and (odd or not found["as saved"]):
            print(link, ", ".join(odd) if found["as saved"] else "NOT AS SAVED", file=sys.stderr)

    columns = ["builds", "open", "as saved", "without a faction of today", "steps", "steps no longer in the game", "steps not found"]
    total = sum(months.values(), collections.Counter())
    print("Every build, opened at the site:")
    for month, counts in [*sorted(months.items()), ("all", total)]:
        print(f"  {month:8}" + ", ".join(f"{counts[column]} {column}" for column in columns))
    return total["builds"] == total["open"] == total["as saved"]


if __name__ == "__main__":
    sys.exit(0 if main(*sys.argv[1:]) else 1)
