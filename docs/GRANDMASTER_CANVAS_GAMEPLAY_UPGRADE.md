# Grandmaster Canvas — Chess Rules and Turn-Lifecycle Upgrade

## Existing game preserved

- Keeps the `chess` GameWave game ID and its existing 8×8 DOM board / glyph pieces.
- Preserves legal move generation, king-safety filtering, check detection, checkmate, stalemate, castling, en-passant and Q/R/B/N promotion.
- Keeps the existing local 2-player mode and difficulty-based search AI.

## Rules improvements

- Tracks the halfmove clock and declares the fifty-move-rule draw at 100 halfmoves without a pawn move or capture.
- Tracks committed board positions using board placement, side-to-move, castling rights and en-passant target.
- Declares a threefold-repetition draw when the same tracked position occurs three times.
- Detects basic dead positions: bare kings, king plus a single bishop/knight versus king, and two bishops on same-colour squares versus bare king.
- Applies checkmate/stalemate precedence before the draw-rule checks so a position with no legal moves keeps its correct terminal result.
- Exposes side-to-move, halfmove clock, occurrence count and committed move count on the actual board element for browser QA.
- Keeps move simulation for legal generation and AI search separate from committed position history so hypothetical AI branches do not falsely count toward repetition.

## AI turn lifecycle

- Tracks the delayed AI move timer and invalidates stale callbacks.
- Switching between AI and 2-player mode, pressing New Game or pressing Undo cancels a pending AI move.
- Undo now distinguishes an in-flight AI response from a completed AI turn: a pending response is cancelled and only the player's just-made move is undone; after a completed AI reply, Undo reverts both the player and AI moves.
- The delayed callback verifies its token, current mode and side-to-move before applying an AI move.

## Controls

| Control | Action |
|---|---|
| Click a piece | Selects its legal destinations |
| Click a highlighted destination | Makes the selected legal move |
| Mode: vs AI / 2 Players | Switches between search AI and local two-player mode |
| Undo | Reverts the previous local move or previous player+AI pair |
| New | Resets the board, castling rights, en-passant target, halfmove clock and repetition history |

The AI remains a search-based opponent at the existing game difficulty settings. This increment does not claim grandmaster-strength engine play, online multiplayer or a cloud-saved game record.

## Verification

- Repository integrity checks require the fifty-move, threefold-repetition, insufficient-material and guarded AI timer lifecycle code.
- Chromium tests exercise the real legacy player page: switch to two-player mode, execute legal e2-e4 / e7-e5 moves, confirm turn and board telemetry, verify an illegal rook move is rejected, undo and New Game reset, and play repeated knight cycles to confirm a threefold-repetition draw.
- A separate AI lifecycle check makes an opening move and immediately starts a new game; after the old AI timer would have fired, the board must still be at the initial position with White to move.

## Remaining limitations

This is still a local 2-player / local-vs-AI chess game. It does not add online multiplayer, cloud game history, PGN import/export, clocks/time controls, resign/draw-offer UI, opening book, tablebases or a dedicated UCI engine. Physical device review remains outstanding.
