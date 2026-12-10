#!/usr/bin/env python3
"""4DK verified NBA averages: published rankings are the authoritative roster."""
import argparse, datetime, io, json, pathlib, re, sys, unicodedata
from decimal import Decimal, ROUND_HALF_UP
import pandas as pd
import requests
from espn_live_fallback import append_recent_missing_games

ROOT = pathlib.Path(__file__).resolve().parents[1]
PATH = ROOT / 'data/4dk-player-stats-2026-27.json'
URL = 'https://github.com/sportsdataverse/sportsdataverse-data/releases/download/espn_nba_player_boxscores/player_box_2027.parquet'
FIELDS = ['points','rebounds','assists','steals','blocks','field_goals_made','field_goals_attempted','three_point_field_goals_made','three_point_field_goals_attempted','free_throws_made','free_throws_attempted']

def norm(v):
    v = str(v).replace('’', "'").replace('‘', "'")
    return re.sub('[^a-z0-9]', '', unicodedata.normalize('NFKD', v).encode('ascii','ignore').decode().lower())

def fail(message):
    raise ValueError(message + '; existing published data preserved')

def warn_if_unchanged(checked_utc):
    """Make successful but unchanged upstream feeds visible in GitHub Actions."""
    try:
        last = datetime.datetime.strptime(checked_utc, '%Y-%m-%d %H:%M UTC').replace(tzinfo=datetime.timezone.utc)
        age_hours = (datetime.datetime.now(datetime.timezone.utc) - last).total_seconds() / 3600
    except (TypeError, ValueError):
        print('::warning title=4DK NBA stats freshness::Upstream box scores unchanged; last refresh time unavailable')
        return
    print(f'4DK UPSTREAM FRESHNESS: last published update {checked_utc}; age {age_hours:.1f} hours')
    if age_hours >= 12:
        print(f'::warning title=4DK NBA stats source has not advanced::No new player-game records detected for {age_hours:.1f} hours. Workflow succeeded but stats did NOT refresh. Check upstream SportsDataverse/ESPN feed; existing verified averages preserved.')

def official_league_rows(frame):
    """Apply verified final NBA corrections to the matching ESPN player-game rows."""
    # November 16, 2026, Golden State at New Orleans
    # https://www.nba.com/game/gsw-vs-nop-0022600251/box-score
    # October 23, 2026, New York at Boston
    # https://www.nba.com/game/nyk-vs-bos-0022600008/box-score
    if 'athlete_id' not in frame.columns:
        return frame
    games = pd.to_numeric(frame['game_id'], errors='coerce')
    athletes = pd.to_numeric(frame['athlete_id'], errors='coerce')
    league_rows = frame.copy()
    for athlete, field, old, corrected in (
        (4703115, 'rebounds', 4, 3),
        (4712862, 'assists', 1, 0),
        (5170947, 'assists', 0, 1),
    ):
        row = (games == 401910000) & (athletes == athlete) & (league_rows[field] == old)
        league_rows.loc[row, field] = corrected
    did_not_play = (games == 401909095) & (athletes == 5211983)
    return league_rows.loc[~did_not_play]


def official_average(total, games):
    """NBA displays positive decimal midpoints rounded up at one decimal."""
    return float((Decimal(int(total)) / Decimal(games)).quantize(Decimal('0.1'), rounding=ROUND_HALF_UP))


