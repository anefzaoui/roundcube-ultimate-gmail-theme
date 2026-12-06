// Mail task glue: message list (row layout, letter avatars, hover actions, selection mode),
// preview frame and phone panels. Works on the DOM Roundcube's list.js renders — never replaces it.
import { parseSender } from './sender.js';
import { layout } from './layout.js';
import { apply as avatar } from './avatars.js';
import { openDialog } from './modal.js';
import { enhance as enhanceControls } from './controls.js';

const html = document.documentElement;
const label = (n) => (window.rcmail?.get_label ? rcmail.get_label(n) : n);

function onSmallScreen() {
  return layout.mode === 'phone' || layout.mode === 'small';
}

// On small screens exactly one panel is visible: sidebar (folders) | list | content.
function showPanel(name) {
  if (name === 'sidebar' && document.querySelector('#layout-menu > #layout-sidebar')) {
    html.classList.add('nav-open');
    return;
  }
  if (!document.getElementById(`layout-${name}`)) name = 'content';
  for (const id of ['layout-sidebar', 'layout-list', 'layout-content']) {
    document.getElementById(id)?.classList.toggle('selected', id === `layout-${name}`);
  }
  html.dataset.panel = name;
}

function rowAction(uid, action) {
  const rc = window.rcmail;
  const list = rc.message_list;
  if (!list) return;
  if (action === 'read' || action === 'unread') {
    rc.mark_message(action, uid);
    return;
  }
  // core commands act on the selection: select this row alone, run, restore nothing (Gmail semantics)
  list.select_row(uid, 0, false);
  if (action === 'archive') {
    rc.command(rc.commands['plugin.archive'] !== undefined ? 'plugin.archive' : 'delete');
  } else if (action === 'snooze') rc.command('plugin.snoozed_messages.snooze');
  else rc.command(action);
}

function decorateRow(row) {
  const el = row?.obj;
  if (!el || el.dataset.gm) return;
  el.dataset.gm = '1';
  const selCell = el.querySelector('td.selection');
  if (selCell) {
    selCell.addEventListener('mousedown', (e) => e.stopPropagation());
  }
  const subjectCell = el.querySelector('td.subject');
  const flagsCell = el.querySelector('td.flags');
  if (!subjectCell) return;

  // thread depth: core writes "padding-left: N !important" inline; the indent belongs on the
  // start side, which is the right in RTL
  const indent = subjectCell.style.getPropertyValue('padding-left');
  if (indent && parseFloat(indent) > 0) {
    subjectCell.style.removeProperty('padding-left');
    subjectCell.style.setProperty('padding-inline-start', indent, 'important');
    subjectCell.classList.add('gm-thread-child');
  }
  // subjects and names read in their own direction (an Arabic subject in an English list); set on
  // the inline text, so the bidi order is right while the column keeps the UI's alignment
  for (const t of subjectCell.querySelectorAll(
    ':scope > .subject a, :scope > .fromto .adr, :scope > .fromto > span:not(.adr)'
  )) {
    t.setAttribute('dir', 'auto');
  }

  // Gmail order: [checkbox] star · avatar+sender · subject · attachment · date · (hover actions)
  const star = flagsCell?.querySelector('span.flag');
  if (star) subjectCell.prepend(star);
  const att = flagsCell?.querySelector('span.attachment');
  if (att) subjectCell.append(att);

  const from = subjectCell.querySelector(':scope > .fromto');
  if (from && !subjectCell.querySelector('.gm-avatar-initial')) {
    const { name, email } = parseSender(from.querySelector('.rcmContactAddress') || from);
    const a = document.createElement('span');
    a.className = 'gm-avatar gm-avatar-sm gm-avatar-initial';
    avatar(a, name);
    if (email) a.dataset.email = email;
    a.setAttribute('aria-hidden', 'true');
    subjectCell.prepend(a);
  }

  const rc = window.rcmail;
  if (!html.classList.contains('touch')) {
    const actions = document.createElement('span');
    actions.className = 'gm-row-actions';
    const items = [
      rc.env.archive_folder || rc.commands?.['plugin.archive'] !== undefined
        ? ['archive', 'archive']
        : null,
      ['delete', 'delete'],
      [
        el.classList.contains('unread') ? 'read' : 'unread',
        el.classList.contains('unread') ? 'markread' : 'markunread',
      ],
      rc.commands?.['plugin.snoozed_messages.snooze'] !== undefined ? ['snooze', 'snooze'] : null,
    ].filter(Boolean);
    for (const [cls, lab] of items) {
      const a = document.createElement('a');
      a.href = `#${cls}`;
      a.className = cls;
      a.title = label(lab);
      a.setAttribute('aria-label', label(lab));
      a.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        rowAction(row.uid, a.className);
      });
      a.addEventListener('mousedown', (e) => e.stopPropagation());
      actions.append(a);
    }
    subjectCell.append(actions);
  }
}

