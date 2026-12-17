// The network runner (GPL-3.0-or-later, its own program): plays the human-move networks (Maia, in Leela Chess Zero's file format) in a worker. It reads a network file, turns a position and its history into lc0's 112 input planes, runs the network and answers the odds of every legal move.
// Date: 2026-12-13
/*
 * Rook Lift's network runner: a modified version of parts of Leela Chess Zero (lc0).
 * Copyright (C) 2018-2019 The LCZero Authors
 *   (the notice of lc0's encoder.cc, board.cc, network_legacy.cc and fastmath.h; the other lc0 files translated here
 *   say "Copyright (C) 2018", "2019", "2018-2023" and "2024 The LCZero Authors")
 *
 * This program is free software: you can redistribute it and/or modify it under the terms of the GNU General Public
 * License as published by the Free Software Foundation, either version 3 of the License, or (at your option) any
 * later version.
 *
 * This program is distributed in the hope that it will be useful, but WITHOUT ANY WARRANTY; without even the implied
 * warranty of MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE. See the GNU General Public License for more details.
 *
 * You should have received a copy of the GNU General Public License along with this program (COPYING.txt in the
 * published folder). If not, see <https://www.gnu.org/licenses/>.
 *
 * Modified 2026-12-13 (GPLv3 section 5(a)): this is not the original lc0 but a JavaScript translation, written for
 * Rook Lift on 2026-12-13, of the parts of lc0 (https://github.com/LeelaChessZero/lc0, commit
 * 33195d50e90e78d1cf8e4e6587d9bf39d1a1a5d0 of 2026-12-10) that read a network and run it once on one position:
 * proto/net.proto (the file format), src/neural/loader.cc (its checks), src/utils/weights_adapter.cc (the stored
 * numbers), src/neural/network_legacy.cc (batch norm folded into the convolutions), src/neural/encoder.cc (the 112
 * input planes, the 1858 move names and move indices), src/chess/position.cc and src/chess/board.cc (repetitions and
 * the en passant flag), src/neural/tables/policy_map.h (the policy map, computed here the way lczero-training's
 * tf/lc0_az_policy_map.py makes it), src/neural/backends/blas/network_blas.cc and se_unit.cc (the residual tower,
 * the squeeze-excitation units, the convolutional policy head) and src/neural/wrapper.cc with src/utils/fastmath.h
 * (the softmax over the legal moves, with lc0's fast exp). The move generator, the message protocol and the file
 * loading are new code of this file. lc0's additional permission under GPLv3 section 7 (for linking with certain GPU
 * libraries) is removed from this copy, as section 7 allows; nothing here links with them.
 *
 * A worker script, not a page script: no window, so no RL namespace. Its client is js/play/maia.js; the game and
 * this file talk only by the messages below (a position in, move odds out), so they stay separate programs.
 *
 * Messages (each answered once, one at a time, in the order they came):
 *   in  { type: 'load', id, url }  url: a network file (.pb.gz, lc0's format), relative to this file:
 *         '../vendor/maia/maia-1500.pb.gz' in the source tree, 'maia-1500.pb.gz' in the flat Pages folder.
 *   out { type: 'load', id, ok: true, url (absolute), net: { blocks, filters, se, params, bytes, steps }, ms }
 *   in  { type: 'moves', id, fen, history, url }  (type may be left out when fen is given)
 *         fen: the position to move in, as chess.js writes it. history: the earlier positions of the game as FENs,
 *         oldest first, without fen itself (the network sees the last 7 of them; for its repetition marks the runner
 *         looks back to the last capture or pawn move, so the simplest is to send every earlier position of the
 *         game, and at least the last 7). url: which network (loaded first if needed; default: the last one that
 *         loaded).
 *   out { type: 'moves', id, ok: true, url, fen, moves: [{ uci, p }], ms }: every legal move once, most likely first,
 *         p summing to 1 (lc0's own numbers: softmax over the legal moves' scores at temperature 1 with lc0's fast
 *         exp, which is within 0.3% of exp); moves is [] when the side to move has no legal move. ms: the time of
 *         the network's run, not of the load.
 *   in  { type: 'probe', url } -> { type: 'probe', ok, url, status, contentType, contentEncoding, fetched, gzip,
 *         unpacked, ms }: fetches and unpacks one network file (a check of how the host serves it).
 *   Any failure: { type, id, ok: false, url, error } (a bad FEN, a history that does not alternate sides, a network
 *   file that cannot be fetched or read, or one of another kind than 112 classical input planes, residual blocks
 *   (with or without squeeze-excitation), ReLU and a convolutional policy head).
 * The network files are gzip files (served as application/gzip with no Content-Encoding);
 * when a host unpacks them on the way, the bytes do not start with 1f 8b and are taken as they are.
 * Speed (a 6-block, 64-filter network on a desktop computer): about 18 ms a position in
 * Node 22 and Chromium, 14 ms in WebKit, 23 ms in Firefox; the network loads in 60 to 160 ms. Every buffer is made
 * when a network loads, so a move allocates nothing in the network's loops.
 * Node (the tests): require() this file for { loadFile(path) (zlib instead of fetch and DecompressionStream),
 * parseNet(bytes), evaluate(net, fen, history), positions(fen, history), encode(list), legalMoves(position),
 * readFen(fen), moveIndex(move, black), MOVES (the 1858 move names), POLICY_MAP (73 x 64 -> move), fastExp, logits }.
 */
