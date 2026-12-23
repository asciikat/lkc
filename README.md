# Little Kitty Cafe

A kid rewards tracker. `index.html` is a single, standalone page a parent keeps for their kid, in pastel
pinks and lavender with a kawaii cat jar, sparkles and blocky pixel edges. You log what she did
(a bike ride, reading, chores) and the points count straight away; you spend them on a treat from
the Kitty shop or pay them out as cash. The cat jar fills with coins and hearts toward the prize
she's saving for, and a kitty bar walks toward it with a big party at ¼, ½, ¾ and the full prize.

- **The kitty cafe** is the scene at the top: her kitty in a cherry blossom garden. Every point she earns is also a
  **kitty point**, even after the weekly max. Kitty points only buy **Upgrades** for the kitty and never touch her paw
  points: Sparkly eyes, Loaf mode and Toast (200 each) and a Firework yukata (500). They all go on the same kitty and
  can be mixed. Loaf mode and Toast can be just an add-on (bread paws, a toast hat) or the full change.
- **Two taps to log**: tap an activity at the top, then a time (15 min, 30 min, 1 hour, 2 hours).
  **Other length** has the rest, in 15-minute steps.
- Activities pay **per hour** or **each time**, for today, yesterday or 2 days ago. It starts with just three: Bike ride, Drawing and Reading, each 100 points ($1) an
  hour. Change them in Settings.
- **Weekly max**: what she does earns up to $10 a week (1,000 points), Monday to Sunday. After that it
  still gives **XP**, so her level keeps going up, but no more money until Monday. Treats and cash
  both come out of the same points. Bonus points you give by hand are on top. Change the max in
  Settings → Activities and points.
- A per-hour activity can have a **special** that pays more for longer **in one go**, like tickets
  at an arcade. Bike ride starts with $1 for 1 hour, $3 for 2 hours and $5 for 3 hours (100, 300
  and 500 points). In between pays the step below (1.5 hours is $1), under an hour pays a share
  (30 minutes is 50c), and past 3 hours stays $5. Two 1-hour rides are $2.
- The shop starts small. First comes a **$10 Roblox card** for 1,000 points, one full week at the weekly
  max, and what she's saving for from the start. Then five treats from a couple of days' points to three full weeks: Stay up
  30 min late (200), Ice cream trip (300), Anime keychain (500), Anime book or manga (1,100) and Giant
  kitty plushie (3,000). Add, rename, reprice or delete any of them.
- **Pictures for treats**: on a computer, drag a picture onto the Kitty shop to make a new treat
  with it, or onto a treat to change its picture. On iPad or phone, tap **Add a treat**, or 🖼️
  next to a reward in Settings. Pictures are shrunk to small thumbnails so the cafe stays fast.
- **Points for $1** sets the cash rate (100 by default, so 250 points is worth $2.50).
- **History** lists everything, each with ✕ to remove a mistake (and Undo). **So far** shows
  points earned this week and all time, spent on treats and paid out in cash.
- **Settings** has her name, the rate, the weekly max, activities, rewards, bonus or take-away points, and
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
kitty jar and bar, the treats and what she did, plus:

- **What did you do today?** She taps what she did. Up to 50 paw points a day count straight away
  (change it in Settings → Her own view, or 0 to turn it off). Anything bigger, like a 3-hour bike
  ride, shows on your phone as "Not counted yet" until you tap **Count it** in History.
- **Aim for this** on any treat picks the prize she's saving for (you can still star one too).
- **A note for you**: a sticker and a short note you write in Settings → Her own view.
- **Upgrades** for her kitty, which she gets and puts on by herself. Your page can return one if it was a mistake.
- **My wish list**, where she adds things she'd love with a picture and why.

No sign-in: the link's long random key is what lets her in, so only share it with her. **Turn off
her link** stops it at once.

Her wishes show on your page under her wish list: **Put in shop** (you set the price, and it
becomes a reward), **Seen ♡**, or ✕ to remove. She sees each wish's status.

The rules for her page are the `kidviews` part of `firestore.rules`; paste the whole file into the
Firebase console again when it changes.

## iPad, phone and computer

It's one page that fits any screen. Open https://asciikat.github.io/lkc/ and use the browser's
**Add to Home Screen** (iPad and iPhone: Share → Add to Home Screen; Android: ⋮ → Add to Home
screen; computer: the install icon in the address bar) to get a Kitty Cafe app icon.
