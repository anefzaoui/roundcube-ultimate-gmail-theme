// HTML mail that paints its own colours (bgcolor tables, inline background/colour, <font color>,
// a coloured <body>) keeps them in dark mode, shown as a light card inside the dark UI, the way
// Gmail does: the skin's light dark-mode text on the mail's own white cells was unreadable.
// Mail without colours of its own follows dark mode. The check is a few selector queries per
// HTML part with an early exit, so it stays cheap on long newsletters; the class is set in both
// themes and only content.css's dark-mode rules act on it.

// Roundcube keeps bgcolor/background/color attributes, turns <body bgcolor text> into an inline
// style on div.rcmBody, and scopes <style> blocks to the part (rcmail_action_mail_index::wash_html).
const ATTRS = '[bgcolor], [background], font[color], [text]';
const STYLE_COLOUR = /(?:^|[;{\s])(?:background(?:-color|-image)?|color)\s*:/i;

export function hasOwnColours(part) {
  if (part.querySelector(ATTRS)) return true;
  for (const el of part.querySelectorAll('[style*="color" i], [style*="background" i]')) {
    if (STYLE_COLOUR.test(el.getAttribute('style') || '')) return true;
  }
  for (const style of part.querySelectorAll('style')) {
    if (STYLE_COLOUR.test(style.textContent || '')) return true;
  }
  return false;
}

export const messageColours = {
  init() {
    for (const part of document.querySelectorAll('#messagebody div.message-htmlpart')) {
      part.classList.toggle('gm-own-colors', hasOwnColours(part));
    }
  },
};
