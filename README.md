# Relay Orbit
An original twelve-round cooperative memory and reflex game for an event booth. Two players share a keyboard or touchscreen; solo two-hand play is also available. Alpha uses A/S/D, Beta uses J/K/L. Memorize pads, wait for GO, synchronize inputs. No accounts, external assets, or online service required.

Demo: https://orioalex.github.io/relay-orbit/

## Run and test
Open index.html directly or use `python3 -m http.server 8080`. For the optional anonymous in-memory booth leaderboard, run `python3 kiosk.py` and visit http://127.0.0.1:8080/. That leaderboard is loopback-only and is not available in the static hosted demo. It is not a tamper-proof competitive ranking.

Run `node --test tests/engine.test.js` (Node.js 18+) and `python3 -m unittest discover -s tests` (13 JS and 4 Python tests verified).

## JetBrains methodology
Official free-core PyCharm 2026.3.2 build 263.9005.85 was used for genuine CLI inspection. Findings prompted refactoring of the leaderboard snapshot/lock scope and variable naming. A fresh inspection confirmed those findings were resolved; other warnings remain. See WORKFLOW_WS8.md for the development record. Public browser QA and final contest submission are not yet verified.

Rules: https://cloud9.devpost.com/rules
