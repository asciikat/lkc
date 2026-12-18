# Little Kitty Cafe: notes for Claude

A rewards tracker a parent keeps for their daughter. Grown-ups log what she did (bike ride, school
bag, art...) and she earns **paw points**, which they spend on treats from the **Kitty shop** or pay
out as cash. She has her own read-only page with a **wish list**. The look is pastel kawaii
kitty, in the spirit of Aphmau and cute anime cats, but it never uses Aphmau's name, characters or
branding (a real creator's brand).

- Live: https://asciikat.github.io/lkc/ (GitHub Pages, branch `main`, folder `/`)
- Her page: `https://asciikat.github.io/lkc/?kid=<key>` (made in Settings → Her own view)
- Repo: `asciikat/lkc`. Mission Possible Pro (`asciikat/mission-possible-pro`) shares the same
  Firebase project; the app used to live there in `kid-rewards/` and was moved out.

## Who uses it

- **The grown-ups** (the owner and the girl's mum) use the main page. No PIN, no approvals: what
  they log counts at once, with ✕ and Undo to fix mistakes. They share one cafe through Google
  sign-in.
- **The daughter** only uses her `?kid=` page on her iPad or phone: view only, plus her wish list.

## Files

- `index.html`: the whole app (HTML, CSS and JS in one file, no build step, no framework).
- `firebase-config.js`: `window.LKC_FIREBASE`, the public Firebase web config (project
  `todo-d2b10`). Not secret; the rules protect the data.
- `firestore.rules`: the rules for the **whole** Firebase project (Mission Possible's `boards`,
  `homies`, `calendar` plus this app's `cafes` and `kidviews`). Publishing rules replaces all of
  them, so the file always holds the full set. `mission-possible-pro/firestore.rules` should be
  kept identical.
- `manifest.webmanifest`, `icons/`: Add to Home Screen. The manifest has no `start_url` on purpose,
  so a home-screen icon made from her `?kid=` link keeps that link.
- `tests/sync-test.js`: Playwright test with a stand-in Firebase (see Testing).

## How the data works

State `S` (localStorage key `pointquest.v1`, kept for older saves):
`{v, kid, rate, goal, acts[], rewards[], log[], gone[], cfgAt, updated, kidKey, kitty, actsV}`.

- `log` entries: `{id, t, type: earn|bonus|spend|cash, name, icon, qty, unit, pts, status, m?}`.
  The balance is the sum of `status:'ok'` entries (earn and bonus add; spend and cash subtract).
- `rate` is the number of points per $1 (20 by default). Level: one per 250 lifetime points.
- **Settings changes must call `save(1)`**, which stamps `cfgAt`. Log changes call `save()`.
- Removing a log entry adds its id to `gone` (that's how a removal reaches the other phone).
  Changing an entry in place sets `m: Date.now()`.
- `merge(a, b)` joins two copies: the union of log entries by id (the newer `m||t` wins), minus
  `gone`; settings come from whichever has the newer `cfgAt`. Sync writes go through a Firestore
  transaction, so two phones logging at once both keep their entries.
- `kittify(d)` runs on every load and merge and holds one-off migrations (flags `kitty`,
  `actsV`). Add new migrations there behind a new flag, and give anything new a fixed id, so that
  two phones migrating produce the same result.

Firestore:

- `cafes/{id}`: `{members: [lowercase emails], owner, state: S, updatedAt, by}`. Only member
  emails can read or update it (`isMember` in the rules). Joining phones find it with
  `where('members','array-contains',email)` or the invite link `#cafe-<id>`.
- `kidviews/{key}`: a read-only summary for her page that the grown-ups' app writes (`kidSummary()`:
  `cafe, kid, bal, rate, life, goal, rewards, recent`) plus `wishes[]`. Anyone with the key can
  read it; without being a member, only `wishes` can be changed (at most 40). Wishes look like
  `{id, t, icon, name, why, status: new|seen|shop, cost?}`. **Put in shop** adds a reward with id
  `'w'+wish.id`.
- On the claude.ai artifact copy (old, separate data) `window.claude` db is used instead.
  Firebase is used only where `firebase-config.js` loads (GitHub Pages).

## Things Claude can't do from a cloud session (the owner does them)

- **Publish Firestore rules**: the owner pastes `firestore.rules` into the Firebase console
  (project todo-d2b10 → Firestore Database → Rules → Publish). Any change to the rules needs this,
  and it must happen **before** merging code that depends on it.
- **GitHub repo settings** (Pages and so on): the `gh api` proxy refuses `repos/.../pages`.
- **Real Google sign-in**: not possible from the sandbox, and `www.gstatic.com` (the Firebase SDK)
  is blocked there, so the app shows "Couldn't load sign-in" in local tests. That's expected.

## Working conventions

- Work on a branch, open a **draft PR**, and merge only when the owner says so (they usually say
  "merge pr N"). Pages redeploys about a minute after a merge; check
  `curl https://asciikat.github.io/lkc/`.
- Keep it one file. Use `esc()` for every value that comes from data or other people (names,
  wishes) before it goes into HTML.
- Every screen must work at 390px (phone), 820px (iPad) and 1440px (computer), in light and dark
  mode.
- Copy for her page speaks to her ("your paw points"); copy for the grown-ups' page talks about
  "she/her" or her name (`S.kid`).
- Don't invent her real name: the name comes from Settings. "Lily" in the tests is a sample.

## Testing

```
npm i -g playwright   # or use a preinstalled Playwright
node tests/sync-test.js
```

It opens a grown-up "phone" and her page against an in-memory stand-in for Firestore that applies
the same membership rules, then checks: make her link → her page shows the right points and no
Settings or activity buttons → her wish reaches the grown-up → Put in shop shows on her page →
logging updates her balance → her page can't change `bal` → turning the link off. Screenshots go
to `/tmp/lkc-*.png`. The stand-in doesn't prove the real rules; the first real sign-in does.

## Ideas not built yet

- Recurring weekly allowance or bonus.
- A note or sticker from a grown-up on her page.
- Her choosing her goal from her page (it needs a rules change: today only `wishes` is writable).
