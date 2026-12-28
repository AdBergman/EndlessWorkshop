"""What visitors see of all builds, as one fingerprint: shown.py <address> < links, one per line. The old and the new site must give the same."""
import hashlib
import http.client
import json
import sys
import urllib.parse


def main(address):
    site = http.client.HTTPConnection(urllib.parse.urlsplit(address).netloc, timeout=30)
    seen, missing, everything = 0, 0, hashlib.sha256()
    for link in sorted(line.strip() for line in sys.stdin if line.strip()):
        site.request("GET", "/api/builds/" + link)
        answer = site.getresponse()
        text = answer.read()
        if answer.status != 200:
            missing += 1
            continue
        build = json.loads(text)
        steps = build["techIds"] if "techIds" in build else [step["stored"] for step in build["technologies"]]
        everything.update(json.dumps([link, build["name"] or "", steps]).encode())
        seen += 1
    print(f"{seen} builds open, {missing} do not, fingerprint {everything.hexdigest()[:12]}")


if __name__ == "__main__":
    main(sys.argv[1])
