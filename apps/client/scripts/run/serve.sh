#!/bin/sh

# The rewrites of serve.json answer index.html for any address without a file,
# so that react can handle router. They leave out /fr, the landing page in
# French, which the -s option would hide.
# -l 0.0.0.0 means that it's hosted on all the interfaces
# build/ is the output of the package built at build-time

exec serve -c /app/apps/client/scripts/run/serve.json -l tcp://0.0.0.0:3000 /app/apps/client/build/
