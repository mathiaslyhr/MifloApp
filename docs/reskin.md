# The reskin

Everything visual was taken out of the app on this branch. The players, the
data, the game engines, the rooms, the friends and the notifications are
untouched. The new look is built on top, one page at a time.

## The look

Copied from mathiaslyhr.dk. Only the brand colour differs: purple, not orange.

- **Colour** (`src/theme/colors.ts`): purple means "press me", "on or working"
  or "data". Everything else is grey. One purple button per screen.
- **Dark and light**: dark is the default. Settings has Dark, Light and System.
- **Type** (`src/theme/typography.ts`): Funnel Sans, three weights. Use
  `<Text variant>`, never a raw size or hex. Numbers are always tabular.
- **Shape**: anything you can press is fully round. Cards use a superellipse
  (`curve`) and a one pixel line around them.
- **Motion** (`src/theme/motion.ts`): RN's `Animated` on the native driver, no
  animation library. Things give a little when pressed, glide, arrive softly and
  count, as on mathiaslyhr.dk. Everything respects
  Reduce Motion.
- **Pressing** (`PressableScale`): everything you press gets smaller and a little darker
  under the finger and springs back, as on Apple's own buttons. Never a colour shift alone.
- **Icons** work together with their word. The question is not what the icon shows,
  but what it says about the word: a rocket alone means nothing here, but next to
  "Play" it says you get going fast. So the nav bar always shows the words, and a
  new icon is picked for its word, not for being the usual one.
- **Words**: English, in `src/core/i18n/en.json` with its twin in `da.json`.
- **Size**: made for a 393 pt wide iPhone with a Dynamic Island. `Screen` keeps
  content clear of the island and the home bar.

- **Logo** (`Mark`): the round m from before the reskin, with the purple ball as its
  full stop. Only the ball has the gradient. Not on any page: only in the app icon (light and dark)
  and on the launch screen (`npm run icons`).

## The parts so far

**Every page is a `Screen`**, which always scrolls and refreshes when you pull down.
There is **no bar at the top and no edge**: the page runs on under the clock and fades out
softly there (`ClockFade`). The arrow floats and stays, the title in the middle of the page
goes up with what you scroll. Give it `top` (the `Header`), `foot` (the button) and the rest inside. `onRefresh` adds
what the page itself should fetch to what the whole app does (`src/core/refresh.ts`).
The header is part of what you pull,
so the spinner comes out at the very top, under the island. An empty page can be pulled too. Never put a `ScrollView` in a page yourself.

`src/core/ui`: `Header` (the title in the middle, and the arrow back on every
page that is not a tab), `Text`, `Button`, `IconButton`, `Segments`, `Gradient`, `PressableScale`, toasts.
The arrow back sits in the same spot on every page (`Header`). A game that is over
has no arrow (`<Header over>`): a purple `Done` at the bottom leads back instead.

`Card`, `Face` (photo or first letter), `Arrive` (fades in, one after the other) and
`Count` (a number that counts).

**The card** is what pages are built from: a heading, a few calm `Row`s with the
answer to the right, a `Rule` between the parts and one button at the bottom. `Tag`
says who, `Meter` is a share with its number on the end. Made after the Vatzilla
cards on mathiaslyhr.dk. The switch (`Segments`) on Home stands above the card.

To show results: `Form` (last games as W, D, L), `Shootout` (penalties: in, missed,
still to come) and `SplitBar` (two sides of one whole).

**Loading** (`BootSplash`): the ball draws the m in one line, drops off the last leg
and lands as its full stop. The page fades in behind it.

**Nav bar** (`TabBar`, `src/screens/TabsScreen.tsx`): Home (a pitch: your home
ground), Play
(a rocket) and Profile. Home is one switch:
Start and Join, each with one line that says what it does. Nobody joins before pressing Join.
In the corner is only the bell, with a purple number that jumps out when something is new
(`Badge`). It opens `NotificationsScreen`: invites and friend requests. Play is still empty. Profile holds dark and light.

**Words**: say game, code, friends. No football talk (kick-off, match, line-up) in the
text; the pitch in the lobby is enough.

**A game** goes the same way for everyone: Home → lobby → match. `LobbyScreen` is
one page for the host and the guests: the code, and everyone on a pitch in a 4-3-3
(`Lineup`). The host is the captain (a C, the only badge). Free spots are dashed with
their position; tap one and you move there. You are the number you joined as, the
host is 1, and number twelve and on sit on the bench below. Above the pitch the page
has one line: the code (tap it to share; the lock is
open until a game is on) and how many joined. "Pick a game" is a wide button at the bottom. The host
picks the game (`GamePickerScreen`, `startGame`); everyone else waits for captain.
Spots live in the channel's presence (`subscribeSpots`, `useLineup`), not in the
database. The page stays under the match and follows the room, so the host starting
or ending it moves every phone. A wrong code stays in the boxes: tap a letter to
change it. A link fills the boxes (`JoinScreen`), and you press Join.
Without a profile you first pick a name (`NameScreen`). `MatchScreen` holds the
place of the games that are not drawn yet.

