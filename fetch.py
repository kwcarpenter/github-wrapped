#!/usr/bin/env python3
"""Download one year of GitHub activity into raw/, using the gh login."""
import calendar, datetime as dt, json, shutil, subprocess, sys, time
from concurrent.futures import ThreadPoolExecutor

from common import RAW, USER, YEAR


def gh(*args):
    for attempt in range(8):
        r = subprocess.run(["gh", "api", *args], capture_output=True, text=True, encoding="utf-8")
        if r.returncode == 0:
            return json.loads(r.stdout)
        if attempt == 7 or "Could not resolve to a User" in r.stderr or "HTTP 401" in r.stderr:
            raise SystemExit(f"GitHub said: {r.stderr.strip()[:500]}")
        wait = 30 if "rate limit" in r.stderr.lower() else 3
        print(f"  retry in {wait}s: {r.stderr.strip()[:120]}", flush=True)
        time.sleep(wait)


def graphql(query, **variables):
    args = ["graphql", "-f", f"query={query}"]
    for k, v in variables.items():
        if v is not None:
            args += ["-f", f"{k}={v}"]
    return gh(*args)["data"]


def months():
    for m in range(1, 13):
        if dt.date(YEAR, m, 1) <= dt.date.today():
            yield dt.date(YEAR, m, 1), dt.date(YEAR, m, calendar.monthrange(YEAR, m)[1])


def halves(a, b):
    mid = a + (b - a) // 2
    return [(a, mid), (mid + dt.timedelta(days=1), b)]


PR = """number title url state createdAt mergedAt additions deletions author{login __typename}
 repository{nameWithOwner isPrivate primaryLanguage{name color}}"""
ISSUE = "number createdAt repository{nameWithOwner}"


def search(label, terms, fields, kind):
    q = """query($q:String!,$after:String){search(query:$q,type:ISSUE,first:50,after:$after){
      issueCount pageInfo{hasNextPage endCursor} nodes{...on %s{%s}}}}""" % (kind, fields)
    out, todo = [], list(months())
    while todo:
        a, b = todo.pop(0)
        after, got = None, 0
        while True:
            s = graphql(q, q=f"{terms} created:{a}..{b}", after=after)["search"]
            # GitHub returns at most 1000 results per search, so ask for less at a time.
            if s["issueCount"] > 1000 and a < b:
                todo[:0] = halves(a, b)
                break
            out += [n for n in s["nodes"] if n]
            got += len(s["nodes"])
            if not s["pageInfo"]["hasNextPage"]:
                print(f"{label} {a}..{b}: {got} of {s['issueCount']}", flush=True)
                break
            after = s["pageInfo"]["endCursor"]
    return out


def commits(login):
    out, todo = [], list(months())
    while todo:
        a, b = todo.pop(0)
        page, got = 1, 0
        while True:
            r = gh("-X", "GET", "search/commits", "-f", f"q=author:{login} author-date:{a}..{b}",
                   "-F", "per_page=100", "-F", f"page={page}")
            # Commit search allows 30 requests a minute.
            time.sleep(2.1)
            if r["total_count"] > 1000 and a < b:
                todo[:0] = halves(a, b)
                break
            out += [{"sha": i["sha"], "repo": i["repository"]["full_name"]} for i in r["items"]]
            got += len(r["items"])
            if got >= r["total_count"] or not r["items"] or page == 10:
                print(f"commits {a}..{b}: {got} of {r['total_count']}", flush=True)
                break
            page += 1
    return out


CALENDAR = """query($u:String!,$a:DateTime!,$b:DateTime!){user(login:$u){login name
  contributionsCollection(from:$a,to:$b){contributionCalendar{totalContributions
  weeks{contributionDays{date contributionCount}}}}}}"""


def year_of(login, year):
    return graphql(CALENDAR, u=login, a=f"{year}-01-01T00:00:00Z", b=f"{year}-12-31T23:59:59Z")["user"]


def main():
    if not shutil.which("gh"):
        sys.exit("Install the GitHub CLI from https://cli.github.com, then run: gh auth login")
    login = USER or graphql("{viewer{login}}")["viewer"]["login"]
    print(f"Downloading {YEAR} for {login}", flush=True)
    viewer = year_of(login, YEAR)
    viewer["lastYear"] = year_of(login, YEAR - 1)["contributionsCollection"]["contributionCalendar"]["totalContributions"]
    with ThreadPoolExecutor(4) as pool:
        jobs = {
            "prs": pool.submit(search, "prs", f"is:pr author:{login}", PR, "PullRequest"),
            "reviews": pool.submit(search, "reviews", f"is:pr reviewed-by:{login} -author:{login}", PR, "PullRequest"),
            "issues": pool.submit(search, "issues", f"is:issue author:{login}", ISSUE, "Issue"),
            "commits": pool.submit(commits, login),
        }
        data = {"year": YEAR, "fetched": dt.datetime.now().astimezone().isoformat(), "viewer": viewer,
                **{k: j.result() for k, j in jobs.items()}}
    RAW.parent.mkdir(exist_ok=True)
    RAW.write_text(json.dumps(data) + "\n", encoding="utf-8")
    print("done", {k: len(data[k]) for k in jobs}, flush=True)


if __name__ == "__main__":
    main()
