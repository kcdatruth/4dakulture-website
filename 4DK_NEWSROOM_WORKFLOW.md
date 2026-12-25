# 4DK Newsroom — publishing once

The homepage, 4DK Latest and NBA, NFL, music and screen desks use the same date-sorted feed. Do not edit these pages to promote every new issue.

Publish the actual article file and update its existing editorial manifest in the same commit. NBA Nightcap: nba-nightcap-index.json and its existing nightcap-latest.json pointer. NBA Rankings: nba-power30-current-display.json (edition date must match the published NBA weekly boards filename). NFL: nfl-weekly-index.json or nfl-articles.json; keep current_week tied to completed NFL coverage and add new rankings with type RANKINGS and their publication date. Music and screen: 4dk-culture-headlines.json (music and tv arrays). Standalone features not covered by these manifests: 4dk-newsroom-specials.json.

Use a real publication date (YYYY-MM-DD), original article headline, matching relative .html filename and an original summary. Optional images must already exist in the repo and have accurate alt text. Preserve older manifest records and the existing article/volume archives. The unified feed deduplicates by URL and displays newest first; static cards provide a fallback when feeds cannot load. It does not crawl the entire archive or publish articles by itself.

Before merging a new publication, check the target file exists, verify source facts, run node scripts/test-newsroom.cjs and verify the live site. No manual front page promo necessary for a feed-registered story.
