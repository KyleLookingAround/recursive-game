// The page's entry. A test page's extra rooms come first (they must be in the room list before the rules load; players
// never get them), then the colour tokens, so the CSS custom properties exist before anything draws.
import './ui/testrooms.ts';
import { COL } from './ui/colours.ts';
import './ui/main.ts';

// The browser's own bars take the lab's background (set here: hex colours live only in the token block).
const theme = document.createElement('meta');
theme.name = 'theme-color';
theme.content = COL.bg;
document.head.appendChild(theme);

// Installable and offline (decision 7): the service worker keeps a copy of the page. Not on file:// (tests and
// playtests open the build from disk), where service workers don't exist.
if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  addEventListener('load', () => { navigator.serviceWorker.register('./sw.js').catch(() => {}); });
}
