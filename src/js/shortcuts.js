// Gmail-style keyboard shortcuts. Like Gmail they are off until the user turns them on (a switch
// in the "?" sheet; skin cookie gmShortcuts), because single letters act at once. "?" always opens
// the sheet, which lists the keys and holds the switch; the apps menu links to it too.
// Every key runs a real Roundcube command (or the list widget's own selection), never a fake one,
// and a key whose command is not available (no archive plugin, no message selected) does nothing.
import { openDialog } from './modal.js';

const html = document.documentElement;
const COOKIE = 'gmShortcuts';

function t(name, fallback, domain) {
  const s = window.rcmail?.get_label?.(name, domain);
  return s && s !== name && s !== `${domain}.${name}` ? s : fallback;
}

export function enabled() {
  return new RegExp(`(?:^|;\\s*)${COOKIE}=1`).test(document.cookie);
}

function setEnabled(on) {
  const v = on ? '1' : '0';
  if (window.rcmail?.set_cookie) rcmail.set_cookie(COOKIE, v, false);
  else document.cookie = `${COOKIE}=${v}; path=/; max-age=31536000; SameSite=Lax`;
}

// the window whose rcmail owns the list (the preview frame forwards to its parent)
function mainRc() {
  try {
    if (window.parent !== window && window.parent.rcmail?.message_list) return window.parent.rcmail;
  } catch {
    /* other origin */
  }
  return window.rcmail;
}

function run(cmd, prop) {
  const rc = mainRc();
  if (rc?.commands?.[cmd]) {
    rc.command(cmd, prop || '');
    return true;
  }
  return false;
}

function moveSelection(rc, delta) {
  const list = rc.message_list;
  if (!list) return run(delta > 0 ? 'nextmessage' : 'previousmessage');
  // j = older (next row down), k = newer, like Gmail with the default newest-first order. The
  // list widget's arrow keys only move its focus in checkbox mode, so the row is selected here
  // (which opens it in the preview pane, as Gmail's j/k do); none selected yet → the first row.
  const current =
    list.get_single_selection() || (list.get_selection().length ? list.last_selected : null);
  const row = current
    ? delta > 0
      ? list.get_next_row(current)
      : list.get_prev_row(current)
    : list.rows[list.get_first_row()];
  if (!row) return false;
  list.select_row(row.uid, false, false);
  list.scrollto(row.uid);
  return true;
}

function toggleStar(rc) {
  const list = rc.message_list;
  const uid = list?.get_single_selection() || rc.env.uid;
  if (!uid) return false;
  const row = list?.rows?.[uid];
  const flagged = row ? row.flagged : rc.env.flagged;
  return run('mark', flagged ? 'unflagged' : 'flagged');
}

function toggleRow(rc) {
  const list = rc.message_list;
  const id = list?.last_selected;
  if (!list || !id) return false;
  list.select_row(id, window.CONTROL_KEY || 2, true);
  return true;
}

function goTo(folder) {
  const rc = mainRc();
  if (!folder || !rc) return false;
  if (rc.env.task === 'mail' && rc.commands?.list) rc.command('list', folder);
  else rc.goto_url?.('mail', { _mbox: folder });
  return true;
}

// key → [description, action]; "g i" style keys are two-step
function keymap(rc) {
  const archive = t('buttontext', 'Archive', 'archive');
  return [
    ['c', t('compose', 'Compose'), () => run('compose')],
    [
      '/',
      t('search', 'Search'),
      () => {
        const box = document.querySelector('#mailsearchform, #contactsearchform, #quicksearchbox');
        if (!box) return false;
        box.focus();
        box.select?.();
        return true;
      },
    ],
    ['j', t('nextmessage', 'Show next message'), () => moveSelection(rc, 1)],
    ['k', t('previousmessage', 'Show previous message'), () => moveSelection(rc, -1)],
    ['o', t('open', 'Open'), () => run('show')],
    ['u', t('backtolist', 'Back to message list'), () => run('list')],
    ['e', archive, () => run('plugin.archive')],
    ['#', t('delete', 'Delete'), () => run('delete')],
    ['!', t('markasjunk', 'Mark as junk', 'markasjunk'), () => run('plugin.markasjunk.junk')],
    ['r', t('reply', 'Reply'), () => run('reply')],
    ['a', t('replyall', 'Reply all'), () => run('reply-all')],
    ['f', t('forward', 'Forward'), () => run('forward')],
    ['s', t('markasflagged', 'Mark as flagged'), () => toggleStar(rc)],
    ['x', t('select', 'Select'), () => toggleRow(rc)],
    ['I', t('markasread', 'Mark as read'), () => run('mark', 'read')],
    ['U', t('markasunread', 'Mark as unread'), () => run('mark', 'unread')],
    ['g i', t('inbox', 'Inbox'), () => goTo('INBOX')],
    ['g t', t('sent', 'Sent'), () => goTo(rc.env.sent_mbox)],
    ['g d', t('drafts', 'Drafts'), () => goTo(rc.env.drafts_mbox)],
    ['g c', t('contacts', 'Contacts'), () => run('addressbook')],
    ['?', t('gm_shortcuts', 'Keyboard shortcuts'), () => openSheet()],
  ];
}

