// Phones and tablets (≤1024px), Gmail app style:
// - an extended "Compose" floating button on the mail list (pencil + label, bottom end corner)
//   that runs core's compose command and shrinks to the pencil while the list scrolls down;
// - on touch screens the letter avatar is the selection control: tapping it toggles the row
//   through core's own checkbox cell (list.js), the checkbox column is hidden and a selected
//   row shows a check in place of the letter.
import { layout } from './layout.js';

const html = document.documentElement;
const label = (n, fallback) => {
  const s = window.rcmail?.get_label?.(n);
  return s && s !== n ? s : fallback;
};

function small() {
  return layout.mode === 'phone' || layout.mode === 'small';
}

function composeButton(rc, list) {
  const btn = document.createElement('a');
  btn.href = '#compose';
  btn.className = 'gm-fab gm-fab-compose';
  btn.setAttribute('role', 'button');
  const text = label('compose', 'Compose');
  btn.setAttribute('aria-label', text);
  btn.innerHTML =
    '<i class="ico ico-compose" aria-hidden="true"></i><span class="gm-fab-label"></span>';
  btn.querySelector('.gm-fab-label').textContent = text;
  btn.addEventListener('click', (e) => {
    e.preventDefault();
    rc.command('compose');
  });
  list.append(btn);

  // shrink while scrolling down the list, extend again when scrolling up or at the top
  const scroller = document.getElementById('messagelist-content');
  let last = 0;
  scroller?.addEventListener(
    'scroll',
    () => {
      const y = scroller.scrollTop;
      if (y < 8 || y < last - 4) btn.classList.remove('gm-fab-shrunk');
      else if (y > last + 4) btn.classList.add('gm-fab-shrunk');
      last = y;
    },
    { passive: true }
  );
  return btn;
}

// tapping the avatar selects the row instead of opening the message
function avatarSelection() {
  const table = document.getElementById('messagelist');
  if (!table) return;
  const onAvatar = (e) =>
    html.classList.contains('touch') &&
    small() &&
    e.target.closest?.('td.subject > .gm-avatar-initial');
  // stop core's row handlers (list.js listens on the row) before they see the touch
  for (const type of ['mousedown', 'touchstart', 'touchend', 'pointerdown']) {
    table.addEventListener(type, (e) => onAvatar(e) && e.stopPropagation(), true);
  }
  table.addEventListener(
    'click',
    (e) => {
      const avatar = onAvatar(e);
      if (!avatar) return;
      e.preventDefault();
      e.stopPropagation();
      avatar.closest('tr')?.querySelector('td.selection')?.click();
    },
    true
  );
}

export const mobile = {
  init() {
    const rc = window.rcmail;
    if (!rc || rc.env.task !== 'mail' || rc.env.action) return;
    const list = document.getElementById('layout-list');
    if (!list) return;
    // the skin boots before rcmail.init() enables commands: create the button now, sync it after
    const btn = composeButton(rc, list);
    rc.addEventListener('init', () => btn.classList.toggle('disabled', !rc.commands?.compose));
    avatarSelection();
  },
};
