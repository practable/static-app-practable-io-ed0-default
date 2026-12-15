# Cold Chain

A retro, terminal-style food-safety and engineering-ethics game for one player (about 20 to 30 minutes).

## Hosting

The whole game is one file, `index.html`. It needs no build step, server code or database.

- **Any static web host:** upload `index.html` (for example to university web space, GitHub Pages, Netlify or an S3 bucket). Students open the page in a browser.
- **GitHub Pages:** put `index.html` in a repository, then go to Settings > Pages and serve from the main branch.
- **Learning platforms (Moodle, Learn, Canvas):** upload `index.html` as a file resource set to "open in new window", or link to the hosted page.
- **Offline:** double-click `index.html`. Without internet the retro font falls back to Courier New.

The page loads one external resource, the VT323 font from Google Fonts. To be fully self-contained, delete the two `fonts.googleapis.com` lines in the `<head>`.

The game sets no cookies, stores nothing and sends nothing anywhere. At the end, students can copy a text summary of their playthrough for a reflection task.

## Content

Every person, company and product in the game is fictional. The debrief describes the real cases that inspired each character by what happened and the country only, with no names.

## Accessibility
- OPTIONS (under the status bar): instant text (no typewriter), number-key shortcuts on/off, and fridge assist mode (swap any two items plus auto-sort, for students who can't do sliding puzzles). Choices are saved on the browser.
- Fully keyboard playable. Focus stays where you were when the screen updates. Typed answers and dropdown choices are kept after a wrong attempt.
- Screen readers: new dialogue, feedback and fridge moves are announced through a status region. Fridge tiles say the food, tier, shelf, rules broken and whether they can slide. KEEP/BIN buttons say the item and whether they're pressed.
- Works down to 320 px wide. Forgetting saved runs asks for confirmation first.
- Not yet tested with a real screen reader (NVDA/VoiceOver).
