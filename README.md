# SOMALILAND CALCULATOR

A small, responsive, accessible calculator web app.

Features
- Basic arithmetic: + − × ÷
- Decimal numbers, percent, +/- toggle, clear (C), all-clear (AC), backspace, and equals
- Keyboard support: `0-9`, `+ - * / .`, `Enter` (equals), `Backspace`, `Escape` (AC)
- Small history (last 10 results) stored in `localStorage`; click a history item to reuse it
- Light / Dark theme toggle
- Accessible: semantic HTML, `<button>` elements, `aria-live` for results
- Footer uses Somaliland flag colours: `#006D21`, `#FFFFFF`, `#DF0000` and a centered black star

Run locally
1. Open `Somaliland-calculator/index.html` in your browser (no server required).

Keyboard shortcuts
- `0-9` : number entry
- `+ - * /` : operators
- `.` : decimal point
- `Enter` : equals
- `Backspace` : delete last char
- `Escape` : All Clear (AC)

Notes on implementation
- Evaluator: a small shunting-yard -> RPN evaluator is implemented in `js/app.js` (safe; avoids `eval`).
- Percent (`%`) converts the last number to a fraction (e.g., `50%` becomes `0.5`).

Credits
- Made with vanilla JavaScript, CSS Grid, and accessibility considerations.

License
- Public domain for use and learning.
