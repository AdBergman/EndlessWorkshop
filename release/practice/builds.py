"""Invented builds for the practice server.

  builds.py save <address of a site> <count>   saves them one by one, as the page does
  builds.py sql                                prints 1,000 in every shape that years can have left, as SQL for the tables of the old site
"""
import json
import pathlib
import random
import sys
import urllib.request

ROOT = pathlib.Path(__file__).resolve().parents[2]
OLD_NAMES = ROOT / "app/src/main/resources/ewshop/core/names-of-dropped-keys.properties"
FACTIONS = ["KIN", "Tahuk", "Faction_KinOfSheredyn", "Kin of Sheredyn", "Last Lords", "Faction_Nobody"]


def technologies():
    """Old keys, the names behind them, names of today, and two that no game ever had."""
    pairs = [line.split(" = ") for line in OLD_NAMES.read_text().splitlines() if " = " in line and not line.startswith("#")]
    return [word.strip() for pair in pairs for word in pair] + ["Stoneworking", "stoneworking", "Tech_That_Never_Was", "Größe 漢 🏹"]


def build(number):
    dice = random.Random(number)
    words = technologies()
    steps = [dice.choice(words) for _ in range(dice.randrange(1, 60))]
    name = f"Practice {number}"
    shape = number % 50
    if shape == 1:
        steps = []
    elif shape == 2:
        steps = [steps[0]] * 3
    elif shape == 3:
        steps = [dice.choice(words) for _ in range(512)]
    name = {4: None, 5: "Größe, 漢字 und 🏹", 6: "'; DROP TABLE shared_tech_builds; --", 7: "Deploy smoke"}.get(shape, name)
    return name, dice.choice(FACTIONS), steps


def save(address, count):
    for number in range(count):
        name, faction, steps = build(number)
        body = json.dumps({"name": name or "", "selectedFaction": faction, "techIds": steps or ["Stoneworking"]}).encode()
        request = urllib.request.Request(address + "/api/builds", body, {"Content-Type": "application/json"})
        with urllib.request.urlopen(request, timeout=30) as answer:
            answer.read()
    print(count, "builds saved")


def text(value):
    return "NULL" if value is None else "'" + value.replace("'", "''") + "'"


def sql():
    for number in range(1000, 2000):
        name, faction, steps = build(number)
        day = f"2026-{number % 8 + 1:02}-{number % 27 + 1:02} 10:{number % 60:02}:00.{number % 1000:03}456"
        print("WITH new AS (INSERT INTO shared_tech_builds (created_at, name, uuid, faction)"
              f" VALUES ('{day}', {text(name)}, gen_random_uuid(), {text(faction)}) RETURNING id)"
              + (" INSERT INTO shared_tech_build_techs (build_id, tech_id) SELECT id, step FROM new, unnest(ARRAY["
                 + ", ".join(map(text, steps)) + "]) WITH ORDINALITY AS steps (step, place) ORDER BY place;" if steps else " SELECT 1 FROM new;"))


if __name__ == "__main__":
    if sys.argv[1] == "save":
        save(sys.argv[2], int(sys.argv[3]))
    else:
        sql()