// One date column for the whole list: the widest date text on the page (measured with a Range,
// which ignores the column's clipping). Read by list.css as --gm-date-w.
let dateWidthQueued = false;
function syncDateWidth() {
  if (dateWidthQueued) return;
  dateWidthQueued = true;
  requestAnimationFrame(() => {
    dateWidthQueued = false;
    const table = document.getElementById('messagelist');
    if (!table) return;
    const range = document.createRange();
    let widest = 0;
    for (const date of table.querySelectorAll('td.subject > .date')) {
      range.selectNodeContents(date);
      widest = Math.max(widest, range.getBoundingClientRect().width);
    }
    if (widest) table.style.setProperty('--gm-date-w', `${Math.max(72, Math.ceil(widest) + 2)}px`);
  });
}

// keep the read/unread hover action in sync with the row state
function syncReadAction(uid) {
  const rc = window.rcmail;
  const row = rc.message_list?.rows?.[uid]?.obj;
  const a = row?.querySelector('.gm-row-actions > a.read, .gm-row-actions > a.unread');
  if (!a) return;
  const unread = row.classList.contains('unread');
  a.className = unread ? 'read' : 'unread';
  a.title = label(unread ? 'markread' : 'markunread');
}

// "List options" (sort column/order, threads) — Elastic builds a jQuery dialog from the hidden
// #listoptions-menu template; we do the same with our modal + custom selects.
function openListOptions() {
  const rc = window.rcmail;
  const tpl = document.getElementById('listoptions-menu');
  if (!rc || !tpl) return false;
  const form = tpl.cloneNode(true);
  form.removeAttribute('id');
  form.className = 'gm-listoptions propform';
  form.querySelector('h3.voice')?.remove();
  // the template's selects were already enhanced in place: unwrap them so the clone gets live controls
  for (const wrap of form.querySelectorAll('.gm-select')) {
    const sel = wrap.querySelector('select');
    if (sel) {
      delete sel.dataset.gm;
      sel.classList.remove('gm-select-native');
      sel.removeAttribute('tabindex');
      sel.removeAttribute('aria-hidden');
      wrap.replaceWith(sel);
    }
  }
  for (const sel of form.querySelectorAll('select')) sel.id = `${sel.id}-dialog`;
  for (const l of form.querySelectorAll('label[for]')) l.htmlFor = `${l.htmlFor}-dialog`;
  const val = (name, v) => {
    const sel = form.querySelector(`select[name="${name}"]`);
    if (sel) sel.value = v;
  };
  val('sort_col', rc.env.sort_col || '');
  val('sort_ord', rc.env.sort_order || 'ASC');
  val('mode', rc.env.threading ? 'threads' : 'list');
  enhanceControls(form);
  openDialog({
    title: label('listoptionstitle'),
    content: form,
    dialogClass: 'gm-dialog-sm',
    buttons: [
      { text: label('cancel') },
      {
        text: label('save'),
        mainaction: true,
        click(e, handle) {
          const get = (name) => form.querySelector(`select[name="${name}"]`)?.value;
          rc.set_list_options(
            [],
            get('sort_col'),
            get('sort_ord'),
            get('mode') === 'threads' ? 1 : 0
          );
          handle.close();
          document.getElementById('listmenulink')?.focus();
        },
      },
    ],
  });
  return false;
}