(function () {
  'use strict';

  const VERSION = 'rook-lift maia-worker 1.0 (lc0 33195d5 translated, 2026-12-13)';

  // ======================================================================================================
  // 1. The move names and the policy map (lc0 encoder.cc kMoveStrs and kPackedIdxToNNIdx, policy_map.h)
  // ======================================================================================================
  // Squares: 0 = a1, 1 = b1, ... 63 = h8 (lc0's order). A move is named from the side to move's view: Black's
  // moves are mirrored (rank r -> 9 - r), castling is "king takes own rook" (e1h1, e1a1), a knight promotion is the
  // plain move and the other promotions add q, r or b.
  const FILES = 'abcdefgh';
  function sqName(s) { return FILES[s & 7] + String((s >> 3) + 1); }
  function sqOf(name) {
    const f = name.charCodeAt(0) - 97, r = name.charCodeAt(1) - 49;
    return (f >= 0 && f < 8 && r >= 0 && r < 8) ? r * 8 + f : -1;
  }
  const PROMO_CODE = { '': 0, n: 0, q: 1, r: 2, b: 3 };   // lc0: knight 0 (packs as the plain move), queen 1, rook 2, bishop 3

  /** lc0's 1858 move names in its order: every queen-line and knight move by from-square then to-square, then the
   *  promotions from rank 7 (files left to right, then q, r, b). */
  function makeMoveNames() {
    const names = [];
    for (let from = 0; from < 64; from++) {
      for (let to = 0; to < 64; to++) {
        if (to === from) continue;
        const df = Math.abs((to & 7) - (from & 7)), dr = Math.abs((to >> 3) - (from >> 3));
        if (df === 0 || dr === 0 || df === dr || (df === 1 && dr === 2) || (df === 2 && dr === 1)) names.push(sqName(from) + sqName(to));
      }
    }
    for (let f = 0; f < 8; f++) {
      for (let t = f - 1; t <= f + 1; t++) {
        if (t < 0 || t > 7) continue;
        for (const p of 'qrb') names.push(FILES[f] + '7' + FILES[t] + '8' + p);
      }
    }
    return names;
  }
  const MOVES = makeMoveNames();
  /** (promotion code * 4096 + from * 64 + to) -> move index, or -1 */
  const INDEX = new Int16Array(4 * 4096).fill(-1);
  MOVES.forEach((m, i) => { INDEX[PROMO_CODE[m.slice(4)] * 4096 + sqOf(m.slice(0, 2)) * 64 + sqOf(m.slice(2, 4))] = i; });

  /** The convolutional policy's 73 planes x 64 from-squares -> move index or -1 (lc0's kConvPolicyMap): 56 planes of
   *  queen-line moves (8 directions N, NE, E, SE, S, SW, W, NW, each 1 to 7 squares), 8 of knight moves, then 9 of
   *  promotions from rank 7 (to the upper left, straight, upper right; each r, b, q). The queen-line plane of a pawn
   *  reaching rank 8 is lc0's knight promotion (the plain move). */
  function makePolicyMap() {
    const map = new Int16Array(73 * 64).fill(-1);
    const at = (promo, from, f, r) => (f >= 0 && f < 8 && r >= 0 && r < 8) ? INDEX[promo * 4096 + from * 64 + r * 8 + f] : -1;
    const QUEEN = [[0, 1], [1, 1], [1, 0], [1, -1], [0, -1], [-1, -1], [-1, 0], [-1, 1]];
    const KNIGHT = [[1, 2], [2, 1], [2, -1], [1, -2], [-1, -2], [-2, -1], [-2, 1], [-1, 2]];
    let plane = 0;
    for (const [df, dr] of QUEEN) {
      for (let n = 1; n <= 7; n++, plane++) {
        for (let s = 0; s < 64; s++) map[plane * 64 + s] = at(0, s, (s & 7) + df * n, (s >> 3) + dr * n);
      }
    }
    for (const [df, dr] of KNIGHT) {
      for (let s = 0; s < 64; s++) map[plane * 64 + s] = at(0, s, (s & 7) + df, (s >> 3) + dr);
      plane++;
    }
    for (const df of [-1, 0, 1]) {
      for (const promo of [2, 3, 1]) {
        for (let s = 48; s < 56; s++) map[plane * 64 + s] = at(promo, s, (s & 7) + df, 7);
        plane++;
      }
    }
    return map;
  }
  const POLICY_MAP = makePolicyMap();
  /** move index -> its slot in the policy planes (plane * 64 + square) */
  const SLOT = new Int16Array(MOVES.length).fill(-1);
  POLICY_MAP.forEach((j, i) => { if (j >= 0) SLOT[j] = i; });

  /** lc0's index of a move { from, to, promo: '' | 'q' | 'r' | 'b' | 'n', castle: '' | 'K' | 'Q' } for the side to
   *  move (black: mirrored). Castling is the king taking its own rook. */
  function moveIndex(m, black) {
    let from = m.from, to = m.to;
    if (m.castle) to = (from & 56) + (m.castle === 'K' ? 7 : 0);
    if (black) { from ^= 56; to ^= 56; }
    return INDEX[PROMO_CODE[m.promo || ''] * 4096 + from * 64 + to];
  }

  // ======================================================================================================
  // 2. Positions: reading a FEN, the legal moves (our own code; the rules are those of chess.js and lc0)
  // ======================================================================================================
  // Board: Int8Array(64), 0 empty, 1..6 white pawn, knight, bishop, rook, queen, king; 9..14 the same for black.
  const PAWN = 1, KNIGHT = 2, BISHOP = 3, ROOK = 4, QUEEN = 5, KING = 6, BLACK = 8;
  const CODE = { P: 1, N: 2, B: 3, R: 4, Q: 5, K: 6, p: 9, n: 10, b: 11, r: 12, q: 13, k: 14 };
  const START = (function () {
    const b = new Int8Array(64);
    [ROOK, KNIGHT, BISHOP, QUEEN, KING, BISHOP, KNIGHT, ROOK].forEach((t, f) => { b[f] = t; b[56 + f] = t + BLACK; b[8 + f] = PAWN; b[48 + f] = PAWN + BLACK; });
    return b;
  })();

  // the squares a knight or a king reaches from each square, and the rays of the 8 directions (rook-like first)
  const KNIGHT_TO = [], KING_TO = [], RAYS = [];
  const DIRS = [[0, 1], [1, 0], [0, -1], [-1, 0], [1, 1], [1, -1], [-1, -1], [-1, 1]];
  (function () {
    for (let d = 0; d < 8; d++) RAYS.push([]);
    for (let s = 0; s < 64; s++) {
      const f = s & 7, r = s >> 3, kn = [], kg = [];
      for (const [df, dr] of [[1, 2], [2, 1], [2, -1], [1, -2], [-1, -2], [-2, -1], [-2, 1], [-1, 2]]) {
        if (f + df >= 0 && f + df < 8 && r + dr >= 0 && r + dr < 8) kn.push((r + dr) * 8 + f + df);
      }
      for (let d = 0; d < 8; d++) {
        const [df, dr] = DIRS[d], ray = [];
        for (let n = 1; f + df * n >= 0 && f + df * n < 8 && r + dr * n >= 0 && r + dr * n < 8; n++) ray.push((r + dr * n) * 8 + f + df * n);
        RAYS[d].push(ray);
        if (ray.length) kg.push(ray[0]);
      }
      KNIGHT_TO.push(kn);
      KING_TO.push(kg);
    }
  })();

  /**
   * A FEN -> { board, black, castle: { K, Q, k, q }, ep (square or -1), half, full, fen }. Throws on a FEN that is
   * not a position (as chess.js would refuse it). Like chess.js it drops a castling right whose king or rook is not
   * on its first square, and an en passant square with no pawn that has just moved two squares past it.
   */
  function readFen(fen) {
    if (typeof fen !== 'string') throw new Error('bad position: a FEN must be text, not ' + typeof fen);
    const parts = fen.trim().split(/\s+/);
    const bad = (why) => new Error('bad position (' + why + '): ' + fen);
    if (parts.length < 4 || parts.length > 6) throw bad('a FEN has 4 to 6 fields');
    const rows = parts[0].split('/');
    if (rows.length !== 8) throw bad('8 ranks');
    const board = new Int8Array(64);
    let wk = 0, bk = 0;
    for (let i = 0; i < 8; i++) {
      const r = 7 - i;
      let f = 0;
      for (const ch of rows[i]) {
        if (ch >= '1' && ch <= '8') { f += ch.charCodeAt(0) - 48; continue; }
        const c = CODE[ch];
        if (!c || f > 7) throw bad('rank ' + (r + 1));
        if ((c & 7) === PAWN && (r === 0 || r === 7)) throw bad('a pawn on rank ' + (r + 1));
        if (c === KING) wk++;
        if (c === KING + BLACK) bk++;
        board[r * 8 + f] = c;
        f++;
      }
      if (f !== 8) throw bad('rank ' + (r + 1) + ' has ' + f + ' squares');
    }
    if (wk !== 1 || bk !== 1) throw bad('one king each');
    if (parts[1] !== 'w' && parts[1] !== 'b') throw bad('side to move');
    const black = parts[1] === 'b';
    if (!/^(-|K?Q?k?q?)$/.test(parts[2]) || !parts[2]) throw bad('castling');
    const castle = {
      K: parts[2].includes('K') && board[4] === KING && board[7] === ROOK,
      Q: parts[2].includes('Q') && board[4] === KING && board[0] === ROOK,
      k: parts[2].includes('k') && board[60] === KING + BLACK && board[63] === ROOK + BLACK,
      q: parts[2].includes('q') && board[60] === KING + BLACK && board[56] === ROOK + BLACK,
    };
    let ep = -1;
    if (parts[3] !== '-') {
      const s = /^[a-h][36]$/.test(parts[3]) ? sqOf(parts[3]) : -1;
      if (s < 0) throw bad('en passant square');
      // the pawn that just moved two squares: black's on rank 5 when White moves, white's on rank 4 when Black does
      const ok = black ? ((s >> 3) === 2 && board[s] === 0 && board[s - 8] === 0 && board[s + 8] === PAWN)
        : ((s >> 3) === 5 && board[s] === 0 && board[s + 8] === 0 && board[s - 8] === PAWN + BLACK);
      if (ok) ep = s;
    }
    const half = parts[4] === undefined ? 0 : (/^\d+$/.test(parts[4]) ? +parts[4] : NaN);
    const full = parts[5] === undefined ? 1 : (/^\d+$/.test(parts[5]) ? +parts[5] : NaN);
    if (!Number.isFinite(half) || !Number.isFinite(full)) throw bad('move counters');
    return { board, black, castle, ep, half, full, fen };
  }

  /** is square sq attacked by a piece of colour them (0 white, 8 black) on board bd? */
  function attacked(bd, sq, them) {
    const f = sq & 7;
    if (them === 0) {
      if (sq >= 8) { if (f > 0 && bd[sq - 9] === PAWN) return true; if (f < 7 && bd[sq - 7] === PAWN) return true; }
    } else if (sq < 56) {
      if (f > 0 && bd[sq + 7] === PAWN + BLACK) return true;
      if (f < 7 && bd[sq + 9] === PAWN + BLACK) return true;
    }
    const kn = KNIGHT_TO[sq], kg = KING_TO[sq];
    for (let i = 0; i < kn.length; i++) if (bd[kn[i]] === KNIGHT + them) return true;
    for (let i = 0; i < kg.length; i++) if (bd[kg[i]] === KING + them) return true;
    const queen = QUEEN + them;
    for (let d = 0; d < 8; d++) {
      const ray = RAYS[d][sq], line = (d < 4 ? ROOK : BISHOP) + them;
      for (let i = 0; i < ray.length; i++) {
        const c = bd[ray[i]];
        if (c === 0) continue;
        if (c === queen || c === line) return true;
        break;
      }
    }
    return false;
  }

  const SCRATCH = new Int8Array(64);
  /** every legal move of the side to move: [{ from, to, promo: '' | 'q' | 'r' | 'b' | 'n', castle: '' | 'K' | 'Q',
   *  uci, nn (lc0's move index) }]. Castling is written the usual way (e1g1), as chess.js and the UCI protocol do. */
  function legalMoves(pos) {
    const bd = pos.board, us = pos.black ? BLACK : 0, them = BLACK - us, out = [];
    let ksq = -1;
    for (let s = 0; s < 64; s++) if (bd[s] === KING + us) { ksq = s; break; }
    const add = (from, to, promo, castle) => {
      const m = { from, to, promo, castle, uci: sqName(from) + sqName(to) + promo, nn: -1 };
      m.nn = moveIndex(m, pos.black);
      out.push(m);
    };
    const tryMove = (from, to, promo, epCapture) => {
      SCRATCH.set(bd);
      SCRATCH[to] = promo ? CODE[us ? promo : promo.toUpperCase()] : bd[from];
      SCRATCH[from] = 0;
      if (epCapture) SCRATCH[us ? to + 8 : to - 8] = 0;
      if (attacked(SCRATCH, from === ksq ? to : ksq, them)) return;
      add(from, to, promo, '');
    };
    const pawnTo = (from, to) => {
      if ((to >> 3) === (us ? 0 : 7)) { for (const p of 'qrbn') tryMove(from, to, p, false); } else tryMove(from, to, '', false);
    };
    for (let s = 0; s < 64; s++) {
      const c = bd[s];
      if (c === 0 || (c & BLACK) !== us) continue;
      const t = c & 7;
      if (t === PAWN) {
        const fwd = us ? -8 : 8, one = s + fwd;
        if (bd[one] === 0) {
          pawnTo(s, one);
          if ((s >> 3) === (us ? 6 : 1) && bd[one + fwd] === 0) tryMove(s, one + fwd, '', false);
        }
        const f = s & 7;
        for (let df = -1; df <= 1; df += 2) {
          if (f + df < 0 || f + df > 7) continue;
          const to = one + df, x = bd[to];
          if (x !== 0 && (x & BLACK) === them) pawnTo(s, to);
          else if (x === 0 && to === pos.ep) tryMove(s, to, '', true);
        }
      } else if (t === KNIGHT || t === KING) {
        const list = t === KNIGHT ? KNIGHT_TO[s] : KING_TO[s];
        for (let i = 0; i < list.length; i++) { const x = bd[list[i]]; if (x === 0 || (x & BLACK) === them) tryMove(s, list[i], '', false); }
      } else {
        const d0 = t === BISHOP ? 4 : 0, d1 = t === ROOK ? 4 : 8;
        for (let d = d0; d < d1; d++) {
          const ray = RAYS[d][s];
          for (let i = 0; i < ray.length; i++) {
            const x = bd[ray[i]];
            if (x === 0) { tryMove(s, ray[i], '', false); continue; }
            if ((x & BLACK) === them) tryMove(s, ray[i], '', false);
            break;
          }
        }
      }
    }
    // castling: the right, king and rook on their squares, the squares between empty, and the king's start, the
    // square it crosses and the square it reaches not attacked
    const k0 = us ? 60 : 4;
    if (ksq === k0 && !attacked(bd, k0, them)) {
      const ck = us ? pos.castle.k : pos.castle.K, cq = us ? pos.castle.q : pos.castle.Q;
      if (ck && bd[k0 + 3] === ROOK + us && bd[k0 + 1] === 0 && bd[k0 + 2] === 0 &&
        !attacked(bd, k0 + 1, them) && !attacked(bd, k0 + 2, them)) add(k0, k0 + 2, '', 'K');
      if (cq && bd[k0 - 4] === ROOK + us && bd[k0 - 1] === 0 && bd[k0 - 2] === 0 && bd[k0 - 3] === 0 &&
        !attacked(bd, k0 - 1, them) && !attacked(bd, k0 - 2, them)) add(k0, k0 - 2, '', 'Q');
    }
    return out;
  }

  // ======================================================================================================
  // 3. The position and its history as lc0 sees them (position.cc, board.cc), and the 112 input planes (encoder.cc)
  // ======================================================================================================
  /** lc0's en passant flag of position p (after prev, if given): the file of a pawn that has just moved two squares
   *  with a pawn of the side to move beside it (board.cc ApplyMove), or the FEN's en passant square (SetFromFen). */
  function epFlag(p, prev) {
    if (p.ep >= 0) return p.ep & 7;
    if (!prev || prev.black === p.black) return -1;
    const mover = prev.black ? BLACK : 0, from0 = mover ? 48 : 8, to0 = mover ? 32 : 24;
    let diff = 0, fromF = -1, toF = -1;
    for (let s = 0; s < 64; s++) {
      if (prev.board[s] === p.board[s]) continue;
      if (++diff > 2) return -1;
      if (s >= from0 && s < from0 + 8 && prev.board[s] === PAWN + mover && p.board[s] === 0) fromF = s & 7;
      else if (s >= to0 && s < to0 + 8 && prev.board[s] === 0 && p.board[s] === PAWN + mover) toF = s & 7;
      else return -1;
    }
    if (diff !== 2 || fromF < 0 || fromF !== toF || p.board[(from0 + to0) / 2 + fromF] !== 0) return -1;
    const enemy = PAWN + (BLACK - mover);
    return ((fromF > 0 && p.board[to0 + fromF - 1] === enemy) || (fromF < 7 && p.board[to0 + fromF + 1] === enemy)) ? fromF : -1;
  }

  /** the key two positions share when lc0 counts them as the same (ChessBoard ==): pieces, side, castling, en passant */
  function keyOf(p) {
    let k = '';
    for (let s = 0; s < 64; s++) k += String.fromCharCode(65 + p.board[s]);
    return k + (p.black ? 'b' : 'w') + (p.castle.K ? 'K' : '') + (p.castle.Q ? 'Q' : '') + (p.castle.k ? 'k' : '') + (p.castle.q ? 'q' : '') + p.flag;
  }

  /**
   * fen and its history -> the list of positions the encoder reads, oldest first, each with lc0's en passant flag,
   * key and repetition count. Only the positions that matter are read: the last 8, and before them back to the last
   * capture or pawn move (the half-move clocks say where), which is where lc0 stops looking for repetitions.
   */
  function positions(fen, history) {
    const hist = history == null ? [] : history;
    if (!Array.isArray(hist)) throw new Error('bad history: an array of FENs, oldest first');
    const all = hist.concat([fen]), n = all.length, read = new Array(n), last8 = Math.max(0, n - 8);
    let start = last8;
    for (let i = n - 1; i >= last8; i--) { read[i] = readFen(all[i]); start = Math.min(start, Math.max(0, i - read[i].half)); }
    // (one position more than needed, so the oldest one read still gets its en passant flag from the move before it)
    const first = Math.max(0, start - 1);
    for (let i = last8 - 1; i >= first; i--) read[i] = readFen(all[i]);
    for (let i = first + 1; i < n; i++) {
      if (read[i].black === read[i - 1].black) throw new Error('bad history: the positions must alternate sides, oldest first, without the position to move in (' + read[i].fen + ')');
    }
    for (let i = start; i < n; i++) { const p = read[i]; p.flag = epFlag(p, i - 1 >= first ? read[i - 1] : null); p.key = keyOf(p); }
    const list = read.slice(start);
    // lc0 PositionHistory::ComputeLastMoveRepetitions
    for (let k = 0; k < list.length; k++) {
      const p = list[k];
      p.reps = 0;
      if (p.half < 4) continue;
      for (let j = k - 4; j >= 0; j -= 2) {
        if (list[j].key === p.key) { p.reps = 1 + list[j].reps; break; }
        if (list[j].half < 2) break;
      }
    }
    list.fromStart = start === 0;
    return list;
  }

  function isStartPosition(p) {
    if (p.black || !p.castle.K || !p.castle.Q || !p.castle.k || !p.castle.q || p.flag >= 0) return false;
    for (let s = 0; s < 64; s++) if (p.board[s] !== START[s]) return false;
    return true;
  }

  /**
   * lc0's INPUT_CLASSICAL_112_PLANE planes (EncodePositionForNN with HistoryFill fen_only) into planes
   * (Float32Array(112 * 64), plane-major). Everything is seen from the side to move: its pieces first, the board
   * mirrored (rank r -> 9 - r) when Black is to move. 8 positions x 13 planes (6 piece kinds each side, then "this
   * position has been seen before"); missing history stays empty after the normal start position, otherwise the
   * oldest position fills it (with a pawn that has just moved two squares put back). Then castling (we long, we short,
   * they long, they short), Black to move, the half-move clock, a zero plane and a plane of ones.
   */
  function encodeInto(planes, list) {
    planes.fill(0);
    const n = list.length, cur = list[n - 1], us = cur.black ? BLACK : 0, mir = cur.black ? 56 : 0;
    for (let i = 0; i < 8; i++) {
      let h = n - 1 - i, fill = false;
      if (h < 0) {
        if (list.fromStart && isStartPosition(list[0])) break;
        h = 0;
        fill = true;
      }
      const p = list[h], base = i * 13 * 64;
      for (let s = 0; s < 64; s++) {
        const c = p.board[s];
        if (c !== 0) planes[base + (((c & BLACK) === us ? 0 : 6) + (c & 7) - 1) * 64 + (s ^ mir)] = 1;
      }
      if (p.reps >= 1) planes.fill(1, base + 12 * 64, base + 13 * 64);
      if (fill && p.flag >= 0) {
        // the pawn that has just moved two squares belongs to the side that moved before list[0]
        const f = p.flag;
        if ((p.black ? 0 : BLACK) === us) { planes[base + 24 + f] = 0; planes[base + 8 + f] = 1; } else { planes[base + 6 * 64 + 32 + f] = 0; planes[base + 6 * 64 + 48 + f] = 1; }
      }
    }
    const aux = 104 * 64, c = cur.castle;
    if (cur.black ? c.q : c.Q) planes.fill(1, aux, aux + 64);
    if (cur.black ? c.k : c.K) planes.fill(1, aux + 64, aux + 128);
    if (cur.black ? c.Q : c.q) planes.fill(1, aux + 128, aux + 192);
    if (cur.black ? c.K : c.k) planes.fill(1, aux + 192, aux + 256);
    if (cur.black) planes.fill(1, 108 * 64, 109 * 64);
    planes.fill(cur.half, 109 * 64, 110 * 64);
    planes.fill(1, 111 * 64, 112 * 64);
    return planes;
  }

  /** the planes of a list from positions() in a new Float32Array (the tests) */
  function encode(list) { return encodeInto(new Float32Array(112 * 64), list); }

  // ======================================================================================================
  // 4. The network file: protobuf reading (net.proto), stored numbers (weights_adapter.cc), batch norm folding
  //    (network_legacy.cc), checks (loader.cc)
  // ======================================================================================================
  let cursor = 0;
  function varint(b) {
    let r = 0, mul = 1, x;
    do {
      if (cursor >= b.length) throw new Error('bad network file: it ends inside a number');
      x = b[cursor++];
      r += (x & 0x7f) * mul;
      mul *= 128;
    } while (x & 0x80);
    return r;
  }
  /** one protobuf message's fields: { fieldNumber: [value] }; lengths are { s, e } ranges, 32-bit values the floats */
  function fieldsOf(b, dv, start, end) {
    const f = {};
    cursor = start;
    while (cursor < end) {
      const key = varint(b), no = Math.floor(key / 8), wt = key & 7;
      let v;
      const room = (n) => { if (cursor + n > end) throw new Error('bad network file: a field runs past its message (the file is cut short?)'); };
      if (wt === 0) v = varint(b);
      else if (wt === 1) { room(8); v = dv.getFloat64(cursor, true); cursor += 8; }
      else if (wt === 5) { room(4); v = { f32: dv.getFloat32(cursor, true), u32: dv.getUint32(cursor, true) }; cursor += 4; }
      else if (wt === 2) { const len = varint(b); room(len); v = { s: cursor, e: cursor + len }; cursor += len; }
      else throw new Error('bad network file: wire type ' + wt);
      if (cursor > end) throw new Error('bad network file: a field runs past its message (the file is cut short?)');
      (f[no] = f[no] || []).push(v);
    }
    return f;
  }
  const one = (f, no) => (f[no] ? f[no][f[no].length - 1] : undefined);   // protobuf: the last value wins

  const F16 = new Float32Array(1), U16 = new Uint32Array(F16.buffer);
  function half16(h) {   // IEEE half -> float
    const s = (h & 0x8000) ? -1 : 1, e = (h >> 10) & 31, m = h & 1023;
    if (e === 0) return s * m * Math.pow(2, -24);
    if (e === 31) return m ? NaN : s * Infinity;
    return s * (1 + m / 1024) * Math.pow(2, e - 15);
  }
  /** Weights.Layer -> Float32Array (LINEAR16: min * (1 - t) + max * t with t = u16 / 65535; also FLOAT16, BFLOAT16, FLOAT32) */
  function layer(b, dv, r) {
    if (!r) return null;
    const f = fieldsOf(b, dv, r.s, r.e);
    const pr = one(f, 3), enc = one(f, 4) || 1;
    if (!pr) return new Float32Array(0);
    const lo = one(f, 1) ? one(f, 1).f32 : 0, hi = one(f, 2) ? one(f, 2).f32 : 0;
    if (enc === 4) {
      const out = new Float32Array((pr.e - pr.s) >> 2);
      for (let i = 0; i < out.length; i++) out[i] = dv.getFloat32(pr.s + 4 * i, true);
      return out;
    }
    const out = new Float32Array((pr.e - pr.s) >> 1);
    for (let i = 0; i < out.length; i++) {
      const u = dv.getUint16(pr.s + 2 * i, true);
      if (enc === 1) { const t = Math.fround(u / 65535); out[i] = lo * (1 - t) + hi * t; } else if (enc === 2) out[i] = half16(u); else if (enc === 3) { U16[0] = u << 16; out[i] = F16[0]; } else throw new Error('bad network file: layer encoding ' + enc);
    }
    return out;
  }
  /** Weights.ConvBlock -> { W (outC x inC*9, row per output), b, outC, inC, K }, batch norm folded in as lc0 does
   *  (variance in bn_stddivs, epsilon 1e-5) */
  function convBlock(b, dv, r, kernel) {
    if (!r) throw new Error('bad network file: a convolution is missing');
    const f = fieldsOf(b, dv, r.s, r.e);
    const g = (no) => layer(b, dv, one(f, no));
    const W = g(1);
    let bias = g(2);
    const means = g(3), vars = g(4);
    let gam = g(5), bet = g(6);
    const outC = means && means.length ? means.length : (bias ? bias.length : 0);
    if (!W || !W.length || !outC) throw new Error('bad network file: an empty convolution');
    if (!bias || !bias.length) bias = new Float32Array(outC);
    if (means && means.length) {
      if (!bet || !bet.length) { bet = new Float32Array(outC); gam = new Float32Array(outC).fill(1); }
      const inner = W.length / outC;
      for (let o = 0; o < outC; o++) {
        const gg = Math.fround(gam[o] / Math.sqrt(vars[o] + 1e-5));
        const m = means[o] - bias[o];
        for (let c = 0; c < inner; c++) W[o * inner + c] *= gg;
        bias[o] = -gg * m + bet[o];
      }
    }
    const inC = W.length / outC / (kernel * kernel);
    if (!Number.isInteger(inC)) throw new Error('bad network file: a convolution of ' + W.length + ' numbers for ' + outC + ' outputs');
    return { W, b: bias, outC, inC, K: inC * kernel * kernel };
  }
  /** a 3x3 convolution's weights in groups of 4 outputs (Wt[(o/4) * K * 4 + k * 4 + o % 4]): the order the loop reads */
  function interleave(cb) {
    if (cb.outC % 4) return cb;
    const { W, outC, K } = cb, Wt = new Float32Array(W.length);
    for (let o = 0; o < outC; o++) for (let k = 0; k < K; k++) Wt[(o >> 2) * K * 4 + k * 4 + (o & 3)] = W[o * K + k];
    cb.Wt = Wt;
    return cb;
  }

  /** the unpacked bytes of a network file -> a network ready to run (with every buffer it needs) */
  function parseNet(bytes) {
    const b = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
    const dv = new DataView(b.buffer, b.byteOffset, b.byteLength);
    const top = fieldsOf(b, dv, 0, b.length);
    const magic = one(top, 1);
    if (!magic || magic.u32 !== 0x1c0) throw new Error('bad network file: not a Leela Chess Zero network (no 0x1c0 header)');
    const fmt = one(top, 4) ? fieldsOf(b, dv, one(top, 4).s, one(top, 4).e) : {};
    const nf = one(fmt, 2) ? fieldsOf(b, dv, one(fmt, 2).s, one(fmt, 2).e) : {};
    const format = { input: one(nf, 1) || 1, network: one(nf, 3) || 3, policy: one(nf, 4) || 1, activation: one(nf, 7) || 0 };
    if (format.input !== 1 || (format.network !== 3 && format.network !== 4) || format.policy !== 2 || format.activation !== 0) {
      throw new Error('this network is of a kind the runner does not play (input ' + format.input + ', network ' + format.network + ', policy ' + format.policy + ', activation ' + format.activation + '): it plays 112 classical planes, residual blocks and a convolutional policy with ReLU');
    }
    if (!one(top, 10)) throw new Error('bad network file: no weights');
    const W = fieldsOf(b, dv, one(top, 10).s, one(top, 10).e);
    const net = { format, input: interleave(convBlock(b, dv, one(W, 1), 3)), res: [] };
    for (const r of W[2] || []) {
      const f = fieldsOf(b, dv, r.s, r.e);
      const blk = { c1: interleave(convBlock(b, dv, one(f, 1), 3)), c2: interleave(convBlock(b, dv, one(f, 2), 3)), se: null };
      if (one(f, 3)) {
        const s = fieldsOf(b, dv, one(f, 3).s, one(f, 3).e);
        blk.se = { w1: layer(b, dv, one(s, 1)), b1: layer(b, dv, one(s, 2)), w2: layer(b, dv, one(s, 3)), b2: layer(b, dv, one(s, 4)) };
      }
      net.res.push(blk);
    }
    net.policy1 = interleave(convBlock(b, dv, one(W, 11), 3));
    net.policy = convBlock(b, dv, one(W, 3), 3);
    const C = net.input.outC;
    if (net.input.inC !== 112 || net.policy1.inC !== C || net.policy1.outC !== C || net.policy.inC !== C || net.policy.outC < 73) throw new Error('bad network file: its layers do not fit together');
    let seHid = 0;
    for (const blk of net.res) {
      if (blk.c1.inC !== C || blk.c1.outC !== C || blk.c2.inC !== C || blk.c2.outC !== C) throw new Error('bad network file: a residual block of another width');
      if (blk.se) {
        const h = blk.se.b1.length;
        if (blk.se.w1.length !== h * C || blk.se.b2.length !== 2 * C || blk.se.w2.length !== 2 * C * h) throw new Error('bad network file: a squeeze-excitation unit of another size');
        seHid = Math.max(seHid, h);
      }
    }
    let params = 0;
    const count = (cb) => cb.W.length + cb.b.length;
    params += count(net.input) + count(net.policy1) + count(net.policy);
    for (const blk of net.res) params += count(blk.c1) + count(blk.c2) + (blk.se ? blk.se.w1.length + blk.se.b1.length + blk.se.w2.length + blk.se.b2.length : 0);
    const tp = one(top, 5) ? fieldsOf(b, dv, one(top, 5).s, one(top, 5).e) : {};
    net.info = { blocks: net.res.length, filters: C, se: seHid, params, bytes: b.length, steps: one(tp, 1) || null };
    // the buffers of a run (made once: a move allocates nothing in the network's loops)
    net.buf = {
      planes: new Float32Array(112 * 64), col: new Float32Array(Math.max(112, C) * 9 * 64),
      x: new Float32Array(C * 64), t: new Float32Array(C * 64), u: new Float32Array(C * 64),
      pool: new Float64Array(C), hid: new Float64Array(seHid), z: new Float64Array(2 * C),
    };
    return net;
  }

  // ======================================================================================================
  // 5. Running the network (network_blas.cc, se_unit.cc): 3x3 convolutions over 8x8 planes with zero padding
  // ======================================================================================================
  /** IM[k * 64 + s]: for kernel tap k = ky * 3 + kx and output square s, the input square (rank + ky - 1, file +
   *  kx - 1), or -1 off the board */
  const IM = (function () {
    const t = new Int8Array(9 * 64);
    for (let k = 0; k < 9; k++) {
      const dy = ((k / 3) | 0) - 1, dx = (k % 3) - 1;
      for (let s = 0; s < 64; s++) {
        const y = (s >> 3) + dy, x = (s & 7) + dx;
        t[k * 64 + s] = (y < 0 || y > 7 || x < 0 || x > 7) ? -1 : y * 8 + x;
      }
    }
    return t;
  })();
  /** col[(c * 9 + k) * 64 + s] = inp[c][IM[k][s]] (0 off the board) */
  function im2col(inp, inC, col) {
    for (let c = 0, cb = 0; c < inC; c++) {
      const ib = c * 64;
      for (let k = 0, kb = 0; k < 9; k++, kb += 64, cb += 64) {
        for (let s = 0; s < 64; s++) { const q = IM[kb + s]; col[cb + s] = q < 0 ? 0 : inp[ib + q]; }
      }
    }
  }
  /** out[o][s] = b[o] + sum_k W[o][k] col[k][s], 4 outputs x 4 squares at a time (16 sums kept in registers) */
  function conv(cb, col, out) {
    const K = cb.K, Wt = cb.Wt, bias = cb.b, outC = cb.outC;
    if (!Wt) {   // a width that is not a multiple of 4: the plain loop
      const W = cb.W;
      for (let o = 0; o < outC; o++) {
        for (let s = 0; s < 64; s++) {
          let a = bias[o];
          for (let k = 0, c = s, w = o * K; k < K; k++, c += 64) a += W[w + k] * col[c];
          out[o * 64 + s] = a;
        }
      }
      return;
    }
    for (let o = 0; o < outC; o += 4) {
      const wb = o * K, b0 = bias[o], b1 = bias[o + 1], b2 = bias[o + 2], b3 = bias[o + 3];
      for (let s = 0; s < 64; s += 4) {
        let a00 = b0, a01 = b0, a02 = b0, a03 = b0, a10 = b1, a11 = b1, a12 = b1, a13 = b1;
        let a20 = b2, a21 = b2, a22 = b2, a23 = b2, a30 = b3, a31 = b3, a32 = b3, a33 = b3;
        for (let k = 0, c = s, w = wb; k < K; k++, c += 64, w += 4) {
          const x0 = col[c], x1 = col[c + 1], x2 = col[c + 2], x3 = col[c + 3];
          const w0 = Wt[w], w1 = Wt[w + 1], w2 = Wt[w + 2], w3 = Wt[w + 3];
          a00 += w0 * x0; a01 += w0 * x1; a02 += w0 * x2; a03 += w0 * x3;
          a10 += w1 * x0; a11 += w1 * x1; a12 += w1 * x2; a13 += w1 * x3;
          a20 += w2 * x0; a21 += w2 * x1; a22 += w2 * x2; a23 += w2 * x3;
          a30 += w3 * x0; a31 += w3 * x1; a32 += w3 * x2; a33 += w3 * x3;
        }
        let ob = o * 64 + s;
        out[ob] = a00; out[ob + 1] = a01; out[ob + 2] = a02; out[ob + 3] = a03; ob += 64;
        out[ob] = a10; out[ob + 1] = a11; out[ob + 2] = a12; out[ob + 3] = a13; ob += 64;
        out[ob] = a20; out[ob + 1] = a21; out[ob + 2] = a22; out[ob + 3] = a23; ob += 64;
        out[ob] = a30; out[ob + 1] = a31; out[ob + 2] = a32; out[ob + 3] = a33;
      }
    }
  }
  function relu(a, n) { for (let i = 0; i < n; i++) if (a[i] < 0) a[i] = 0; }

  /**
   * One run of the network on net.buf.planes; then the policy head's score of the first count move indices of want
   * (lc0 move indices) into scores, each rounded to a 32-bit float as lc0's are. Only the asked moves
   * of the last policy convolution are computed: about 30 of its 4,672 outputs.
   */
  function run(net, want, count, scores) {
    const B = net.buf, C = net.input.outC, n = C * 64;
    let x = B.x, t = B.t, u = B.u;
    im2col(B.planes, 112, B.col);
    conv(net.input, B.col, x); relu(x, n);
    for (let r = 0; r < net.res.length; r++) {
      const blk = net.res[r];
      im2col(x, C, B.col);
      conv(blk.c1, B.col, t); relu(t, n);
      im2col(t, C, B.col);
      conv(blk.c2, B.col, u);
      if (blk.se) {
        // squeeze-excitation: average each plane, two small layers, then a scale (sigmoid) and a shift per plane
        const se = blk.se, hidN = se.b1.length, pool = B.pool, hid = B.hid, z = B.z;
        for (let c = 0; c < C; c++) { let s = 0; for (let q = c * 64, e = q + 64; q < e; q++) s += u[q]; pool[c] = s / 64; }
        for (let j = 0; j < hidN; j++) { let s = se.b1[j]; for (let c = 0, w = j * C; c < C; c++) s += se.w1[w + c] * pool[c]; hid[j] = s > 0 ? s : 0; }
        for (let j = 0; j < 2 * C; j++) { let s = se.b2[j]; for (let c = 0, w = j * hidN; c < hidN; c++) s += se.w2[w + c] * hid[c]; z[j] = s; }
        for (let c = 0; c < C; c++) {
          const g = 1 / (1 + Math.exp(-z[c])), bt = z[C + c];
          for (let q = c * 64, e = q + 64; q < e; q++) { const v = g * u[q] + bt + x[q]; u[q] = v > 0 ? v : 0; }
        }
      } else {
        for (let q = 0; q < n; q++) { const v = u[q] + x[q]; u[q] = v > 0 ? v : 0; }
      }
      const tmp = x; x = u; u = tmp;
    }
    // the policy head: a 3x3 convolution with ReLU, then the 3x3 convolution to 80 planes read through the map
    im2col(x, C, B.col);
    conv(net.policy1, B.col, t); relu(t, n);
    im2col(t, C, B.col);
    const P = net.policy, K = P.K, PW = P.W, col = B.col;
    for (let i = 0; i < count; i++) {
      const slot = SLOT[want[i]], plane = slot >> 6, sq = slot & 63;
      let a = P.b[plane];
      for (let k = 0, c = sq, w = plane * K; k < K; k++, c += 64) a += PW[w + k] * col[c];
      scores[i] = Math.fround(a);
    }
  }

  // ======================================================================================================
  // 6. The odds over the legal moves (wrapper.cc SoftmaxPolicy with fastmath.h FastExp, temperature 1)
  // ======================================================================================================
  const FX = new Float32Array(1), IX = new Int32Array(FX.buffer);
  const LOG2E = Math.fround(1.442695040), FE1 = Math.fround(0.6602339), FE2 = Math.fround(0.33976606);
  /** lc0's FastExp: 2^(N+f) ~ 2^N * (1 + f * (0.6602339 + 0.33976606 f)), in 32-bit float steps */
  function fastExp(v) {
    const a = Math.fround(LOG2E * v);
    let e;
    if (a < 0) { if (a < -126) return 0; e = Math.trunc(Math.fround(a - 1)); } else e = Math.trunc(a);
    let out = Math.fround(a - e);
    out = Math.fround(1 + Math.fround(out * Math.fround(FE1 + Math.fround(FE2 * out))));
    FX[0] = out;
    IX[0] = (IX[0] + (e << 23)) | 0;
    return FX[0];
  }
  /** scores (32-bit floats) -> odds in place, as lc0 computes them */
  function softmax(scores, n) {
    let max = -Infinity;
    for (let i = 0; i < n; i++) if (scores[i] > max) max = scores[i];
    let total = 0;
    for (let i = 0; i < n; i++) { const v = fastExp(Math.fround(scores[i] - max)); scores[i] = v; total = Math.fround(total + v); }
    const scale = total > 0 ? Math.fround(1 / total) : 1;
    for (let i = 0; i < n; i++) scores[i] = Math.fround(scores[i] * scale);
  }

  // ======================================================================================================
  // 7. One position: its legal moves and their odds
  // ======================================================================================================
  const WANT = new Int16Array(256), SCORES = new Float64Array(256);
  /** fen and history -> [{ uci, p }], most likely first (ties: by uci); opts.detail adds { nn, score } (the tests) */
  function evaluate(net, fen, history, opts) {
    const list = positions(fen, history);
    const moves = legalMoves(list[list.length - 1]);
    if (!moves.length) return [];
    if (moves.length > 256) throw new Error('bad position: more than 256 legal moves');
    encodeInto(net.buf.planes, list);
    for (let i = 0; i < moves.length; i++) WANT[i] = moves[i].nn;
    run(net, WANT, moves.length, SCORES);
    const raw = opts && opts.detail ? Array.from(SCORES.subarray(0, moves.length)) : null;
    softmax(SCORES, moves.length);
    const out = moves.map((m, i) => (raw ? { uci: m.uci, p: SCORES[i], nn: m.nn, score: raw[i] } : { uci: m.uci, p: SCORES[i] }));
    out.sort((a, b) => (b.p - a.p) || (a.uci < b.uci ? -1 : a.uci > b.uci ? 1 : 0));
    return out;
  }

  /** the policy head's 1858 scores for a position (the tests: how much of the full softmax the legal moves get) */
  function logits(net, fen, history) {
    const list = positions(fen, history);
    encodeInto(net.buf.planes, list);
    const want = new Int16Array(MOVES.length).map((_, i) => i), out = new Float64Array(MOVES.length);
    run(net, want, want.length, out);
    return out;
  }

  // ======================================================================================================
  // 8. In a browser worker: fetch, unpack, answer the messages
  // ======================================================================================================
  const now = () => (typeof performance === 'object' && performance && performance.now ? performance.now() : Date.now());
  const isGzip = (bytes) => bytes.length > 2 && bytes[0] === 0x1f && bytes[1] === 0x8b;
  async function gunzip(bytes) {
    if (typeof DecompressionStream !== 'function') throw new Error('this browser has no DecompressionStream');
    const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
    return new Uint8Array(await new Response(stream).arrayBuffer());
  }
  async function fetchBytes(target) {
    const res = await fetch(target, { credentials: 'same-origin' });
    if (!res.ok) throw new Error('HTTP ' + res.status + ' for ' + target);
    return { res, bytes: new Uint8Array(await res.arrayBuffer()) };
  }

  /** the base's check: fetch one network file and unpack it (the stub's answer, unchanged) */
  async function probe(url) {
    const t0 = Date.now();
    const target = new URL(url, self.location.href).href;
    const { res, bytes } = await fetchBytes(target);
    const gzip = isGzip(bytes);
    const unpacked = gzip ? (await gunzip(bytes)).byteLength : bytes.length;
    return {
      type: 'probe', ok: true, url: target, status: res.status,
      contentType: res.headers.get('content-type'), contentEncoding: res.headers.get('content-encoding'),
      fetched: bytes.length, gzip, unpacked, ms: Date.now() - t0,
    };
  }

  const nets = new Map();   // absolute url -> Promise of { net, ms }
  let lastUrl = null;
  function netAt(url) {
    const key = new URL(url, self.location.href).href;
    if (!nets.has(key)) {
      const p = (async () => {
        const t0 = now();
        const { bytes } = await fetchBytes(key);
        const net = parseNet(isGzip(bytes) ? await gunzip(bytes) : bytes);
        return { net, ms: Math.round(now() - t0) };
      })();
      nets.set(key, p);
      p.catch(() => { if (nets.get(key) === p) nets.delete(key); });
    }
    return nets.get(key).then((r) => { lastUrl = key; return { key, net: r.net, ms: r.ms }; });
  }

  async function answer(msg) {
    const type = msg.type || (typeof msg.fen === 'string' ? 'moves' : '');
    if (type === 'probe') return probe(typeof msg.url === 'string' ? msg.url : '../vendor/maia/maia-1100.pb.gz');
    if (type === 'load') {
      if (typeof msg.url !== 'string') throw new Error('load: give the url of a network file');
      const r = await netAt(msg.url);
      return { type: 'load', id: msg.id, ok: true, url: r.key, net: r.net.info, ms: r.ms };
    }
    if (type === 'moves') {
      const url = typeof msg.url === 'string' ? msg.url : lastUrl;
      if (!url) throw new Error('no network: send { type: "load", url } first, or give the url');
      const r = await netAt(url);
      const t0 = now();
      const moves = evaluate(r.net, msg.fen, msg.history);
      return { type: 'moves', id: msg.id, ok: true, url: r.key, fen: msg.fen, moves, ms: Math.round((now() - t0) * 10) / 10 };
    }
    throw new Error('unknown message: ' + JSON.stringify(type));
  }

  let queue = Promise.resolve();
  function onMessage(event) {
    const msg = (event && event.data) || {};
    queue = queue.then(() => answer(msg)).then(
      (r) => self.postMessage(r),
      (e) => self.postMessage({ type: msg.type || (typeof msg.fen === 'string' ? 'moves' : 'error'), id: msg.id, ok: false, url: msg.url, error: String((e && e.message) || e) }));
  }

  // ======================================================================================================
  // 9. In Node (the tests): the same functions, files read with zlib
  // ======================================================================================================
  const api = { VERSION, MOVES, POLICY_MAP, SLOT, INDEX, readFen, legalMoves, moveIndex, positions, encode, encodeInto, parseNet, evaluate, logits, fastExp, softmax };
  if (typeof module === 'object' && module && module.exports) {
    api.loadFile = function loadFile(file) {
      const fs = require('fs'), zlib = require('zlib');
      let buf = fs.readFileSync(file);
      if (isGzip(buf)) buf = zlib.gunzipSync(buf);
      return parseNet(new Uint8Array(buf.buffer, buf.byteOffset, buf.length));
    };
    module.exports = api;
  } else if (typeof self === 'object' && self && typeof self.postMessage === 'function') {
    self.onmessage = onMessage;
  }
})();
