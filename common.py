"""What fetch.py and prepare.py agree on: the year, the account and where its download lives."""
import datetime as dt, json, os
from pathlib import Path

HERE = Path(__file__).resolve().parent
today = dt.date.today()
# In January, the year worth wrapping is the one that just ended.
YEAR = int(os.environ.get("YEAR") or (today.year - 1 if today.month == 1 else today.year))
USER = os.environ.get("GITHUB_USER", "")
RAW = HERE / "raw" / (f"{YEAR}-{USER}.json" if USER else f"{YEAR}.json")

config_file = HERE / "config.json"
CONFIG = json.loads(config_file.read_text(encoding="utf-8")) if config_file.exists() else {}
# Set PUBLIC=1 to build a page that is safe to put on the internet.
PUBLIC = bool(os.environ.get("PUBLIC"))
