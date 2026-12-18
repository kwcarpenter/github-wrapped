# GitHub Wrapped

Your year on GitHub in 3D, built from cubes. The same cubes rearrange themselves into a skyline of your days, a clock of your hours, a race between your repos, and more.

## Make yours

You need macOS or Linux, the [GitHub CLI](https://cli.github.com), Python 3.9 or newer, and Node 20 or newer.

    gh auth login
    git clone https://github.com/kwcarpenter/github-wrapped
    cd github-wrapped
    npm install
    npm run wrapped

Then open `dist/index.html`. It is one file that works offline.

GitHub limits how fast it can be searched, so a busy year pauses now and then while it downloads.

## Options

    YEAR=2025 npm run wrapped            # another year
    GITHUB_USER=octocat npm run wrapped  # someone else's activity, as far as you can see it

In January it wraps the year that just ended.

If a bot commits under your name, list its repos in `config.json` and those commits are left out of your commit count:

    { "automatedRepos": ["you/some-repo"] }

## Privacy

Your data goes from GitHub to your computer and nowhere else. `dist/index.html` includes the names of your private repos and the titles of your PRs, so think before you share it. The image from "Save image" has only your name, totals and type.

To put yours on the internet, build it with `PUBLIC=1 npm run build`. That takes out private repo names, private PR titles and anyone you only reviewed in private repos.

## Working on it

    npm run build                         # rebuild without downloading again
    python3 fixtures.py                   # made-up accounts: quiet, small, night, quick, busy
    GITHUB_USER=busy npm run build        # build one of them
    CHROME=<path to chromium> node check.mjs
    CHROME=<path to chromium> node shots.mjs [slide ...]