def main(publish):
    previous = json.loads(PATH.read_text())
    page = (ROOT/'top-50-nba-players-2026-27.html').read_text()
    blocks = re.findall(r'<section\b([^>]*\bclass="[^"]*\brank-entry\b[^"]*"[^>]*)>(.*?)(?=<section\b[^>]*\bclass="[^"]*\brank-entry\b|<section\b[^>]*\bclass="[^"]*hm|$)', page, re.S)
    ranked_by_number = {}
    for attrs, body in blocks:
        rank_match = re.search(r'\bid="rank-(\d+)"', attrs)
        name_match = re.search(r'<h2[^>]*>([^<]+)</h2>', body)
        if rank_match and name_match:
            number = int(rank_match.group(1))
            if number in ranked_by_number: fail('Duplicate rank '+str(number))
            ranked_by_number[number] = name_match.group(1).strip()
    if set(ranked_by_number) != set(range(1,51)):
        fail('Published Top 50 must have exactly ranks 1 through 50; found '+str(sorted(ranked_by_number)))
    ranked = [ranked_by_number[n] for n in range(1,51)]
    if len({norm(n) for n in ranked}) != 50: fail('Duplicate ranked player names')
    mentions = re.findall(r'<article\s+class="hm-profile"[^>]*>[\s\S]*?<h3>([^<]+)</h3>', page)
    if not mentions: fail('No honorable mentions found')
    names = list(dict.fromkeys(ranked + mentions))
    required = {norm(n) for n in ranked}
    response = requests.get(URL, timeout=60, headers={'User-Agent':'4DK-Stats-Validator/1.1'})
    response.raise_for_status()
    if not 1000 <= len(response.content) <= 100_000_000: fail('Unexpected source download size')
    df = pd.read_parquet(io.BytesIO(response.content))
    df = append_recent_missing_games(df, require_complete=True)
    needed = set(FIELDS) | {'athlete_display_name','game_id','season_type','did_not_play'}
    if needed - set(df.columns): fail('Missing source columns: '+str(sorted(needed-set(df.columns))))
    if 'season' in df.columns:
        df = df[pd.to_numeric(df['season'], errors='coerce') == 2027].copy()
    df = df[df['season_type'].astype(str).isin(['2','regular','Regular Season']) & (~df['did_not_play'].fillna(False).astype(bool))].copy()
    if df.empty: fail('No regular-season rows')
    df['key'] = df['athlete_display_name'].map(norm)
    if df.duplicated(subset=['game_id','key']).any():
        duplicates = df[df.duplicated(subset=['game_id','key'], keep=False)]
        for _, group in duplicates.groupby(['game_id','key']):
            if group[FIELDS].astype(str).drop_duplicates().shape[0] != 1: fail('Conflicting duplicate player-game rows')
        df = df.drop_duplicates(subset=['game_id','key'])
    # ESPN uses Cameron Boozer; 4DK publishes Cam Boozer.
    SOURCE_NAME_ALIASES = {'camboozer': 'Cameron Boozer'}
    result, missing_mentions = {}, []
    for name in names:
        source_name = SOURCE_NAME_ALIASES.get(norm(name), name)
        rows = df[df['key']==norm(source_name)].copy()
        if rows.empty:
            if norm(name) in required: fail('Ranked player missing from source: '+name)
            missing_mentions.append(name)
            continue
        gp = len(rows)
        prior = next((v.get('games',0) for n,v in previous.get('players',{}).items() if norm(n)==norm(name)),0)
        if gp < prior: fail(f'Stale source for {name}: {gp} < {prior} games')
        if not 1 <= gp <= 82: fail('Implausible games played for '+name)
        for field in FIELDS:
            rows[field] = pd.to_numeric(rows[field], errors='coerce')
            if rows[field].isna().any() or (rows[field] < 0).any(): fail(f'Invalid {field} for {name}')
        totals = rows[FIELDS].sum()
        for made, attempted in [('field_goals_made','field_goals_attempted'),('three_point_field_goals_made','three_point_field_goals_attempted'),('free_throws_made','free_throws_attempted')]:
            if (rows[made] > rows[attempted]).any(): fail(f'Made exceeds attempted for {name}')
        if (rows['points'] > 100).any() or (rows['rebounds'] > 60).any() or (rows['assists'] > 40).any(): fail('Implausible single-game stats for '+name)
        def avg(key): return round(float(totals[key])/gp,1)
        def pct(made,attempted):
            attempts = float(totals[attempted])
            return round(float(totals[made])*100/attempts,1) if attempts else None
        result[name] = dict(games=gp,ppg=avg('points'),rpg=avg('rebounds'),apg=avg('assists'),spg=avg('steals'),bpg=avg('blocks'),fg_pct=pct('field_goals_made','field_goals_attempted'),fg3_pct=pct('three_point_field_goals_made','three_point_field_goals_attempted'),ft_pct=pct('free_throws_made','free_throws_attempted'))
        print(f'{name}: {prior} -> {gp} GP, {result[name]["ppg"]} PPG')
    if not required.issubset({norm(n) for n in result}): fail('Ranked coverage mismatch')
    for name, value in previous.get('players',{}).items():
        if norm(name) in {norm(n) for n in names} and norm(name) not in {norm(n) for n in result}:
            result[name] = value

    # Separate leaguewide dataset: do not change the locked Top 50 publishing contract.
    # Aggregate every regular-season participant, including players outside the rankings.
    league_path = ROOT / 'data/4dk-nba-league-stats-2026-27.json'
    league_players = {}
    identity_column = next((c for c in ('athlete_id','athlete_uid','athleteId') if c in df.columns), None)
    for player_key, rows in official_league_rows(df).groupby('key', sort=True):
        names_in_group = sorted(set(str(v).strip() for v in rows['athlete_display_name'] if str(v).strip()))
        if not player_key or not names_in_group:
            continue
        # Names are a fallback key; if a normalized name maps to multiple athlete IDs,
        # do not silently merge two different players.
        ids = sorted(set(str(v).removesuffix('.0') for v in rows[identity_column].dropna())) if identity_column else []
        if len(ids) > 1:
            print('::warning::Ambiguous player identity excluded: ' + ', '.join(names_in_group))
            continue
        gp = len(rows)
        if not 1 <= gp <= 82:
            fail('Implausible leaguewide games played for '+names_in_group[0])
        for field in FIELDS:
            if rows[field].isna().any() or (rows[field] < 0).any():
                fail('Invalid leaguewide '+field+' for '+names_in_group[0])
        for made, attempted in [('field_goals_made','field_goals_attempted'),('three_point_field_goals_made','three_point_field_goals_attempted'),('free_throws_made','free_throws_attempted')]:
            if (rows[made] > rows[attempted]).any():
                fail('Leaguewide made exceeds attempted for '+names_in_group[0])
        totals = rows[FIELDS].sum()
        def average(field): return official_average(totals[field], gp)
        def percentage(made, attempted):
            return round(float(totals[made])*100/float(totals[attempted]),1) if totals[attempted] else None
        name = names_in_group[0]
        league_players[player_key] = dict(name=name, athlete_id=ids[0] if ids else None,
            games=gp, ppg=average('points'), rpg=average('rebounds'), apg=average('assists'),
            spg=average('steals'), bpg=average('blocks'),
            fg_pct=percentage('field_goals_made','field_goals_attempted'),
            fg3_pct=percentage('three_point_field_goals_made','three_point_field_goals_attempted'),
            ft_pct=percentage('free_throws_made','free_throws_attempted'),
            three_pm=average('three_point_field_goals_made'),
            fga=int(totals['field_goals_attempted']),
            three_pa=int(totals['three_point_field_goals_attempted']),
            fta=int(totals['free_throws_attempted']))
    if not 200 <= len(league_players) <= 700:
        fail('Unexpected full-league player coverage')
    if len(league_players) < len(result):
        fail('Leaguewide dataset unexpectedly smaller than ranked coverage')
    previous_league = json.loads(league_path.read_text()) if league_path.exists() else {}
    if len(league_players) < len(previous_league.get('players',{})) * 0.85:
        fail('Suspicious drop in leaguewide coverage')
    for key, entry in league_players.items():
        prior = previous_league.get('players',{}).get(key)
        if prior and entry['games'] < prior.get('games',0):
            fail('Leaguewide source regressed for '+entry['name'])
    league_changed = league_players != previous_league.get('players',{})
    if publish and league_changed:
        league_payload = dict(schemaVersion=1,season='2026-27',
            checked_utc=datetime.datetime.now(datetime.timezone.utc).strftime('%Y-%m-%d %H:%M UTC'),
            source=URL,status='verified',matched=len(league_players),
            identity_column=identity_column,players=league_players)
        league_path.write_text(json.dumps(league_payload,indent=2,ensure_ascii=False)+'\n')
        print('WROTE:',league_path.relative_to(ROOT),'players:',len(league_players))
        # Preserve the legacy URL with a synchronized projection of the canonical data.
        leaders_path = ROOT / 'data/4dk-nba-league-leaders-2026-27.json'
        leaders = dict(season='2026-27', status='verified', scope='full-league',
            checked_utc=league_payload['checked_utc'], source=URL, matched=len(league_players),
            players={p['name']: {k:v for k,v in p.items() if k not in ('name','athlete_id')} for p in league_players.values()})
        leaders_path.write_text(json.dumps(leaders,indent=2,ensure_ascii=False)+'\n')
    elif not publish:
        print('LEAGUEWIDE DRY RUN:',len(league_players),'players; no files changed')

    changed = result != previous.get('players',{}) or previous.get('matched') != len(result)
    print(f'VALIDATED: all 50 ranked + {len(result)-50} others; unmatched mentions={missing_mentions}; changed={changed}; publish={publish}')
    if not publish:
        print('DRY RUN: No files changed'); return
    if not changed:
        print('No changes; original timestamp preserved')
        warn_if_unchanged(previous.get('checked_utc'))
        return
    payload = dict(season='2026-27',checked_utc=datetime.datetime.now(datetime.timezone.utc).strftime('%Y-%m-%d %H:%M UTC'),source=URL,status='verified',matched=len(result),unmatched=missing_mentions,players=result)
    PATH.write_text(json.dumps(payload,indent=2,ensure_ascii=False)+'\n')
    print('WROTE ONLY:',PATH.relative_to(ROOT))

