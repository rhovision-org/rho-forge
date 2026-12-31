"""Build dependency-free GitHub Pages files from the pinned Forge compiler."""
from pathlib import Path
import hashlib
import json
import sys
from rhoforge.partition import compile_partitioned

ROOT=Path(__file__).resolve().parents[1]
SRC=ROOT/"site-src"
out=Path(sys.argv[1])
out.mkdir(parents=True,exist_ok=False)
manifest,_=compile_partitioned(json.loads((ROOT/"examples/venues.json").read_text()))
# Two actual reference lanes, with no synthetic live-network data.
data={"source_baseline":"0784572b923121881373e6fbcfeea5a8daf26176",
      "spec_sha256":manifest["spec_sha256"],
      "source_sha256":manifest["source_sha256"],
      "lanes":{name:manifest["lanes"][name] for name in ("free_a","free_b")}}
encoded=json.dumps(data,sort_keys=True,separators=(",",":"))
def asset(stem,suffix,data):
    name=f"{stem}.{hashlib.sha256(data).hexdigest()[:16]}.{suffix}"
    (out/name).write_bytes(data)
    return name
style=asset("forge","css",(SRC/"style.css").read_bytes())
script=asset("forge","js",(SRC/"app.js").read_text().replace("REFERENCE_DATA",encoded).encode())
tables=asset("reference","json",(encoded+"\n").encode())
html=(SRC/"index.html").read_text().replace("STYLE_FILE",style).replace("SCRIPT_FILE",script).replace("DATA_FILE",tables)
(out/"index.html").write_text(html)
(out/"LICENSE").write_bytes((ROOT/"LICENSE").read_bytes())
(out/".nojekyll").touch()
print(style,script,tables)
