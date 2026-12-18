# Rook Lift

An original offline chess trainer for the browser: daily rated puzzles, computer opponents that play like people, a review of every game, and a coach that explains every move from the engine's analysis.

**Play:** https://g-zack-nguyen.github.io/rook-lift/

## First: give it a home on your device

Rook Lift keeps your progress (your ratings, your daily plan and streak, your games and their reviews) in the browser
you play it in, on that device. Before you play, give it a home of its own:

- **iPhone:** open the address in Safari, tap Share (in the newest Safari, tap the three dots first), then **Add to
  Home Screen**, and from then on play from that icon. A Safari tab and the Home Screen app keep separate progress, so
  start in the Home Screen app, and Safari can delete a tab's progress after 7 days without a visit.
- **Mac:** in Safari, choose File > **Add to Dock**, and play from the Dock.
- **Chrome or Edge on a computer:** press the **install button** at the right end of the address bar, and play from
  the app it adds.
- **Any other browser:** bookmark the address and always come back to it in that same browser. In Firefox, if it asks
  whether the page may store data in persistent storage, choose Allow.

Use the address as it is written above, with its last slash: it is the one that opens offline too.

To move your progress to another browser or device: open Settings, press **Copy save code**, then paste the code into
Settings of the other one and press **Import**. The browser you import into keeps the days you practised there and
your best streak, so moving the code back and forth never takes a day away.

## Offline and private

No account, no ads and no tracking: the game sends nothing anywhere. After the first visit it plays offline, the
computer opponents and the coach included. When a new version is out, the game shows **New version ready** with an
**Update now** button; your progress stays.

## Release notes for 1.1.0

New in this version:

- **A black and white board.** White and grey squares, and every piece drawn again, bolder, sharper and a little
  larger: white pieces pure white with a thick black outline, black pieces solid black with thin white lines. The
  squares and the pieces have no colour, so nothing pulls your eye from the game. The rest of the game keeps its calm
  colours: the marks (Best, Good, Mistake, Blunder), the arrows and the highlights laid on squares (the last move, a
  hint, a check), the buttons, the bars and the graphs.
- **The coach in numbered parts.** Beside the board (under it on a phone), every explanation now reads from the top
  down in the same ten parts, each with its number and a short heading: 1 The mark, 2 What the move does, 3 What it
  allows, 4 Threats now, 5 The best move and why, 6 Other good moves, 7 How a strong player thinks here, 8 The plan
  and the key features, 9 New words, 10 The numbers. A part with nothing to say is left out, and the numbers never
  change: 3 always tells what the move allows, on every screen. The short view keeps each part's main line, with the
  same numbers, and each point is said once. An arrow's small black square gives the number of the part that
  explains it; while you step through a line, the arrows show each move's step instead.
- **The move log in the same order.** Every log starts with **How to read this log**. Then each move has the coach's
  words as you saw them, in the same numbered parts. The engine details for checking come last: you can skip them,
  but keep them in what you send.
- **A tutorial:** seven short lessons, about 20 minutes in all, most of them on a real board where you make the moves
  yourself: A. Moving the pieces and the game's buttons, B. Reading a game: squares and moves, C. Reading the coach,
  D. How to think before each move, E. Puzzles, F. After a game: the review and the log, G. Your daily plan. Where to
  find it: right after the first run, Today offers it (you can skip it); then a Tutorial card on Today until you have
  done every lesson once, and after that a link in the same place; the last card of Settings lists every lesson.
  **How to read this**, under the coach's top line, opens the lesson on the coach, and **How to read this log**,
  beside the log buttons, opens the lesson on the log. Your progress in each lesson is saved.
- **The coach says less about material where it is not sure.** It counts what a line of moves wins ("wins a knight",
  "in the end you are a knight up") only where it is sure of the count. Where it is less sure, it says "wins material";
  where it is not sure that anything is won, it says nothing about material. When you leave a piece where the other
  side can simply take it, it still names the piece when it is sure: "Black's best answers all win a bishop." Its
  marks and best moves are as in 1.0.0, except for the moves of the next point.
- **A draw by the rules is told as a draw.** When a move ends the game in a draw by the rules (the same position for
  the third time, 50 moves each without a capture or a pawn move, or too few pieces left to give checkmate), the
  coach, the review and the move log now say so, and the move's mark counts the draw. 1.0.0 explained such a move as
  if the game went on.
- **The review's key moments are lettered** A, B, C, on their buttons and on the graph, so a number beside the coach
  always means one of its parts.

