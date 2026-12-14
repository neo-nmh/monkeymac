# Math drills

Keep this specification current in the same change whenever product behavior, controls, storage, or deployment changes.

## Product

A quick, keyboard-first arithmetic practice site inspired by Monkeytype and Zetamac. Preserve the restrained dark gray palette, amber selection and caret, and monospace typography. Keep the interface limited to the requested drill flows. Avoid logos, accounts, tracking, and unrelated controls.

- On first visit show one highlighted zetamac card in the center. Clicking an unselected card selects it. Clicking the selected card or pressing Space starts it. The bottom-right plus opens the custom preset editor. The gear changes duration. Show the pencil immediately left of the gear only for custom presets.
- Zetamac defaults to 120 seconds. Pick uniformly among addition, subtraction, multiplication and division. For addition independently sample both operands from 2 through 100 inclusive. For multiplication sample the first from 2 through 12 and the second from 2 through 100. Generate subtraction by undoing addition, and division by undoing multiplication.
- Use the same form to create and edit custom presets. Accept named lists of binary arithmetic expressions with integer operands, separated by commas or newlines. Accept common ASCII and typographic operators. For non-division expressions, deduplicate equivalent operand orders, sample an expression uniformly, then choose its order. Subtraction can yield negative answers. Keep division ordered. Reject division by zero and unsafe integer inputs/results. For non-integral division, accept a matching decimal or an equivalent fraction.
- Focus the answer field on start. Each correct input immediately awards one point and advances. Partial or incorrect input stays editable. Use a wall-clock deadline, display seconds remaining and current score, and reject answers once time expires.
- At timeout display the score and the all-time high for that preset ID and duration. Tab then Enter on the result screen restarts the drill. Escape returns home and abandons an unfinished run. Escape in an editor cancels it.
- Store presets, the selected ID, durations and records in localStorage under math-drills.v1. The built-in ID is zetamac. Custom IDs persist through edits, including renames and changes to expressions. Key records by ID and duration in seconds. Returning to an earlier duration restores its record.

## Implementation and verification

Static HTML, CSS and native JavaScript modules, with no build step or runtime dependencies. index.html is the entry point, app.mjs owns browser interaction and storage, and drills.mjs owns exercise parsing, sampling and arithmetic. Serve the repository root over HTTP for development (for example, `python3 -m http.server 8000`). On Vercel use the Other framework preset, no build command, and the repository root as the output directory.

When changing drill behavior, check the four built-in operations, custom operand reversal and deduplication, scoring at the deadline, keyboard restart and Escape, and record retention after editing, changing duration, and reloading. Use an isolated browser profile for verification.
