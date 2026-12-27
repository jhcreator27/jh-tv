"""Risposte finte di SportScore per provare la Diretta Rosanero: stessi campi del servizio vero, giocatori inventati."""
import json
from datetime import datetime, timedelta, timezone


def risposte(fase):
    now = datetime.now(timezone.utc).replace(second=0, microsecond=0)
    k = {"prima": now + timedelta(hours=3, minutes=5), "live": now - timedelta(minutes=70), "fine": now - timedelta(hours=2)}[fase]
    iso = lambda t: t.strftime("%Y-%m-%dT%H:%M:%SZ")
    m = {"home": "Modena", "away": "Palermo", "home_slug": "modena", "away_slug": "palermo", "home_score": None, "away_score": None, "status": "upcoming", "status_text": "Not started", "live_minute": None, "time": iso(k), "competition": "Italian Serie B", "url": "/football/match/modena-vs-palermo/abc123/"}
    d = {**m, "round": "Round 19", "venue": "Alberto Braglia", "referee": "Arbitro Di Prova", "incidents": [], "stats": [], "lineups": None}
    if fase != "prima":
        g = {"home_score": 1, "away_score": 2, "status": "live" if fase == "live" else "finished", "status_text": "2nd half" if fase == "live" else "Finished", "live_minute": 67 if fase == "live" else None}
        m.update(g); d.update(g)
        d["incidents"] = [{"time": 12, "type": "Goal", "side": "home", "player": "Marco Primo", "is_goal": True}, {"time": 31, "type": "Yellow card", "side": "home", "player": "Luca Secondo", "is_card": True}, {"time": 38, "type": "Penalty goal", "side": "away", "player": "Aldo Terzo", "is_goal": True}, {"time": 46, "type": "Substitution", "side": "away", "player": "", "is_sub": True, "player_in": "Ivo Quarto", "player_out": "Ugo Quinto"}, {"time": 61, "type": "Goal", "side": "away", "player": "Ivo Quarto", "is_goal": True}]
        d["stats"] = [{"label": "Ball Possession", "home": 44, "away": 56, "home_pct": 44, "away_pct": 56, "suffix": "%"}, {"label": "Shots on Target", "home": 3, "away": 6, "home_pct": 33, "away_pct": 67, "suffix": ""}, {"label": "Corners", "home": 4, "away": 5, "home_pct": 44, "away_pct": 56, "suffix": ""}]
        xi = lambda x: [{"name": f"{x} {i}", "number": i, "position": "", "captain": i == 4} for i in range(1, 12)]
        d["lineups"] = {"home_formation": "3-5-2", "away_formation": "3-4-2-1", "home_xi": xi("Giallo"), "away_xi": xi("Rosa"), "home_subs": [{"name": "Riserva Uno", "number": 20}], "away_subs": [], "home_coach": None, "away_coach": {"name": "Mister Prova"}, "confirmed": True}
    sq = ["Palermo", "Modena", "Mantova", "Avellino", "Pisa", "Empoli", "Hellas Verona", "Benevento", "Cesena", "SudTirol"]
    tab = {"tables": [{"group": "", "rows": [{"pos": i + 1, "team": t, "team_slug": t.lower().replace(" ", "-"), "p": 18, "gd": 22 - i * 4, "pts": 41 - i * 2, "form": "WDDWL", "promo_name": "Upgrade Team" if i < 2 else "Upgrade Play-offs" if i < 8 else ""} for i, t in enumerate(sq)]}]}
    past = [{**m, "home": a, "away": b, "home_slug": a.lower(), "away_slug": b.lower(), "home_score": x, "away_score": y, "status": "finished", "time": iso(now - timedelta(days=g)), "url": f"/football/match/x/p{g}/"} for g, a, b, x, y in ((7, "Palermo", "ACD Virtus Entella", 5, 0), (15, "Cesena", "Palermo", 0, 1), (18, "Palermo", "Cremonese", 2, 2), (36, "Catanzaro", "Palermo", 3, 1))]
    return {"fixtures": {"matches": [m]}, "match": {"match": d}, "team": {"matches": [m] + past}, "standings": tab, "h2h": {"summary": {"team1_wins": 1, "team2_wins": 5, "draws": 5}, "matches": [{**past[0], "home": "Modena", "away": "Palermo", "home_slug": "modena", "away_slug": "palermo", "home_score": 0, "away_score": 0}]}}


def instrada(ctx, stato):
    """stato["fase"] si può cambiare durante la prova; "giu" = servizio irraggiungibile"""
    def r(x):
        if stato["fase"] == "giu": return x.abort()
        return x.fulfill(status=200, content_type="application/json", headers={"Access-Control-Allow-Origin": "*"}, body=json.dumps((stato.get("dati") or risposte(stato["fase"]))[x.request.url.split("/v1/")[1].split("/")[0]]))
    ctx.route("**/sportscore.com/api/**", r)
