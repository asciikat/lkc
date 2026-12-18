# Little Kitty Cafe

A kid rewards tracker. `index.html` is a single, standalone page a parent keeps for their kid, in pastel
pinks and lavender with a kawaii cat jar, sparkles and blocky pixel edges. You log what she did
(a bike ride, reading, chores) and the points count straight away; you spend them on a treat from
the Kitty shop or pay them out as cash. The cat jar fills with coins and hearts toward the reward
starred as the goal.

- Activities pay **per hour** (logged in 15-minute steps) or **each time**, for today, yesterday
  or 2 days ago. It starts with Bike ride (25 an hour, so a 2-hour ride earns 50), Empty school bag
  (5), Did art (10), Running club (15) and Walking (20 an hour). Change them in Settings.
- The shop starts with kitty and anime rewards (plushies, anime books and manga, a cat ear
  headband, a cat café visit and more), cheapest first. Rename, reprice or delete any of them.
- **Points for $1** sets the cash rate (20 by default, so 50 points is worth $2.50).
- **History** lists everything, each with ✕ to remove a mistake (and Undo). **So far** shows
  points earned this week and all time, spent on treats and paid out in cash.
- **Settings** has her name, the rate, activities, rewards, bonus or take-away points, and
  backup copy and restore.
- Without sharing, data stays in the browser it's used in (copy a backup to move it).

## Sharing with another grown-up

Settings → **Share with family** keeps one cafe in sync between phones, through the same Firebase
project as Mission Possible Pro (`firebase-config.js`). Both of you sign in with Google.

1. **Once, in the Firebase console** (<https://console.firebase.google.com>, project `todo-d2b10`):
   Firestore Database → **Rules** → replace everything with the contents of `firestore.rules`
   → **Publish**. That file keeps the rules Mission Possible Pro, The Hood and Ezycal already use and
   adds the `cafes` rule.
2. On your phone: Settings → **Sign in with Google** → **Start our cafe from this device**. Your
   points and history become the shared cafe.
3. Add the other grown-up's Google email, tap **Copy invite link** and send it to them.
4. They open the link, tap Settings → **Sign in with Google** with that email. Their phone switches
   to the shared cafe (anything they had tried on their own is kept aside, not mixed in).

From then on every change shows on both phones within a second or two. If you both log something at
the same moment, both entries are kept; a removed entry is removed for both; settings follow
whoever changed them last. Only the emails on the list can open the cafe, and either of you can add
or remove people there.

Open `index.html` in a browser, or serve the folder with GitHub Pages. No build step and no server: everything is in that one file.

## Her own view and wish list

Once the cafe is shared, Settings → **Her own view** → **Make her link** gives a private link
(`…/lkc/?kid=…`) for her iPad or phone. Her page shows her paw points and what they're worth, the
kitty jar, the treats and what she did, all read-only, plus **My wish list**, where she adds things
she'd love with a picture and why. No sign-in: the link's long random key is what lets her in, so
only share it with her. **Turn off her link** stops it at once.

Her wishes show on your page under her wish list: **Put in shop** (you set the price, and it
becomes a reward), **Seen ♡**, or ✕ to remove. She sees each wish's status.

The rules for her page are the `kidviews` part of `firestore.rules`; paste the whole file into the
Firebase console again when it changes.

## iPad, phone and computer

It's one page that fits any screen. Open https://asciikat.github.io/lkc/ and use the browser's
**Add to Home Screen** (iPad and iPhone: Share → Add to Home Screen; Android: ⋮ → Add to Home
screen; computer: the install icon in the address bar) to get a Kitty Cafe app icon.
