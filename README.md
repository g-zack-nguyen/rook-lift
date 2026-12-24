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
computer opponents and the coach included. When a new version is out, the game shows **A new version of Rook Lift is
ready. Your progress stays.** with an **Update now** button and a **Later** button; your progress stays either way.

## Release notes for 1.1.4

New in this version:

- **The pawn is a bit bigger.** It is taller than in 1.1.3, with a bigger head and a wider base. It is still the
  smallest piece on the board, and still easy to tell from the bishop. The other pieces are drawn as before.
- **In puzzles, the coach explains the other side's moves too.** Right after each move of the other side, the first
  one included, the coach explains it in the same numbered parts as the computer's moves in a coached game (the timed
  run has no coach until it ends, as before). Whatever would give your next move away waits until the puzzle is over,
  or until you press **See the solution**. Then everything shows, and the puzzle log has the other side's moves too.
- **Why the other side did not take your piece.** When the other side leaves a piece of yours that you would expect it
  to take, a box says why, in puzzles, in coached games and in the review. Sometimes the take is not allowed: "Black's
  pawn on g7 cannot take your pawn on f6. That would put Black's king in check from your queen on g4." Sometimes it is
  allowed but loses, and the box says what you would take, or how you would checkmate. Where the coach is not sure
  why, it says nothing.
