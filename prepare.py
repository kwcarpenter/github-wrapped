#!/usr/bin/env python3
"""Turn the download in raw/ into data.json, the numbers the slides draw."""
import datetime as dt, json, statistics, sys
from collections import Counter, defaultdict

from common import CONFIG, HERE, PUBLIC, RAW, YEAR

# Repos whose commits are written by automation, so they say nothing about the person.
AUTOMATED = set(CONFIG.get("automatedRepos", []))
BOTS = {"copilot-swe-agent", "dependabot", "renovate", "github-actions"}

if not RAW.exists():
    sys.exit(f"{RAW} is missing. Run fetch.py first.")
raw = json.loads(RAW.read_text(encoding="utf-8"))


def when(s):
    return dt.datetime.fromisoformat(s.replace("Z", "+00:00")).astimezone()


def repo(p):
    return p["repository"]["nameWithOwner"]




def redact(data):
    """Take out every private repo name and PR title, and people only seen in private repos."""
    records = raw["prs"] + raw["reviews"]
    private = {repo(p) for p in records if p["repository"]["isPrivate"]}
    open_titles = {p["title"] for p in raw["prs"] if repo(p) not in private}
    seen = {p["author"]["login"] for p in raw["reviews"] if p["author"] and repo(p) not in private}
    ranked = Counter(p["r"] for p in data["prs"] if p["r"] in private).most_common()
    alias = {r: f"private/private repo {k}" for k, (r, _) in enumerate(ranked, 1)}
    for p in data["prs"]:
        if p["r"] in private:
            p["r"] = alias[p["r"]]
            p["t"] = "Private PR"
    push, big = data["push"], data["biggest"]
    push["repos"] = [alias.get(r, r) for r in push["repos"]]
    if push["title"] not in open_titles:
        push["title"] = "the same change"
    if big and big["r"] in private:
        big.update(t="Private PR", r=alias[big["r"]], n=0)
    data["people"] = [[who if who in seen else "a teammate", n] for who, n in data["people"]]


viewer = raw["viewer"]
fetched = when(raw["fetched"]).date()
days = [[d["date"], d["contributionCount"]]
        for w in viewer["contributionsCollection"]["contributionCalendar"]["weeks"]
        for d in w["contributionDays"] if d["date"] <= fetched.isoformat()]

best, run = [], []
for date, n in days:
    run = run + [date] if n else []
    if len(run) > len(best):
        best = run

prs = sorted(raw["prs"], key=lambda p: p["createdAt"])
merged = [p for p in prs if p["mergedAt"]]
minutes = {p["url"]: (when(p["mergedAt"]) - when(p["createdAt"])).total_seconds() / 60 for p in merged}

hour_days = defaultdict(set)
for p in prs:
    t = when(p["createdAt"])
    hour_days[t.hour].add(t.date())
# Distinct days, so one scripted batch cannot decide the busiest hour.
peak = max(hour_days, key=lambda h: len(hour_days[h]), default=0)

title_repos = defaultdict(set)
for p in prs:
    title_repos[(when(p["createdAt"]).date().isoformat(), p["title"])].add(repo(p))
(push_day, push_title), push_repos = max(title_repos.items(), key=lambda kv: len(kv[1]), default=(("", ""), []))

commits = {c["sha"]: c for c in raw["commits"] if c["repo"] not in AUTOMATED}
people = Counter(p["author"]["login"] for p in raw["reviews"]
                 if p["author"] and p["author"].get("__typename") != "Bot" and p["author"]["login"] not in BOTS)
biggest = max(merged, key=lambda p: p["additions"], default=None)

data = {
    "year": YEAR, "through": days[-1][0], "name": (viewer["name"] or viewer["login"]).replace("\ufe0f", ""), "login": viewer["login"],
    "total": sum(n for _, n in days), "lastYear": viewer["lastYear"], "days": days,
    "active": sum(1 for _, n in days if n), "streak": [len(best), best[0], best[-1]] if best else [0, "", ""],
    "prs": [{"t": p["title"].strip(), "r": repo(p), "d": when(p["createdAt"]).isoformat()[:16],
             "l": (p["repository"]["primaryLanguage"] or {}).get("name"),
             "m": round(minutes[p["url"]], 2) if p["url"] in minutes else None} for p in prs],
    "repos": len({repo(p) for p in prs}), "merged": len(merged),
    "peak": [peak, len(hour_days[peak])],
    "late": sum(when(p["createdAt"]).hour < 5 for p in prs),
    "push": {"day": push_day, "title": push_title, "repos": sorted(push_repos)},
    "median": statistics.median(minutes.values()) if minutes else None, "fast": sum(m < 5 for m in minutes.values()),
    "added": sum(p["additions"] for p in merged), "deleted": sum(p["deletions"] for p in merged),
    "biggest": {"t": biggest["title"], "r": repo(biggest), "added": biggest["additions"], "n": biggest["number"]} if biggest else None,
    "reviews": sum(people.values()), "people": people.most_common(),
    "commits": len(commits), "issues": len(raw["issues"]),
}
if not data["total"]:
    sys.exit(f"{viewer['login']} has no contributions in {YEAR}, so there is nothing to wrap.")
if PUBLIC:
    redact(data)
(HERE / "data.json").write_text(json.dumps(data, ensure_ascii=False) + "\n", encoding="utf-8")
print({k: v for k, v in data.items() if k not in ("days", "prs", "people", "push")})