**Your progress from 1.0.0 carries over.** The first time this version starts, it keeps your ratings, your daily plan
and streak, your games and their reviews and your settings, with nothing lost (and a copy of the old save stays on
the device). Today then shows the Tutorial card in place of the offer. A save code from 1.0.0 imports into this
version, but a 1.0.0 page cannot read a save code from this version: update every device before you move a save code.

Still in the game from 1.0.0:

- **Rated puzzles:** 60,000 puzzles rated from 400 to 2,799, by theme, with hints, a 3-minute timed run, and the
  puzzles you miss coming back later. Your puzzle rating is kept on your device. The full chess engine checked every
  answer.
- **Games against the computer,** from Beginner 1 to Max. The levels in the middle play with networks that learned
  from real human games, so they play like people of that rating. Real clocks. A coached game explains every move as
  you play; a serious game gives no help until it is over, and then the review explains every move.
- **The coach:** after every move, yours and the computer's, it says what the move does, what it allows, what each
  side now threatens, and the best move and why. A full view and a short view, **What if?** for a move you want to
  try, arrows and step-through for its lines, and each chess word explained the first time you meet it.
- **A review after every game:** each move marked, the key moments, and **Retry** on your mistakes.
- **A daily plan** of 30 or 45 minutes, a streak, a weekly report and a progress page for a 6-month plan.
- **A move log:** when an explanation is not clear, **Copy this move's log**, **Copy game log** or **Copy puzzle log**
  (or save it to a file) gives the coach's exact words, the marks and the engine's lines, to paste into a message.

**How often the coach is wrong.** The coach explains each move from a short search by the chess engine inside the
game. To measure it, this version's coach explained 2,000 real positions it had never seen (1,000 from puzzles, 1,000
from real games), and each claim it made (a move called best, a mark such as Mistake or Blunder, a threat or a mate, a
plan, an evaluation, a line of moves) was checked against the full chess engine, searching much deeper. This was
measured on December 17, 2026. In 16 of the 2,000 positions (1 in 125), the full engine disagreed with at least one
of its claims: 28 of its 19,361 claims in all (about 1 in 690). Every kind of claim the test checks was counted,
including what a line of moves wins and when it says the other side has a strong answer. On the same 2,000 positions,
checked the same way, the full engine disagreed with 1.0.0's coach in 33 of them (about 1 in 60): 47 of its 19,624
claims (about 1 in 410).

**The puzzle explanations written ahead** (for 3,000 puzzles). In the last independent reading of 120 of them, each
read against the board and the full engine, 3 had one wrong sentence (a wrong reason, or a false word about the board)
and 26 had a small loose or inexact word; none showed a wrong move. Those, and every other explanation of the same
kinds that a search by code found in all 3,000, were fixed before 1.0.0 (206 explanations changed, none left out).
This version has the same explanations and shows them in the coach's numbered parts.

## These files

The finished game: 23 files in one folder, no sub-folders. A new version replaces all of them at once.
Version 1.1.0 (build 1.1.0-41fa62c209af7a0c).

- `index.html`, `game.js`, `game.css`, `sw.js`, `manifest.webmanifest`, `icon-192.png`, `icon-512.png`, `apple-touch-icon.png`: Rook Lift itself: its page, its code, its look, its offline copy and its icons. All rights reserved (`LICENSE.txt`). Inside `game.js` is chess.js, the rules of chess, under the BSD 2-Clause License (`NOTICES.txt`).
- `puzzles.js`: the puzzles: public domain (CC0 1.0).
- `coach-texts.js`: the coach's explanations written ahead: Rook Lift's own, all rights reserved.
- `stockfish-19-lite-single.js`, `stockfish-19-lite-single.wasm`: the chess engine (Stockfish.js 19.0.2), a separate free program under the GNU General Public License, version 3 (`COPYING.txt`).
- `stockfish-source-19.0.2.zip`: the chess engine's source code, as its licence asks.
- `maia-worker.js`: the network runner, a separate free program under the GNU General Public License, version 3 or later (`COPYING.txt`); a readable script, its own source code.
- `maia-1100.pb.gz`, `maia-1300.pb.gz`, `maia-1500.pb.gz`, `maia-1900.pb.gz`: the human-move networks (Maia Chess) the computer opponents play with, under the GNU General Public License, version 3 (`COPYING.txt`).
- `NOTICES.txt`: where each of these outside parts comes from, who made it, its licence and where its source code is.
- `COPYING.txt`: the GNU General Public License, version 3.
- `LICENSE.txt`: Rook Lift's own licence: all rights reserved.
- `README.md`: this page.
- `.nojekyll`: tells the host to serve every file as it is.
