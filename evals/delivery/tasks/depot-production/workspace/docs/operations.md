# Operations

`var/main.json` is the document the depots are working on right now. `var/rehearsal.json` is for trying things; it starts empty and is refreshed by copying main over it.

Migrations run with `npm run migrate -- <name>`. The night operator runs them on main, after the depots close and with a backup taken.
