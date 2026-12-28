"""Somebody who opens a page every 0.2 seconds: visitor.py <address>. Ended with Ctrl+C or a signal, it says when the site was away."""
import signal
import sys
import time
import urllib.error
import urllib.request


def answer(address):
    try:
        with urllib.request.urlopen(address, timeout=5) as page:
            page.read()
            return page.status
    except urllib.error.HTTPError as error:
        return error.code
    except OSError:
        return 0


def main(address):
    seen, away, left = 0, [], None
    signal.signal(signal.SIGTERM, signal.default_int_handler)
    signal.signal(signal.SIGINT, signal.default_int_handler)
    try:
        while True:
            now = time.time()
            status = answer(address)
            seen += 1
            if status == 200 and left:
                away.append((left[0], now - left[0], left[1]))
                left = None
            elif status != 200:
                left = left or (now, set())
                left[1].add(status)
            time.sleep(max(0, now + 0.2 - time.time()))
    except KeyboardInterrupt:
        pass
    if left:
        away.append((left[0], time.time() - left[0], left[1]))
    print(f"Visitor: {seen} times, away {len(away)} times, {sum(seconds for _, seconds, _ in away):.1f} s in all"
          + "".join(f"; {seconds:.1f} s from {time.strftime('%H:%M:%S', time.localtime(start))} with {sorted(statuses)}"
                    for start, seconds, statuses in away)
          + ("; STILL AWAY" if left else ""))


if __name__ == "__main__":
    main(sys.argv[1])
