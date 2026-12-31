# Verified JetBrains workflow, 2026-12-31

Host: Linux development workstation. Restored original v2 text sources with original SHA-256 equality before editing; the original ZIP and its old cloud logs remain in Library.

Installed official free-core PyCharm 2026.3.2, build 263.9005.85, from https://download.jetbrains.com/python/pycharm-2026.3.2.tar.gz. Archive SHA-256 verified against official value: 966ab369e6426ec9e25c05586b3e85e306ee0281bf9e3b842fecd1a261594ffb. Isolated install under .jetbrains-tools.

Actual CLI inspect completed exit 0. In response to inconsistent return and shadowing findings, refactored kiosk snapshot return outside lock and renamed shadowing server variable. Added snapshot isolation regression and static asset HTTP checks, closed HTTP error response. Fresh isolated IDE config inspection completed exit 0 and those prior findings no longer appeared. Remaining inspection warnings include JavaScript issues, framework method naming and loopback HTTP; not a warning-free result.

Verification: 13 JS and 4 Python tests passed. Raw inspection logs are retained locally. Browser QA and final contest submission are pending.
