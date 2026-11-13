# Demo data

Fictional sample data, loaded on first start so the portfolio, watchlist and alerts pages are not empty.

The server reads `server/data/<file>` first. If that file does not exist, it reads the file of the
same name from here. Every change you make in the app is saved to `server/data/` (git-ignored), so
these files are never changed. To start empty, delete the demo entries in the app. To get the demo
back, delete `server/data/`.