// Message view: core renders <img class="contactphoto"> with a generic placeholder when the
// sender has no photo — swap the placeholder for a letter avatar (same look as the list rows).
const AUTHRES = {
  status_pass: ['ico-verified-user', 'ok'],
  status_partial_pass: ['ico-verified-user', 'partial'],
  status_fail: ['ico-block', 'fail'],
  status_warn: ['ico-warning', 'warn'],
  status_nores: ['ico-help', 'none'],
  status_nosig: ['ico-shield', 'none'],
  status_third: ['ico-shield', 'third'],
};

// authres_status plugin renders blurry 16px PNGs before the sender — swap for our glyphs
function replaceAuthresIcons(root = document) {
  for (const img of root.querySelectorAll('img.authres-status-img')) {
    const key = (img.getAttribute('src') || '').match(/(status_[a-z_]+)\.png/)?.[1];
    const [cls, state] = AUTHRES[key] || ['ico-help', 'none'];
    const i = document.createElement('i');
    i.className = `ico gm-authres ${cls}`;
    i.dataset.state = state;
    i.title = img.title || img.alt || '';
    i.setAttribute('aria-label', img.alt || img.title || '');
    img.replaceWith(i);
  }
}

// Gmail sender line: "<b>Name</b> <email>  … date" + "to me ▾" (opens the details table).
// Built from the details table core renders (.header-headers), the original one-liner is hidden.
function buildSummary() {
  const header = document.querySelector('#message-header');
  const details = header?.querySelector('.header-headers');
  const summary = header?.querySelector('.header-summary');
  if (!header || !details || !summary || header.querySelector('.gm-msg-summary')) return;
  const rows = {};
  for (const tr of details.querySelectorAll('tr')) {
    const title = tr.querySelector('.header-title')?.textContent.trim().toLowerCase();
    const cell = tr.querySelector('td:not(.header-title)');
    if (!cell) continue;
    if (title) rows[title] = cell;
    for (const key of ['from', 'sender', 'to', 'cc', 'bcc', 'replyto', 'date']) {
      if (cell.classList.contains(key)) rows[key] = cell;
    }
  }
  const fromCell = rows.from || rows.sender;
  const from = fromCell?.querySelector('.adr');
  if (!from) return;
  const { name, email } = parseSender(from.querySelector('.rcmContactAddress'));
  const date =
    rows.date?.textContent.trim() || summary.querySelector('.date')?.textContent.trim() || '';
  // each recipient's display name (core shows "Name <address>" when message_show_email is on),
  // or the address's local part when there is no name
  const who = (cell) =>
    [...(cell?.querySelectorAll('.rcmContactAddress') || [])].map((a) => {
      const text = a.textContent.trim();
      const email = (a.getAttribute('href') || '').replace(/^mailto:/i, '') || a.title || text;
      const name = text.replace(/\s*<[^<>]*>$/, '').trim();
      return { email, name: name && name !== email ? name : email.split('@')[0] };
    });
  const me = window.rcmail?.env?.identities
    ? Object.values(window.rcmail.env.identities).map((i) => i.email)
    : [];
  const toList = [...who(rows.to), ...who(rows.cc)];
  const toLabel = toList.length
    ? toList
        .map((r) => (me.includes(r.email) ? 'me' : r.name))
        .slice(0, 3)
        .join(', ') + (toList.length > 3 ? ` +${toList.length - 3}` : '')
    : '';

  const el = document.createElement('div');
  el.className = 'gm-msg-summary';
  el.innerHTML = `
    <div class="gm-msg-line1">
      <span class="gm-msg-name" dir="auto"></span>
      <span class="gm-msg-email" dir="ltr"></span>
      <span class="gm-msg-flags"></span>
      <span class="gm-msg-date"></span>
    </div>
    <div class="gm-msg-line2">
      <button type="button" class="gm-msg-to" aria-expanded="false"></button>
    </div>`;
  el.querySelector('.gm-msg-name').textContent = name;
  if (email && email !== name) el.querySelector('.gm-msg-email').textContent = `<${email}>`;
  el.querySelector('.gm-msg-date').textContent = date;
  // Roundcube 1.7 flags spoofed or look-alike senders with an empty warning span before the
  // address (rcmail_action_mail_index::address_string): keep it in front of the name.
  const fraud = from.querySelector('.suspicious-address-warning');
  if (fraud) {
    el.querySelector('.gm-msg-name').before(fraud.cloneNode(true));
    el.classList.add('gm-msg-suspicious');
  }
  // authres / other inline status glyphs from the one-liner
  for (const i of summary.querySelectorAll('.gm-authres, img.authres-status-img, img')) {
    el.querySelector('.gm-msg-flags').append(i);
  }
  const toBtn = el.querySelector('.gm-msg-to');
  // recipient names come from the message: text nodes only, never markup
  const toText = document.createElement('span');
  toText.textContent = toLabel ? `${label('to')} ${toLabel}` : label('details');
  const caret = document.createElement('i');
  caret.className = 'ico ico-arrow-drop-down';
  caret.setAttribute('aria-hidden', 'true');
  toBtn.replaceChildren(toText, caret);
  toBtn.addEventListener('click', () => {
    const open = details.classList.toggle('details');
    toBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    header.querySelector('a.headers-summary')?.classList.toggle('expanded', open);
  });
  summary.after(el);
  summary.classList.add('gm-hidden');
  // the add-to-address-book link stays reachable (next to the email)
  const add = fromCell.querySelector('a.rcmaddcontact');
  if (add) el.querySelector('.gm-msg-email').after(add.cloneNode(true));
}

