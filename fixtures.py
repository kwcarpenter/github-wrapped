#!/usr/bin/env python3
"""Write made-up years into raw/ that stress the slides: nearly empty, in decline, nocturnal, quick and enormous."""
import datetime as dt, json, random

from common import HERE, YEAR

random.seed(7)


def stamp(day, minutes):
    return (dt.datetime(YEAR, 1, 1, tzinfo=dt.timezone.utc) + dt.timedelta(days=day, minutes=minutes)).strftime("%Y-%m-%dT%H:%M:%SZ")


def pr(k, author, days, repos, wait, hours=(0, 24)):
    day, at = random.randrange(days), random.randrange(hours[0] * 60, hours[1] * 60)
    r = min(int(random.expovariate(1) * repos / 4), repos - 1)
    lang = ["Go", "Ruby", "C++", "Elixir", "Zig", "Haskell", "Nix"][r % 7]
    return {"number": k, "title": f"Change <b>{k}</b> & more", "url": f"u{k}", "state": "MERGED", "createdAt": stamp(day, at),
            "mergedAt": None if wait is None else stamp(day, at + random.expovariate(1 / wait)), "additions": random.randrange(400),
            "deletions": random.randrange(200), "author": {"login": author, "__typename": "User"},
            "repository": {"nameWithOwner": f"someone/project-{r}", "isPrivate": False, "primaryLanguage": {"name": lang, "color": None}}}


def write(login, name, days, per_day, last, prs, repos, wait, reviews, hours=(0, 24)):
    counts = [int(random.expovariate(1 / per_day)) if per_day else 0 for _ in range(days)]
    if not sum(counts):
        counts[40] = 1
    cal = [{"contributionDays": [{"date": (dt.date(YEAR, 1, 1) + dt.timedelta(days=i)).isoformat(), "contributionCount": n}
                                 for i, n in enumerate(counts)]}]
    data = {"year": YEAR, "fetched": f"{YEAR}-12-31T12:00:00+00:00",
            "viewer": {"login": login, "name": name, "lastYear": last, "contributionsCollection": {"contributionCalendar": {"weeks": cal}}},
            "prs": [pr(k, login, days, repos, wait, hours) for k in range(prs)],
            "reviews": [pr(k, f"reviewer-{int(random.expovariate(.1))}", days, 5, 60) for k in range(reviews)],
            "issues": [], "commits": [{"sha": str(k), "repo": "someone/project-0"} for k in range(sum(counts) // 2)]}
    (HERE / "raw").mkdir(exist_ok=True)
    (HERE / "raw" / f"{YEAR}-{login}.json").write_text(json.dumps(data) + "\n", encoding="utf-8")


write("quiet", None, 365, 0, 0, 1, 1, None, 0)
write("small", "Bartholomew Featherstonehaugh", 365, .6, 400, 14, 3, 6000, 1)
write("night", "Nyx", 365, 2, 500, 90, 12, 900, 3, (3, 9))
write("quick", "Ada Quick", 365, 3, 900, 200, 10, 20, 12, (12, 22))
write("busy", "Bo", 365, 70, 9000, 4200, 40, 300, 900)
