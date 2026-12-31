# Forge venue ledger
Static, dependency-free reference replay. The site uses generated tables from the
checked-in venue specification and clearly distinguishes historical native runtime
observations from browser interactions.

Build from the repository root with Python 3.10+:

```sh
PYTHONPATH=. python site-src/build.py build-site
```

The output directory must not exist. Publish the contents only to GitHub Pages,
not the source branch. The build hashes stylesheet, script and downloadable JSON
bytes in their filenames; the HTML refers to those exact assets. No external API,
gateway or network runtime is used.