// direction of a text from its first strong character (dir="auto" can't be used on the subject
// heading: its first text is the hidden "Subject:" label, in the UI's language)
const RTL_CHAR = /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufeff]/;
const STRONG_CHAR = /[A-Za-z\u00c0-\u02af\u0370-\u052f\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufeff]/;
function textDir(text) {
  const c = (text || '').match(STRONG_CHAR)?.[0];
  return c && RTL_CHAR.test(c) ? 'rtl' : 'ltr';
}

function decorateMessageHeader() {
  replaceAuthresIcons();
  buildSummary();
  const subject = document.querySelector('#message-header h2.subject');
  if (subject && !subject.hasAttribute('dir')) {
    const own = [...subject.childNodes]
      .filter((n) => n.nodeType === 3)
      .map((n) => n.textContent)
      .join('');
    subject.setAttribute('dir', textDir(own));
  }
  // each part takes the direction of its own text, like Gmail: an Arabic message
  // reads right-to-left in an English UI and an English one left-to-right in Arabic. Elements
  // inside an HTML part that carry the sender's own dir keep it (an inner dir always wins).
  for (const el of document.querySelectorAll(
    '#messagebody div.message-part > div.pre, #messagebody div.message-part > pre, #messagebody div.message-htmlpart'
  )) {
    if (!el.hasAttribute('dir')) el.setAttribute('dir', 'auto');
  }
  const img = document.querySelector('#message-header img.contactphoto');
  if (!img) return;
  const { name, email: addr } = parseSender(
    document.querySelector('#message-header .header-summary .adr .rcmContactAddress') ||
      document.querySelector('#message-header .header-summary .adr')
  );
  const fallback = document.createElement('span');
  fallback.className = 'contactphoto gm-avatar-initial gm-msg-avatar';
  avatar(fallback, name || '?');
  if (addr) fallback.dataset.email = addr;
  const isPlaceholder = () =>
    /contactpic|contactgroup/.test(img.getAttribute('src') || '') ||
    (img.complete && img.naturalWidth === 0);
  const settle = () => {
    if (isPlaceholder()) {
      img.replaceWith(fallback);
    } else {
      img.classList.add('gm-loaded');
    }
  };
  if (img.complete) settle();
  else {
    img.addEventListener('load', settle, { once: true });
    img.addEventListener('error', () => img.replaceWith(fallback), { once: true });
  }
}

