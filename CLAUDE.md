# Little Kitty Cafe: notes for Claude

A rewards tracker a parent keeps for their daughter. Grown-ups log what she did (bike ride, drawing,
reading) and she earns **paw points**, which they spend on treats from the **Kitty shop** or pay
out as cash. She has her own read-only page with a **wish list**. The look is pastel kawaii
kitty, in the spirit of Aphmau and cute anime cats, but it never uses Aphmau's name, characters or
branding (a real creator's brand).

The decisions so far, what could come next and the list of 100 upgrade ideas are in `HANDOFF.md`; keep it up to date.

- Live: https://asciikat.github.io/lkc/ (GitHub Pages, branch `main`, folder `/`)
- Her page: `https://asciikat.github.io/lkc/?kid=<key>` (made in Settings → Her own view)
- Repo: `asciikat/lkc`. Mission Possible Pro (`asciikat/mission-possible-pro`) shares the same
  Firebase project; the app used to live there in `kid-rewards/` and was moved out.

## Who uses it

- **The grown-ups** (the owner and the girl's mum) use the main page. No PIN, no approvals: what
  they log counts at once, with ✕ and Undo to fix mistakes. They share one cafe through Google
  sign-in.
- **The daughter** only uses her `?kid=` page on her iPad or phone: she sees her points, logs what
  she did (up to `selfCap` points a day count at once, the rest waits for a grown-up's Count it),
  picks the prize she's saving for, reads a grown-up's note, keeps her wish list and dresses her kitty.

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
- `tests/sync-test.js`, `tests/history-test.js`, `tests/points-test.js`, `tests/cafe-test.js`: Playwright tests (see
  Testing). `tests/standin.js` is the stand-in Firebase all but `points-test.js` share.

## How the data works

State `S` (localStorage key `pointquest.v1`, kept for older saves):
`{v, kid, rate, goal, acts[], rewards[], log[], gone[], cfgAt, updated, kidKey, selfCap, note,
kitty, actsV, tiersV, weekCap, simpleV, shopV, cardV, goalV, bigV, bigAt, closet}`.

- `log` entries: `{id, t, type: earn|bonus|spend|cash, name, icon, qty, unit, pts, status, m?, by?, xp?, big?}`.
  The balance is the sum of `status:'ok'` entries (earn and bonus add; spend and cash subtract).
  `by:'her'` marks what she logged from her page; `status:'pending'` waits for Count it.
- **Never drop a log entry**: the balance, `lifetime()` and the So far totals are sums over the whole
  log. `save()` and `merge()` call `shrink`, which keeps the newest 400 (`WHOLE`) whole and takes only
  `name`, `icon`, `qty` and `unit` off older ones (`slim`), so an old entry is
  `{id, t, type, pts, status, big, m?, by?, xp?}`, 58 bytes instead of about 112. Any new field on an entry
  stays unless you add it to `slim`; never add one that a sum or `merge()` reads. It keeps its id, so a phone
  that still holds it whole can't count it twice. There is no opening total on purpose: with one, a
  phone that was offline couldn't tell whether an old entry, or a removal, is already in it.
- Room: the state must stay under `DOCMAX` (1,000,000 bytes by `fsSize`, Firestore's own way of
  counting), about 9,000 entries with the pictures at `PICMAX` or 16,000 without. Past that
  `famPush` doesn't write: the pill says "Cafe is full", the phone keeps everything, and it syncs once
  a picture is taken off. `picFits` turns away a picture that would go over.
- `rate` is the number of points per $1 (100 by default). Level: one per 1,250 XP (`STEP`; it goes to
  her page as `step`). Show points with `num()`, so 1000 reads 1,000.
- **The weekly max**: the owner wants to pay $10 a week at most. `weekCap` is in dollars (10 by
  default), so it holds if `rate` changes. `fitWeek(e)` runs when an earn entry starts to count
  (logged, taken in from her page, or Count it) and cuts `pts` to what still fits in that entry's own
  week (`weekOf`: Monday to Sunday, local time). If it cuts, `xp` keeps the full worth. `xpOf(e)` is
  `xp` or else `pts`; levels and `selfCap` use it. Entries are not worked out again later, so changing
  the max never touches past weeks. Bonus entries are outside the max. Two phones logging at the very
  same moment (or one offline) can go one entry over.
- `acts[]`: `{id, icon, name, pts, unit: hour|time, tiers?}`. `tiers` is a special for longer in
  one go, `[{h, pts}]` (Bike ride: 1 h = 100, 2 h = 300, 3 h = 500, so $1, $3, $5 at 100 a dollar).
  `ptsFor(a, q)`: under the first step a share of it, between steps the step below, past the last
  the last. Each log entry is one go, so two 1-hour rides are $2, not $3.
- `rewards[]`: `{id, icon, name, cost, img?, first?}`. The shop shows `first` ones, then cheapest first
  (`byShop`). `img` is a small JPEG data URL (220 px at most, made
  by `toPic`, checked by `okPic`), all of them under `PICMAX` (450,000 chars) because the cafe doc
  and her summary must stay under Firestore's 1 MiB. Log entries keep only the emoji `icon`.
- `selfCap`: points a day her own logging counts at once (50 by default; 0 turns it off).
- `note`: `{text, sticker, t}` from a grown-up, shown at the top of her page (or null).
- The goal is `goal` (a reward id): the star on the grown-ups' shop, or her pick from her page.
- **Settings changes must call `save(1)`**, which stamps `cfgAt`. Log changes call `save()`.
- Removing a log entry adds its id to `gone` (that's how a removal reaches the other phone). `gone`
  keeps the last 20,000 (`GONEMAX`), more than a cafe can hold, so Start over on a long history can't
  leave entries for the other phone to bring back.
  Changing an entry in place sets `m: Date.now()`.
- `merge(a, b)` joins two copies: the union of log entries by id (the newer `m||t` wins), minus
  `gone`; settings come from whichever has the newer `cfgAt`. Sync writes go through a Firestore
  transaction, so two phones logging at once both keep their entries.
- `kittify(d)` runs on every load and merge and holds one-off migrations (flags `kitty`,
  `actsV`, `tiersV`, `simpleV`, `shopV`, `cardV`, `goalV`, `bigV`). Add new migrations there behind a new flag, and give anything new a
  fixed id, so that two phones migrating produce the same result. Don't raise an old flag's number: a
  phone still on the old page would undo it. Move `cfgAt` by 1 rather than to now, so a phone that
  updates late can't undo newer settings from the other one.
- `simpleV` 1 (December 2026): the owner asked for just Bike ride, Drawing and Reading "for now".
- `shopV` 1 (December 2026): the shop went from 16 starter treats to the five in `SMALL`. It drops only
  starters nobody touched (same name, icon and price as in `STARTERS`, no picture, not the goal).
- `cardV` 1 (December 2026): the owner wanted a $10 Roblox card as the first reward (`CARD`, id `rb10`).
  It costs $10 of points (1,000 at 100 a dollar), one full week at the weekly max. Name only, no logo.
- `goalV` 1 (December 2026): the first thing she saves for is the Roblox card (`goal: 'rb10'`), not the giant
  plushie. A saved cafe moves over only if its goal was still the starter plushie; she can pick the plushie again.
- `bigV` 1 (December 2026): bigger numbers, more fun for a kid who plays games. Everything in points grew 5x
  together (20 for $1 became 100), so nothing changed in dollars or levels. `FIRST` and `KITTY` keep their old
  costs because `shopV` compares with them; `starter(id)` gives one at today's. Log entries carry `big: true`
  once their points are in the new numbers. `bigLog` sorts out entries without it (from a phone still on the
  old page) by what they should be worth now, or else by whether they are from before `bigAt`.

Firestore:

- `cafes/{id}`: `{members: [lowercase emails], owner, state: S, updatedAt, by}`. Only member
  emails can read or update it (`isMember` in the rules). Joining phones find it with
  `where('members','array-contains',email)` or the invite link `#cafe-<id>`.
- `kidviews/{key}`: a summary for her page that the grown-ups' app writes (`kidSummary()`:
  `cafe, kid, bal, rate, life, goal, rewards, acts, selfCap, selfDay, selfUsed, week, weekMax,
  weekUsed, note, recent, kp, closet`)
  plus three things her page writes. Anyone with the key can read it; without being a member,
  only these can be changed (`kidFieldsOk` in the rules):
  - `wishes[]` (at most 40): `{id, t, icon, name, why, status: new|seen|shop, cost?}`.
    **Put in shop** adds a reward with id `'w'+wish.id`.
  - `claims[]` (at most 30): what she did, `{id, t, act, qty}`. The grown-ups' app
    (`kidAbsorb`) makes each one a log entry with the fixed id `'c'+claim.id`, working out the
    points itself from its own activities (`clampQ`, `ptsFor`, `selfCap`, `fitWeek`), then removes the
    claims in the same write as a fresh summary. Her page shows claims not yet taken as
    "On its way" (`kidEst`), with the same sums. A claim with `look` instead of `act`, `{id, t, look, on, get}`, is an
    upgrade she got (`get: 1`) or put on or off: see The kitty cafe.
  - `pick` (`{id, t}` or null): the prize she picked. The grown-ups' app sets `goal` and clears it.
  So nothing she writes sets her balance; at worst a made-up claim adds `selfCap` a day.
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
node tests/sync-test.js & node tests/points-test.js & node tests/history-test.js & node tests/cafe-test.js & wait
```

`points-test.js` covers one grown-up phone on its own with a held clock: the three activities, the
weekly max (partly fitting, XP only, bonus, spending, changing it, Yesterday, a new week), Other
length, the double-tap guard, and an older save moving over (activities and the smaller shop).

`sync-test.js` opens a grown-up "phone" and her page against an in-memory stand-in for Firestore that applies
the same membership rules and the same `kidviews` limits, then prints `ok` or `FAIL` for each check
(and exits with 1 if any fail): the one-tap times, the bike special's steps, her own logging (counts at once, then
waits for Count it), the weekly max on both pages, her prize pick, the milestone party on both pages, the note, dropping
pictures, the wish list, her page not changing `bal`, a made-up claim being clamped, and turning
the link off. Screenshots of both pages at 390, 820 and 1440 px in light and dark, of
the log box and of Settings, go to `/tmp/lkc-*.png`. The stand-in doesn't prove the real rules; the first real
sign-in does.

`history-test.js` starts from saved cafes with 400 to about 9,900 entries and compares what the page
shows (balance, all time, spent, paid out) with sums worked out from whole entries: one phone going past
400, Undo, two phones where one was away still holding old entries whole (and removed or counted some),
both logging at once, a phone still on an old copy of the page cutting the cloud to 400, Start over with
5,000 entries, and a cafe at the size limit. The stand-in refuses a document over 1 MiB, as Firestore does.
`cafe-test.js` covers kitty points and upgrades: what counts, that paw points never move, getting, wearing, mixing and
returning looks, Start over, her page with and without a grown-up's app open, made-up claims, two phones with one
away, and a phone still on the page from before upgrades.

To give a test phone saved data use `dev(..., seed)` or `open(..., edit)`, not an init script (`standin.js` says why).

## The kitty cafe, kitty points and upgrades

The scene (`#scene`, drawn once by `drawCafe`) tops both pages: the garden the owner picked, a cat-eared cafe, and her
kitty in `#kit`. **Upgrades** (or a tap on the scene) opens `#upOv`, with a mirror (`#stage`) and a card for each look.

- **Kitty points** are a second score that only dresses the kitty: all her XP plus bonus points (`kpEarned`), so they go
  on after the weekly max. What's left is that minus the prices of what she owns (`kpSpent`), so there's no balance to
  store, no log entry, and nothing that can touch the paw points. Below 0 shows as 0; she keeps what she has.
- `LOOKS`: `{id, icon, name, pts, d, opt?}`. `opt` names two versions, the add-on and the full change. The owner wants
  every big change to have an add-on too ("upgrade the kitty, not totally change it"). Changing a price changes
  what she has left; never reuse or drop an id.
- `S.closet`: `{<look id>: {got: when or 0, on: 0|1|2, m: last change}}`. `mergeLooks` joins two phones look by look by the
  newer `m`, not by `cfgAt`, so use plain `save()`. `behind()` checks it, so a phone on an old page can't lose it.
  Returning a look and Start over leave `got: 0` with a new `m`, or the other phone would bring it back.
- `dress(closet, tap, earned)` is the one place that buys or wears, used by the grown-ups' page, `kidAbsorb` and her
  page's estimate (`herCloset`). It returns null if nothing changes or there aren't enough points.
- `wearing(closet)` is what shows. Two full changes don't fit on one kitty: the newest stays full, the other shows as
  its add-on.
- Her page sends one claim per look, the newest (`kidLook`), so trying things on can't fill the 30 claims. `kidAbsorb`
  takes activity claims first, then looks. Her page hides Upgrades while the summary has no `closet`.
- `kittyArt(w)` draws the kitty on 300 by 300 in every mix. A new look: add it to `LOOKS`, draw it there, and check
  it with each of the others. No ids inside, since the page holds many copies.
- The jar (`drawJar`) is only the paw point jar and wears nothing.

## Logging in two taps

Activity buttons come first on both pages, right under the scene and title, above the jar and the bars. Tapping one opens `#logOv` with
the one-tap times (`quickOf`: 15 min, 30 min, 1 h, 2 h; for a special, half the first step and then each
step; 1, 2, 3 for each-time activities). A time logs at once, with Undo on the grown-ups' page; **Other
length** shows the − / + stepper. `worth(n)` works out what each one earns now (weekly max, and whether
a grown-up checks it). The times take no taps for 0.35 s after opening (`arm` in the CSS), so a double
tap on an activity can't log one by accident.

## Kitty bar and milestones

`renderAim` draws the "Saving for" card on both pages, and `msCheck` keeps, per device, the last
milestone shown for this prize (`lkc.ms`, or `lkc.ms.kid` on her page). Crossing ¼, ½, ¾ or the
full price opens the `#yay` party; a new prize or price starts quietly from wherever the points are.

## Pictures

On the grown-ups' page, dropping an image file on a treat (shop card or Settings row) gives it that
picture, and dropping it anywhere else on the shop or the Rewards box opens the New treat dialog.
On iPad and phone, **Add a treat** and the 🖼️ button in Settings pick from photos. A picture
dragged from another website usually can't be read (CORS); the toast says to save it first.

## Ideas not built yet

See `HANDOFF.md`: the 100 upgrade ideas, a good order to build them in, and a recurring weekly allowance or bonus.
