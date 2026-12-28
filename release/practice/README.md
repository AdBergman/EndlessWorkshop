# The practice server

A server like the real one, inside Docker on your own computer: Ubuntu with its own Docker, nginx and ssh, 909 MB of memory, 2 processors, 2 GB
of swap. Beside it a Postgres with TLS in the place of Neon and a registry in the place of Docker Hub. Every change of `release/` is tried here
first. Nothing in this folder knows the real server.

```bash
export WORK=$(mktemp -d)               # for the key, the certificate and the logs
release/practice/practice.sh up        # about 5 minutes the first time: it builds the image of the branch live and of this checkout
release/practice/rehearse.sh old_site  # the site from before the rebuild, with 2,000 invented builds
PATH="$WORK/bin:$PATH" SERVER=practice release/send-game-file.sh <game-data.sqlite>
release/practice/rehearse.sh scene "The switch" switch
release/practice/practice.sh down      # removes all of it
```

- `rehearse.sh scene "<title>" <function>` runs one scene while a visitor opens a page every 0.2 seconds. It prints what the script said, how long
  the site was away, and a fingerprint of all builds as visitors see them. The scenes, with everything that goes wrong on purpose, are the
  functions of that file.
- The fingerprint must stay the same when a scene saves no build. `switch` saves one of its own, "Deploy smoke".
- `rehearse.sh starts` compares the start of the old and the new site, `rehearse.sh load` shows memory and answers with 12 visitors who never rest.
  Before both, look that nothing else works on the computer.
- After a change of the program: `docker build -t ewshop-practice/new .` and `practice.sh push new`. The version before stays without a name, and so do the broken ones of the
  scenes; `docker images` shows them, `docker rmi <id>` removes them.
- The site itself answers at <http://127.0.0.1:18080>.
