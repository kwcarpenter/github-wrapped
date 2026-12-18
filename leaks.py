#!/usr/bin/env python3
"""Fail if the public page holds any private repo name, private PR title or private-only person."""
import json, re, sys
from common import HERE, RAW

page = (HERE / "dist-public" / "index.html").read_text(encoding="utf-8")
data = json.loads((HERE / "data.json").read_text(encoding="utf-8"))
raw = json.loads(RAW.read_text(encoding="utf-8"))
records = raw["prs"] + raw["reviews"]
private = [p for p in records if p["repository"]["isPrivate"]]
public = [p for p in records if not p["repository"]["isPrivate"]]
open_titles = {p["title"].strip() for p in public}
open_people = {p["author"]["login"] for p in public if p["author"]} | {raw["viewer"]["login"]}
names = {p["repository"]["nameWithOwner"] for p in private}
blob = json.dumps(data, ensure_ascii=False)
open_short = {p["repository"]["nameWithOwner"].split("/")[1] for p in public}
bad = [n for n in names if re.search(re.escape(n) + r"(?![\w.-])", page)]
bad += [n for n in {n.split("/")[1] for n in names} - open_short if re.search(r'[/"]' + re.escape(n) + '"', blob)]
bad += [t for t in {p["title"].strip() for p in private} - open_titles if json.dumps(t, ensure_ascii=False) in blob or (len(t) > 12 and t in page)]
bad += [w for w in {p["author"]["login"] for p in private if p["author"]} - open_people if f'"{w}"' in blob]
print(f"checked {len(names)} private repos and {len(private)} private PRs: {len(bad)} leaks", bad[:10])
sys.exit(bool(bad))