- **Threats and pins in plain words.** When a move threatens checkmate on the next move, the coach says so ("Next,
  your queen on g4 wants to checkmate Black on g7."), and a box says why it would be checkmate. When a piece cannot
  move because its own king would then be in check, the coach says that too. Lesson A now says the rule: no side may
  leave its own king in check.

New in 1.1.3 (here too if you never had 1.1.3):

- **The bishop and the pawn look different.** Both are drawn again, in the same black and white style as the other
  pieces. The bishop is now taller, with a pointed top that has a deep cut in one side and a small ball on its point.
  The pawn is now short and plain: a round head with no collar, on a narrower base (since 1.1.4 a bit bigger, as
  above). It is the smallest piece on the board. The king, the queen, the rook and the knight are drawn as before.
- **Pause.** In a game with a clock, **Pause** stops both clocks, yours and the computer's, and the computer waits. A
  box covers the board and the moves are hidden, so you cannot study the position while the clocks are stopped. Offer
  a draw, Resign, Undo and Turn the board wait too. Press **Go on** when you are ready. If you close Rook Lift while
  the game is paused, it is still paused when you come back to it, after an update too.
- **Undo.** In a game against the computer, **Undo** takes back your last move and the computer's answer. Press it
  again to take back more, as far back as your first move. The clocks go back to the times they had at that point,
  and in a coached game the coach explains the position you are back at. The review shows the game as you finally
  played it and says how many moves Undo took back, and the move log lists each take-back. A new step in lesson A,
  right after the step on the game's buttons, says what Pause and Undo do.
- **Undo in a serious game makes it a practice game.** Before your first take-back in a serious game, the game asks:
  "Undo makes this a practice game: it will not count toward your game rating." Press **OK** to take the move back,
  or **Cancel** to go on with the game as it is. A practice game still has its review, and your daily plan still
  marks its game as done, but the game does not count toward your game rating.

New in 1.1.2 (here too if you never had 1.1.2):

- **Clear words everywhere.** Every sentence of the coach, the tutorial and the screens was read again and, where it
  was unclear, written again so that it says who does what, and where. Lesson D's "Each one is put back." now says
  "The board then puts your piece back where it was, so you can look for more." The tutorial and the coach's four
  questions use a chess word only once the tutorial has taught it, and a new step in lesson C says what "winning", "a
  little better" and "about equal" mean.
- **Every result comes with its how.** When the coach says a side is winning, a piece can be taken for free, or a
  move stops a checkmate, it also says how ("None of your pieces can take back on d4."). Where it is not sure how,
  it leaves the result out, but a checkmate against you is still named: "Black can checkmate you, but the coach is not
  sure how."
- **Checkmate explained.** A checkmate is told move by move ("Then Black's bishop on c5 goes to e3, check." "Then
  your rook must go from d1 to d2." "Then Black's queen goes from a2 to b1, checkmate."), then a box, **Why is it
  checkmate?**, says what protects the checking piece, which squares next to the king are closed and by which piece,
  and what is in the way. **See it on the board** plays the moves, and at the checkmate red corners show the squares
  the king cannot use. A longer checkmate is told by how many moves it takes and its first move. Play's result, a
  stalemate and the move log say why in the same way.
- **Which side you play, on every board.** "You play White" or "You play Black" stands by the board on Play,
  Puzzles, the review and the coach (What if? too), and on every tutorial step that uses the board; each lesson says
  it at its start, and a new step in lesson A shows the board turned for Black.
- **A better move always comes with its reason.** After a Mistake or a Blunder, the better move comes with why: how
  it wins or stops a checkmate, what it stops Black from taking, or what it keeps. "It is the best move the coach
  found." is gone: where no reason is sure, the better move is left out. When the coach cannot say why your move was
  a mistake, it says so: "The coach is sure of this, but not sure why."
- **Buttons that say what they do:** Turn the board (it was Flip board), Let the game pick (your side; it was
  Either), Play again (same computer and clock), New game (pick again), Retry your next mistake, and the middle levels
  Player 1100 to Player 1900. Today and Progress say their numbers in whole sentences.

New in 1.1.1 (here too if you never had 1.1.1):

- **The coach in plain words.** Every explanation now starts with four questions, always in this order and with these
  numbers: 1 Was it a good move? 2 What did your move do? 3 What can Black do now? 4 What was better, and why? (On the
  computer's move, part 4 asks what you can do now, and waits behind **Show me** so you can look first.) Each answer
  is a few short sentences in everyday words. The coach says each move in words ("your knight from g1 to e2"), and the
  top line says "Move 5" for your fifth move. The harder parts wait under **More**, closed until you open it: 5 Other
  good moves, 6 How a strong player thinks, 7 The plan and the key features, 8 New words, 9 The numbers (every win
  chance and evaluation is there, and only there).
- **The mark in sight.** The mark's sign and word stand large at the top of part 1 (^ Best, a dot for Good, ? Mistake,
  ?? Blunder), and the same sign stands on the piece that moved, on the board.
- **No numbers on the arrows.** A row above the parts says in words what each arrow on the board shows (Your move,
  What Black can do, A better move, and so on). Press the heading of a part with arrows to see only its arrows; press
  it again to see them all. **See it on the board**, in the part that names a line of moves, plays it one move at a
  time.
- **A better move comes with its reason** ("After that move, Black cannot take anything for free."; since 1.1.2
  always, as above). Where the coach names no one better move, part 4 says what not to give away ("Better: a
  move that does not give Black your queen for free."), or is left out.
- **The move log reads the same:** each move's four questions word for word as you saw them, then the parts of More;
  the engine details for checking come last.
- **Lesson C, Reading the coach, is written again** for the four questions, and a thin bar shows how far you are in
  a lesson, so no step number stands beside the coach's part numbers.
- **Castling: press your king, then the rook.** When castling is allowed, pressing your king shows its own sign, two
  curved arrows, on the rook and on the square two steps over. Press the rook, or that square, and the king and the
  rook slide over together. You can also drag the king onto the rook. Press your king again to put it down.

New in 1.1.0 (here too if you never had 1.1.0):

- **A black and white board.** White and grey squares, and every piece drawn again, bolder, sharper and a little
  larger: white pieces pure white with a thick black outline, black pieces solid black with thin white lines. The
  squares and the pieces have no colour, so nothing pulls your eye from the game. The rest of the game keeps its calm
  colours: the marks (Best, Good, Mistake, Blunder), the arrows and the highlights laid on squares (the last move, a
  hint, a check), the buttons, the bars and the graphs.
- **The coach's parts in one order,** each with its number and heading, the same on every screen, in both views and in
  the move log (since 1.1.1: the four questions, then More). Every log starts with **How to read this log**;
  the engine details for checking come last: you can skip them, but keep them in what you send.
- **A tutorial:** seven short lessons, about 20 minutes in all, most of them on a real board where you make the moves
  yourself: A. Moving the pieces and the game's buttons, B. Reading a game: squares and moves, C. Reading the coach,
  D. How to think before each move, E. Puzzles, F. After a game: the review and the log, G. Your daily plan. Where to
  find it: right after the first run, Today offers it (you can skip it); then a Tutorial card on Today until you have
  done every lesson once, and after that a link in the same place; the last card of Settings lists every lesson. **How
  to read this**, under the coach's top line, opens the lesson on the coach, and **How to read this log**, beside the
  log buttons, opens the lesson on the log. Your progress in each lesson is saved.
- **The coach says less about material where it is not sure.** It counts what a line of moves wins ("wins a knight")
  only where it is sure of the count; where it is less sure, it says "wins material", or nothing.
- **A draw by the rules is told as a draw.** When a move ends the game in a draw by the rules (the same position for
  the third time, 50 moves each without a capture or a pawn move, or too few pieces left to give checkmate), the
  coach, the review and the move log say so, and the move's mark counts the draw. 1.0.0 explained such a move as if
  the game went on.
- **The review's key moments are lettered** A, B, C, on their buttons and on the graph, so a number beside the coach
  always means one of its parts.

**Your progress carries over,** from 1.0.0, 1.1.0, 1.1.1, 1.1.2 and 1.1.3. The first time this version starts, it
keeps your ratings, your daily plan and streak, your games and their reviews, your settings and your lessons, with
nothing lost (from 1.0.0, a copy of the old save stays on the device too, and Today shows the Tutorial card in place
of the offer). If you had begun lesson A or lesson C and not finished it, it starts again from its first step (each
got a new step in 1.1.2, and lesson A one more in 1.1.3). A save code from 1.0.0, 1.1.0, 1.1.1, 1.1.2 or 1.1.3 imports
into this version, but a 1.0.0 page cannot read a save code from this version: update every device before you move a
save code.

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
plan, an evaluation, a line of moves, and each fact of the plain sentences, such as "Black's knight on c6 can take
your pawn on d4 for free." or "Your rook keeps Black's king off d7 and f8.") was checked against the full chess
engine, searching much deeper, or, for what stands on the board, against the rules of chess. This was measured on
December 24, 2026. In 19 of the 2,000 positions (about 1 in 100), the full engine disagreed with at least one of its
claims: 49 of its 47,333 claims in all (about 1 in 960). Every kind of claim the test checks was counted, including
what a line of moves wins, when it says the other side has a strong answer, each fact behind a checkmate, why the
other side did not take your piece, and every sentence under More and in the move log. On the same 2,000 positions,
1.1.3's coach was also wrong in 19 (about 1 in 100), with 49 of its 45,753 claims (about 1 in 930): this version has
more claims to check, because it now says more (why the other side did not take your piece, threats of checkmate, and
pins), and it is wrong in as many positions, with as many wrong claims.

**The puzzle explanations written ahead** (for 3,000 puzzles). In the last independent reading of 120 of them, each
read against the board and the full engine, 3 had one wrong sentence (a wrong reason, or a false word about the board)
and 26 had a small loose or inexact word; none showed a wrong move. Those, and every other explanation of the same
kinds that a search by code found in all 3,000, were fixed before 1.0.0 (206 explanations changed, none left out).
This version has the same explanations and shows them in the coach's numbered parts, with their moves in words.

## These files

The finished game: 23 files in one folder, no sub-folders. A new version replaces all of them at once.
Version 1.1.4 (build 1.1.4-f6ab320064a22f6f).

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