if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--publish',action='store_true')
    args=parser.parse_args()
    try: main(args.publish)
    except Exception as exc:
        print(f'::error title=4DK source validation failed::{type(exc).__name__}: {exc}')
        sys.exit(1), '', str(v)) for v in rows[identity_column].dropna())) if identity_column else []
        if len(ids) > 1:
            print('::warning::Ambiguous player identity excluded: ' + ', '.join(names_in_group))
            continue
        gp = len(rows)
        if not 1 <= gp <= 82:
            fail('Implausible leaguewide games played for '+names_in_group[0])
        for field in FIELDS:
            if rows[field].isna().any() or (rows[field] < 0).any():
                fail('Invalid leaguewide '+field+' for '+names_in_group[0])
        for made, attempted in [('field_goals_made','field_goals_attempted'),('three_point_field_goals_made','three_point_field_goals_attempted'),('free_throws_made','free_throws_attempted')]:
            if (rows[made] > rows[attempted]).any():
                fail('Leaguewide made exceeds attempted for '+names_in_group[0])
        totals = rows[FIELDS].sum()
        def average(field): return official_average(totals[field], gp)
        def percentage(made, attempted):
            return round(float(totals[made])*100/float(totals[attempted]),1) if totals[attempted] else None
        name = names_in_group[0]
        league_players[player_key] = dict(name=name, athlete_id=ids[0] if ids else None,
            games=gp, ppg=average('points'), rpg=average('rebounds'), apg=average('assists'),
            spg=average('steals'), bpg=average('blocks'),
            fg_pct=percentage('field_goals_made','field_goals_attempted'),
            fg3_pct=percentage('three_point_field_goals_made','three_point_field_goals_attempted'),
            ft_pct=percentage('free_throws_made','free_throws_attempted'),
            three_pm=average('three_point_field_goals_made'),
            fga=int(totals['field_goals_attempted']),
            three_pa=int(totals['three_point_field_goals_attempted']),
            fta=int(totals['free_throws_attempted']))
    if not 200 <= len(league_players) <= 700:
        fail('Unexpected full-league player coverage')
    if len(league_players) < len(result):
        fail('Leaguewide dataset unexpectedly smaller than ranked coverage')
    previous_league = json.loads(league_path.read_text()) if league_path.exists() else {}
    if len(league_players) < len(previous_league.get('players',{})) * 0.85:
        fail('Suspicious drop in leaguewide coverage')
    for key, entry in league_players.items():
        prior = previous_league.get('players',{}).get(key)
        if prior and entry['games'] < prior.get('games',0):
            fail('Leaguewide source regressed for '+entry['name'])
    league_changed = league_players != previous_league.get('players',{})
    if publish and league_changed:
        league_payload = dict(schemaVersion=1,season='2026-27',
            checked_utc=datetime.datetime.now(datetime.timezone.utc).strftime('%Y-%m-%d %H:%M UTC'),
            source=URL,status='verified',matched=len(league_players),
            identity_column=identity_column,players=league_players)
        league_path.write_text(json.dumps(league_payload,indent=2,ensure_ascii=False)+'\n')
        print('WROTE:',league_path.relative_to(ROOT),'players:',len(league_players))
        # Preserve the legacy URL with a synchronized projection of the canonical data.
        leaders_path = ROOT / 'data/4dk-nba-league-leaders-2026-27.json'
        leaders = dict(season='2026-27', status='verified', scope='full-league',
            checked_utc=league_payload['checked_utc'], source=URL, matched=len(league_players),
            players={p['name']: {k:v for k,v in p.items() if k not in ('name','athlete_id')} for p in league_players.values()})
        leaders_path.write_text(json.dumps(leaders,indent=2,ensure_ascii=False)+'\n')
    elif not publish:
        print('LEAGUEWIDE DRY RUN:',len(league_players),'players; no files changed')

    changed = result != previous.get('players',{}) or previous.get('matched') != len(result)
    print(f'VALIDATED: all 50 ranked + {len(result)-50} others; unmatched mentions={missing_mentions}; changed={changed}; publish={publish}')
    if not publish:
        print('DRY RUN: No files changed'); return
    if not changed:
        print('No changes; original timestamp preserved')
        warn_if_unchanged(previous.get('checked_utc'))
        return
    payload = dict(season='2026-27',checked_utc=datetime.datetime.now(datetime.timezone.utc).strftime('%Y-%m-%d %H:%M UTC'),source=URL,status='verified',matched=len(result),unmatched=missing_mentions,players=result)
    PATH.write_text(json.dumps(payload,indent=2,ensure_ascii=False)+'\n')
    print('WROTE ONLY:',PATH.relative_to(ROOT))

if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--publish',action='store_true')
    args=parser.parse_args()
    try: main(args.publish)
    except Exception as exc:
        print(f'::error title=4DK source validation failed::{type(exc).__name__}: {exc}')
        sys.exit(1)