**Hattrick** (`HattrickScreen`): what may stand on a board is listed in
`src/games/hattrick/axes.ts`: clubs from the five big leagues, the rest of the world and big
names that have dropped down, like Leicester (two per board at most), nations with enough known players, World Cup, Champions League and
Europa League, shirt numbers and teammates. No domestic cups or league titles. Every box has three
known answers (`isKnown`), and all the other players still count. Boards are a notch hard on
purpose (`isWellBalanced`): of the nine boxes, four to six have at most one answer nearly
everybody knows (`isFamous`), and one to three have none. The next board has none of the same
six, and trophies are on four boards of ten. `grid.ts` picks the board, `engine.ts` has the turns. If someone's
phone goes quiet, the host's phone passes the turn for them.

One point per right answer and three more for winning the board (`WIN_POINTS`), with three in
a row or, after a tie, with the most right answers. Points are worked out from the board
(`matchScores`), so an agreed tie on the server counts too. `stats` on the state holds right,
wrong and thinking time for the match stats under the grid.

Calm is the rule here: a name stands in one place, and colour is only used where it says
something. Every player has one colour (`playerColors`, painted with `usePlayerLook`): the first
white, or black in light mode, the second pink. It is on their boxes, in the time bar and as a
dot by their name, nowhere else. Green is right, red wrong, orange look here, blue just so you
know. The clock glides from plain to orange to red.

The header has one line with what the game has to say. Under it the scoreboard (`Standing`):
each player's name, guesses and points, with the ones who wait dimmed. Only whoever is on turn
has a dashed ring, for the next guess. `LOOK` in `HattrickScreen` switches
to the other idea, `MatchHeader`: the score in the header and the guessed names where goalscorers
usually stand. One of the two goes when it is decided. While someone else has a box open you see which
(`useLooking`, live between the phones, never saved, never what they type). Toasts are only for
the network and for players who come and go. Names stand on two lines and never break inside a
word (`NameLines`). Searching (`playerSearch.ts`) counts first names and surnames the same,
forgives small slips, and says nothing about who is famous.

What you can do at the bottom of a page floats like the nav bar: `FloatBar` in the `foot` of a
`Screen`.

Each finished board is saved per player with its own numbers (`boardStats`: right, wrong,
turns, ms, points) in `game_results.stats`. **This needs `supabase/migrations/0053_result_stats.sql`
run in the Supabase SQL editor.** Until then everything works, but the numbers are not kept.
`fetchMyResults` + `totalsByGame` give your own per game, `fetchDuels` + `addStats` you against
one friend. No page shows them yet.

`src/core/stats/rival.ts` knows how it stands against the friend you played last.
Only games with two players count. Not shown yet: it does not belong on Home.

`src/core/navigation/RootNavigator.tsx` lists the pages that are still blank.
Take a route off that list when its screen is built.

## Where the old screens' logic went

Moved out of the old screens, ready to use:

| What | Where |
| --- | --- |
| List of games, player counts | `src/games/catalog.ts` |
| Invite a friend to a party | `src/core/social/inviteToParty.ts` |
| Send a friend request | `src/core/social/useSendFriendRequest.ts` |
| Save a favourite club or nation | `src/core/social/saveFavorite.ts` |
| A friend's day, streak, last active | `src/core/social/friendDay.ts` |
| Leaderboard summary, fan group art | `src/core/social/leaderboardSummary.ts`, `bkDisplay.ts` |
| "5m ago" on an invite | `src/core/notifications/relativeTime.ts` |
| Day names in the history | `src/core/daily/dayLabel.ts` |
| Ranked: who won and why | `src/games/ranked-hattrick/result.ts` |
| Name lists, chess clock | `src/games/shared/format.ts` |
| Scout cells, Teamsheet tokens, portraits | `src/games/scout/cells.ts`, `src/games/teamsheet/tokenName.ts`, `src/games/hattrick/playerImage.ts` |

Some wiring cannot be lifted out of a screen: effects, subscriptions, what
happens when someone leaves. Read it in the old version when you build the new
page. Commit `71bbf50` is the last one with the old screens, for example:

```bash
git show 71bbf50:src/screens/LobbyScreen.tsx
```

| New page | Read |
| --- | --- |
| First launch | `src/screens/onboarding/` |
| Invite friends from the lobby | `src/screens/lobby/` |
| Hattrick on one phone, computer | `src/screens/HattrickLocalScreen.tsx`, `HattrickBotScreen.tsx` |
| Ranked | `src/screens/RankedSearchScreen.tsx`, `RankedHattrickScreen.tsx` |
| Search for a player | `src/games/shared/SearchScreen.tsx` |
| Friends, profile | `src/screens/profile/`, `src/screens/social/` |
| Language, haptics, reminder | `src/screens/menu/SettingsScreen.tsx` |

## Before this can replace the live app

- `src/screens/demoBench.ts` puts made-up people on an empty bench. Delete it and its
  use in `LobbyScreen`.
- Red Card, Offside and Cult Hero have no page yet.
- Settings is missing language, haptics, the daily reminder and delete profile.
