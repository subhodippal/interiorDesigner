# Cloud sign-in & saving (OneDB)

RoomCraft uses **OneDB**, the one Supabase project shared by all my apps (same database, same list of users, same Google login).
This app only adds its own tables, in the `interiordesigner` schema. There is nothing new to create in Supabase or Google Cloud.

1. **Database:** Supabase → *SQL Editor → New query*. If OneDB is brand new, run [`OneDB/platform.sql`](../../OneDB/platform.sql) first (shared `profiles`). Then paste [`schema.sql`](schema.sql) and press **Run**. It is safe to run again.
2. **Expose the schema:** *Project Settings → Data API → Exposed schemas* → add `interiordesigner` (keep the others) → Save.
3. **Allowed URLs:** *Authentication → URL Configuration → Redirect URLs* → add
   ```
   https://subhodippal.github.io/interiorDesigner/**
   http://localhost:3000/**
   ```
4. **Google sign-in:** already on for OneDB (the **OneApp** OAuth client). Nothing to do.
5. **Keys:** [`js/config.js`](../js/config.js) already holds the OneDB project URL and anon key (same as billSplit and myExpenses). The anon key is meant to be public; the row-level-security rules in `schema.sql` protect the data.

Sharing works by e-mail: the person signs in with that Google address and the project appears under **Shared with me**.
Until `js/config.js` has the keys, the app still works and saves projects in the browser only.
