# Little Kitty Cafe: start here in a new chat

Everything a new chat needs to carry on: what the app is, what was decided and why, what's built, and what
could come next. Code details are in `CLAUDE.md`, which Claude reads by itself in this repo.

## How to start the new chat

1. Open a new Claude Code session and pick the repo **asciikat/lkc**.
2. Paste this:

```text
This is Little Kitty Cafe, our kid rewards app. Read HANDOFF.md and CLAUDE.md first.
Then check which pull requests are open or merged, and tell me in a few lines what is live and what is waiting.
Don't build anything yet.
Next I want to: (write what you want here)
```

Good things to put on the last line:

- "Build the capsule machine" or any number from the list of 100 below
- "Draw numbers 3, 22 and 72 first so I can see them"
- "Change the price of Loaf mode to 300"

## What the app is

- A parent keeps it for their daughter, who is 8, plays games and loves cute anime cats and Japanese things.
- She does something good (bike ride, drawing, reading), gets points, and spends them on treats or cash.
- **Live:** https://asciikat.github.io/lkc/ (updates about a minute after a merge to `main`).
- **Her own page:** the same address with `?kid=` and her key. Make or copy the link in Settings → Her own view.
  That link is private, so never put it in this repo, which is public.

## The two kinds of points

| | Paw points | Kitty points |
|---|---|---|
| What they buy | Real treats and cash | Upgrades for her kitty |
| Worth | 100 points = $1 | Nothing in money |
| Limit | $10 a week (1,000 points) | None |
| How she gets them | Everything she does, and bonus points | The same: 1 point earned = 1 of each |

They never mix. Getting an upgrade doesn't touch her paw points, and buying a treat doesn't touch her kitty points.
Everything she earned before upgrades existed counts too.

## What was decided, and why

- **Just three activities for now:** Bike ride, Drawing, Reading.
- **$10 a week at most.** After that she still earns XP and kitty points, so there's always a reason to keep going.
- **$1 an hour.** Bike ride pays more for longer in one go: $1, $3, $5 for 1, 2, 3 hours.
- **Bigger numbers** (100 = $1, not 20), because that's more fun for a kid who plays games.
- **First reward: a $10 Roblox card** for 1,000 points, one full week. It's what she saves for from the start,
  not the giant plushie (that stays in the shop).
- **Logging takes two taps**, so the activity buttons always come before the points and the shop.
- **The kitty cafe is the top of the app.** The owner picked the cherry blossom garden drawing for it: the kitty on
  its picnic blanket, Mt Fuji, the red bridge, and a little cat-eared cafe.
- **Upgrade the kitty, don't replace it.** Everything she gets goes on the *same* kitty and can be mixed. Anything that
  changes the kitty a lot also needs a small version (a toast hat, or full toast).
- **Every surprise gives something new.** No duplicates and no real money, so it never feels like gambling.
- **Our own characters only.** No real YouTuber, Roblox or anime characters, names or logos in the art.

## What's built

**Live since pull request 8:** the three activities, the $10 weekly max, two-tap logging, bigger numbers, the Roblox
card, her own page with a wish list and notes, sharing between two grown-ups, pictures on treats, milestone parties.

**The kitty cafe, live since pull request 9:**

- The garden scene on top of both pages, with her kitty points and an **Upgrades** button.
- The first four upgrades:

| Upgrade | Kitty points | Small version | Full version |
|---|---|---|---|
| Sparkly eyes | 200 | | Big starry anime eyes |
| Loaf mode | 200 | Bread paws | Full loaf |
| Toast | 200 | Toast hat | Full toast |
| Firework yukata | 500 | | Yukata, sparkler, flowers |

- She gets and wears them herself on her page, with no approval needed since they cost nothing. The grown-ups' page
  has the same, plus **Return it** to give the points back.
- No new Firestore rules to publish.

## What could come next