let sheetOpen = false;

export function openSheet() {
  if (sheetOpen) return true;
  const rc = mainRc() || window.rcmail;
  const wrap = document.createElement('div');
  wrap.className = 'gm-shortcuts';

  const row = document.createElement('label');
  row.className = 'gm-shortcuts-toggle';
  const text = document.createElement('span');
  text.textContent = t('gm_shortcuts_on', 'Keyboard shortcuts on');
  const sw = document.createElement('input');
  sw.type = 'checkbox';
  sw.className = 'gm-switch';
  sw.checked = enabled();
  sw.addEventListener('change', () => setEnabled(sw.checked));
  row.append(text, sw);
  wrap.append(row);

  const table = document.createElement('dl');
  table.className = 'gm-shortcuts-list';
  for (const [key, desc] of keymap(rc)) {
    const dt = document.createElement('dt');
    for (const part of key.split(' ')) {
      const k = document.createElement('kbd');
      k.textContent = part === 'I' || part === 'U' ? `⇧ ${part.toLowerCase()}` : part;
      dt.append(k);
    }
    const dd = document.createElement('dd');
    dd.textContent = desc;
    table.append(dt, dd);
  }
  wrap.append(table);

  sheetOpen = true;
  openDialog({
    title: t('gm_shortcuts', 'Keyboard shortcuts'),
    content: wrap,
    dialogClass: 'gm-dialog-shortcuts',
    buttons: [{ text: t('close', 'Close'), mainaction: true, click: (e, h) => h.close() }],
    onClose: () => {
      sheetOpen = false;
    },
  });
  return true;
}

function typing(e) {
  const el = e.target;
  if (!el || !el.closest) return false;
  return !!el.closest(
    'input, textarea, select, [contenteditable=""], [contenteditable="true"], .gm-modal, .tox'
  );
}

let pending = null;
let pendingTimer = 0;

function handle(e) {
  if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || typing(e)) return;
  if (html.classList.contains('gm-modal-open') && e.key !== 'Escape') return;
  const key = e.key;
  if (key === '?') {
    e.preventDefault();
    openSheet();
    return;
  }
  if (!enabled()) return;
  const map = keymap(mainRc() || window.rcmail);
  let combo = key.length === 1 ? key : null;
  if (!combo) return;
  if (pending) {
    combo = `${pending} ${key}`;
    pending = null;
    clearTimeout(pendingTimer);
  } else if (key === 'g') {
    pending = 'g';
    pendingTimer = setTimeout(() => (pending = null), 1500);
    e.preventDefault();
    return;
  }
  const entry = map.find(([k]) => k === combo);
  if (entry && entry[2]()) e.preventDefault();
}

export const shortcuts = {
  enabled,
  openSheet,
  init() {
    if (!window.rcmail) return;
    // framed pages (preview pane) forward to the main window, which owns the list
    if (window.parent !== window) {
      try {
        if (window.parent.UI?.shortcuts) {
          document.addEventListener('keydown', (e) => {
            if (e.ctrlKey || e.metaKey || e.altKey || typing(e)) return;
            window.parent.UI.shortcuts.handleKey(e);
          });
          return;
        }
      } catch {
        /* other origin */
      }
    }
    if (window.UI) window.UI.shortcuts = { handleKey: handle, openSheet };
    document.addEventListener('keydown', handle);
    for (const a of document.querySelectorAll('a.gm-shortcuts-link')) {
      a.addEventListener('click', (e) => {
        e.preventDefault();
        openSheet();
      });
    }
  },
};