export const mailUI = {
  showPanel,
  init() {
    const rc = window.rcmail;
    if (!rc || rc.env.task !== 'mail') return;

    rc.addEventListener('insertrow', (e) => {
      decorateRow(e.row);
      syncDateWidth();
    });
    rc.addEventListener('listupdate', syncDateWidth);
    rc.addEventListener('menu-open', (p) => {
      if (p?.name === 'messagelistmenu') return openListOptions();
      return undefined;
    });
    if (['show', 'preview', 'print'].includes(rc.env.action)) decorateMessageHeader();
    // Core has no event for a row's read state: set_message() is where every path ends (the
    // hover action, the toolbar's Mark menu, opening a message, server updates).
    const coreSetMessage = rc.set_message;
    if (typeof coreSetMessage === 'function') {
      rc.set_message = function (uid, flag, status) {
        const result = coreSetMessage.call(this, uid, flag, status);
        syncReadAction(uid);
        return result;
      };
    }

    // back buttons / panel switching on phones and full-page message view (action=show)
    document.addEventListener('click', (e) => {
      const a = e.target.closest('a.back-list-button, a.back-sidebar-button, a.task-menu-button');
      if (!a) return;
      e.preventDefault();
      if (a.classList.contains('back-sidebar-button')) showPanel('sidebar');
      else if (a.classList.contains('task-menu-button')) html.classList.toggle('nav-open');
      else if (!document.getElementById('layout-list') && a.closest('#layout-content')) {
        rc.command('list');
      } else showPanel('list');
    });

    rc.addEventListener('init', () => {
      const list = rc.message_list;
      if (list) {
        // Gmail: checkboxes are always visible
        list.enable_checkbox_selection();
        document.getElementById('messagelist')?.classList.add('withselection');
        // toolbar "Select" button = select-all toggle with tri-state glyph; its caret opens the menu
        const selBtn = document.querySelector('#messagelist-header a.select');
        const syncSel = () => {
          const total = Object.keys(list.rows || {}).length;
          const n = list.get_selection().length;
          selBtn?.classList.toggle('gm-all', total > 0 && n === total);
          selBtn?.classList.toggle('gm-some', n > 0 && n < total);
          selBtn?.classList.toggle('disabled', total === 0);
          document.getElementById('layout-list')?.classList.toggle('gm-has-selection', n > 0);
          const count = document.querySelector('.gm-selection-count');
          if (count) count.textContent = String(n);
        };
        if (selBtn) {
          selBtn.removeAttribute('data-popup');
          selBtn.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            rc.command(list.get_selection().length ? 'select-none' : 'select-all', 'page');
            syncSel();
          });
          const caret = document.createElement('a');
          caret.href = '#select-menu';
          caret.className = 'select-caret';
          caret.dataset.popup = 'listselect-menu';
          caret.title = selBtn.title;
          caret.innerHTML = '<span class="inner">▾</span>';
          selBtn.after(caret);
        }
        list.addEventListener('select', (l) => {
          syncSel();
          if (
            onSmallScreen() &&
            l.get_single_selection() &&
            !l.multi_selecting &&
            !rc.dummy_select &&
            rc.env.layout !== 'list'
          ) {
            showPanel('content');
          }
        });
        rc.addEventListener('listupdate', syncSel);
        rc.addEventListener('afterlist', syncSel);
      }
      if (rc.env.action === 'show' && onSmallScreen()) showPanel('content');
      else if (onSmallScreen()) showPanel('list');
    });

    // folder click on phones → list; any click outside the drawer closes it
    document.getElementById('mailboxlist')?.addEventListener('click', (e) => {
      if (onSmallScreen() && e.target.closest('a')) {
        html.classList.remove('nav-open');
        showPanel('list');
      }
    });
    document.addEventListener('pointerdown', (e) => {
      if (
        html.classList.contains('nav-open') &&
        !e.target.closest('#layout-menu, #nav-toggle, .task-menu-button')
      ) {
        html.classList.remove('nav-open');
      }
    });

    document.addEventListener('gm:layout', () => {
      if (!onSmallScreen()) {
        for (const id of ['layout-sidebar', 'layout-list', 'layout-content']) {
          document.getElementById(id)?.classList.add('selected');
        }
      } else {
        showPanel(rc.env.action === 'show' || rc.env.action === 'compose' ? 'content' : 'list');
      }
    });
  },
};