Drawn already, not built (the drawings are on a private page of the owner's, "Ten kitty upgrades"): two-tailed magic
cat, taiyaki machine, capsule machine, capybara friend, squishy kitty. The cherry blossom garden became the scene.

A good order:

1. **Friends and cafe things** that stand in the scene: capybara (75), taiyaki machine (41). Around 500 to 1,500.
2. **Capsule machine** (61): kitty points for a surprise she doesn't have yet.
3. **Other places** (52 to 60) to swap the garden for. Around 1,500.
4. **A big far-off goal**, like the Cat Queen throne (100). Around 5,000.

Prices so far: small 200, medium 500, big 1,500, legendary 5,000. An hour of reading is 100.

### The 100 ideas

✅ built, ✏️ drawn.

**Kitty looks:** 1 sakura fur with petals · 2 galaxy fur with moving stars · 3 matcha fur with a cream tummy ·
4 strawberry milk fur · 5 lucky calico patches · 6 giant sparkly anime eyes ✅ · 7 one blue eye, one gold ·
8 heart eyes when she reaches a prize · 9 tiny fang smile · 10 extra fluffy mode

**Derpy kitty:** 11 tongue stuck out · 12 crossed eyes · 13 loaf mode ✅ · 14 banana suit · 15 3am zoomies ·
16 toast around the face ✅ · 17 falls off the table · 18 fish on its head · 19 wiggle, then pounce ·
20 squeezes into tiny boxes

**Japanese outfits:** 21 firework yukata ✅ · 22 kimono with a big bow · 23 sailor school uniform · 24 ninja kitty ·
25 samurai helmet · 26 festival happi coat · 27 fox mask · 28 frilly cafe apron · 29 flower hairpins ·
30 lucky cat bell collar

**Anime powers:** 31 magical transformation with spinning sparkles · 32 moon wand · 33 two-tailed magic cat ✏️ ·
34 fire, water, ice or lightning · 35 aura that grows with her level · 36 angel wings · 37 baby dragon wings ·
38 floating kitty · 39 invisible, just eyes and a smile · 40 final form

**Cafe upgrades:** 41 taiyaki machine ✏️ · 42 boba bar · 43 steamy ramen counter · 44 matcha latte art ·
45 mochi pounding · 46 sushi train · 47 giant parfait tower · 48 kitty bento maker · 49 Japanese vending machines ·
50 cozy kotatsu table

**Places:** 51 cherry blossom garden ✅ (it's the main scene, free) · 52 neon Tokyo street · 53 hot spring ·
54 rooftop with Mt Fuji · 55 treehouse cafe · 56 underwater cafe · 57 cloud castle · 58 space station ·
59 gamer room with glowing lights · 60 secret base behind a bookcase

**Surprises:** 61 capsule machine (gachapon) ✏️ · 62 mystery egg to hatch · 63 rarities, common to legendary ·
64 rare versions: gold, rainbow, frozen · 65 sticker book to fill · 66 lost suitcase to open · 67 mystery box ·
68 magic garden that grows · 69 mini obby run · 70 midnight pop-up shop

**Friends:** 71 baby kitten sidekick · 72 Shiba pup · 73 goofy tiger cub · 74 axolotl ·
75 capybara with an orange on its head ✏️ · 76 red panda · 77 ghost kitty · 78 robot cat · 79 pop star bunny ·
80 a squad of six cat besties

**Viral stuff:** 81 squishy kitty, squash it with a tap ✏️ · 82 cheap or fancy? guessing game ·
83 2000s makeover with a flip phone · 84 themed fashion runway · 85 paw nail art · 86 get ready with kitty ·
87 bag charms · 88 K-pop stage with light sticks · 89 virtual pet egg to feed · 90 shiny trading cards

**For an advanced kid:** 91 Japanese word of the day · 92 kitty's name in katakana · 93 haiku book ·
94 lucky cat colors and what they mean · 95 secret paw code to crack · 96 design her own fur ·
97 inventor lab, mix two upgrades · 98 manga story that unlocks page by page · 99 Japan map with a stamp for each city ·
100 Cat Queen throne, the grand finale

Other ideas: a weekly allowance or bonus that comes by itself.

## Rules for whoever builds next

- **Merge only when the owner says so.** Work on a branch and open a draft pull request.
- **Never write her real name, her link or anyone's email in this repo.** It's public. Tests use "Lily".
- When the owner asks to see ideas or drawings, show them and wait before building.
- If a change needs new Firestore rules, the owner has to publish them in the Firebase console *before* the merge.
- Run all four test files, and look at both pages on phone, iPad and computer sizes in light and dark.
- After a merge, everyone closes and reopens the app to get the new version.
