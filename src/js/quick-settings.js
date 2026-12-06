// Quick settings: the header's gear opens a side panel, like Gmail's, instead of leaving the
// page. It holds the display choices that take effect at once: density (skin cookie, applied
// before first paint by layout.html), theme (theme.js, cookie colorMode) and conversation view
// (core's own list option, rcmail.set_list_options). "See all settings" runs core's settings
// command. Without JavaScript the gear is still the plain link to Settings.
import { theme } from './theme.js';

const html = document.documentElement;
const DENSITIES = ['default', 'comfortable', 'compact'];

// skin strings (skin/localization) and core strings; the fallback covers a missing export
function t(name, fallback) {
  const s = window.rcmail?.get_label?.(name);
  return s && s !== name ? s : fallback;
}

export function readDensity() {
  const m = document.cookie.match(/(?:^|;\s*)gmDensity=(default|comfortable|compact)/);
  return m ? m[1] : 'default';
}

function paintDensity(value) {
  for (const d of DENSITIES) html.classList.toggle(`density-${d}`, d === value && d !== 'default');
}

export function setDensity(value) {
  if (!DENSITIES.includes(value)) value = 'default';
  paintDensity(value);
  if (window.rcmail?.set_cookie) rcmail.set_cookie('gmDensity', value, false);
  else document.cookie = `gmDensity=${value}; path=/; max-age=31536000; SameSite=Lax`;
  // the message list measures its date column per row height
  window.dispatchEvent(new Event('resize'));
}

let panel = null;
let trigger = null;

function radioGroup(name, legend, options, current, onChange) {
  const fs = document.createElement('fieldset');
  fs.className = 'gm-qs-group';
  const lg = document.createElement('legend');
  lg.className = 'gm-qs-legend';
  lg.textContent = legend;
  fs.append(lg);
  for (const opt of options) {
    const row = document.createElement('label');
    row.className = 'gm-qs-option';
    const input = document.createElement('input');
    input.type = 'radio';
    input.name = name;
    input.value = opt.value;
    input.checked = opt.value === current;
    input.addEventListener('change', () => input.checked && onChange(opt.value));
    const text = document.createElement('span');
    text.className = 'gm-qs-option-text';
    text.textContent = opt.label;
    row.append(input, text);
    if (opt.thumb) row.append(opt.thumb);
    fs.append(row);
  }
  return fs;
}

// a small drawing of the list at that density (decorative)
function densityThumb(kind) {
  const el = document.createElement('span');
  el.className = `gm-qs-thumb gm-qs-thumb-${kind}`;
  el.setAttribute('aria-hidden', 'true');
  for (let i = 0; i < 3; i++) {
    const row = document.createElement('span');
    row.className = 'gm-qs-thumb-row';
    row.innerHTML = '<i></i><b></b>';
    el.append(row);
  }
  return el;
}

function build() {
  const rc = window.rcmail;
  panel = document.createElement('aside');
  panel.id = 'gm-quick-settings';
  panel.className = 'gm-qs';
  panel.setAttribute('role', 'dialog');
  panel.setAttribute('aria-modal', 'false');
  panel.setAttribute('aria-labelledby', 'gm-qs-title');
  panel.tabIndex = -1;

  const head = document.createElement('div');
  head.className = 'gm-qs-head';
  const title = document.createElement('h2');
  title.id = 'gm-qs-title';
  title.className = 'gm-qs-title';
  title.textContent = t('gm_quicksettings', 'Quick settings');
  const close = document.createElement('button');
  close.type = 'button';
  close.className = 'gm-icon-btn gm-qs-close';
  close.title = t('close', 'Close');
  close.setAttribute('aria-label', close.title);
  close.innerHTML = '<i class="ico ico-close" aria-hidden="true"></i>';
  close.addEventListener('click', () => quickSettings.close());
  head.append(title, close);

  const body = document.createElement('div');
  body.className = 'gm-qs-body';

  const all = document.createElement('button');
  all.type = 'button';
  all.className = 'gm-btn gm-btn-outlined gm-qs-all';
  all.textContent = t('gm_allsettings', 'See all settings');
  all.addEventListener('click', () => {
    quickSettings.close();
    rc?.command('settings');
  });
  body.append(all);

  body.append(
    radioGroup(
      'gm-qs-density',
      t('gm_density', 'Density'),
      DENSITIES.map((d) => ({
        value: d,
        label: t(`gm_density_${d}`, d.charAt(0).toUpperCase() + d.slice(1)),
        thumb: densityThumb(d),
      })),
      readDensity(),
      setDensity
    )
  );

  // theme choice only where the installation allows dark mode (layout.html marks it)
  if (html.hasAttribute('data-gm-themes')) {
    body.append(
      radioGroup(
        'gm-qs-theme',
        t('gm_theme', 'Theme'),
        [
          { value: 'auto', label: t('gm_theme_system', 'System default') },
          { value: 'light', label: t('lightmode', 'Light mode') },
          { value: 'dark', label: t('darkmode', 'Dark mode') },
        ],
        theme.mode,
        (mode) => theme.set(mode)
      )
    );
  }

  // conversation view: core's thread mode, only where the server can thread the list
  if (rc?.env?.task === 'mail' && rc.message_list && rc.env.threads) {
    const fs = document.createElement('fieldset');
    fs.className = 'gm-qs-group';
    const lg = document.createElement('legend');
    lg.className = 'gm-qs-legend';
    lg.textContent = t('gm_conversationview', 'Conversation view');
    const row = document.createElement('label');
    row.className = 'gm-qs-option gm-qs-switch';
    const input = document.createElement('input');
    input.type = 'checkbox';
    input.className = 'gm-switch';
    input.checked = !!rc.env.threading;
    input.addEventListener('change', () => {
      rc.set_list_options(null, rc.env.sort_col, rc.env.sort_order, input.checked ? 1 : 0);
    });
    const text = document.createElement('span');
    text.className = 'gm-qs-option-text';
    text.textContent = t('gm_conversationview_hint', 'Group messages of a conversation');
    row.append(text, input);
    fs.append(lg, row);
    body.append(fs);
  }

  panel.append(head, body);
  panel.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      e.stopPropagation();
      quickSettings.close();
    }
  });
  document.body.append(panel);
}

function onOutside(e) {
  if (!panel || panel.contains(e.target) || trigger?.contains(e.target)) return;
  // clicks inside an open portalled control (popup menu, select list) don't close the panel
  if (e.target.closest?.('.popupmenu, .gm-menu, .gm-select-list, .gm-dialog, .gm-modal')) return;
  quickSettings.close();
}

export const quickSettings = {
  get isOpen() {
    return !!panel && panel.classList.contains('gm-open');
  },

  open() {
    if (!panel) build();
    // reflect changes made elsewhere (theme cookie, list options dialog)
    for (const r of panel.querySelectorAll('input[name="gm-qs-theme"]')) {
      r.checked = r.value === theme.mode;
    }
    for (const r of panel.querySelectorAll('input[name="gm-qs-density"]')) {
      r.checked = r.value === readDensity();
    }
    const sw = panel.querySelector('.gm-qs-switch input');
    if (sw) sw.checked = !!window.rcmail?.env?.threading;
    panel.classList.add('gm-open');
    html.classList.add('gm-qs-open');
    trigger?.setAttribute('aria-expanded', 'true');
    panel.focus({ preventScroll: true });
    document.addEventListener('pointerdown', onOutside, true);
  },

  close() {
    if (!panel) return;
    panel.classList.remove('gm-open');
    html.classList.remove('gm-qs-open');
    trigger?.setAttribute('aria-expanded', 'false');
    document.removeEventListener('pointerdown', onOutside, true);
    if (panel.contains(document.activeElement)) trigger?.focus({ preventScroll: true });
  },

  toggle() {
    return this.isOpen ? this.close() : this.open();
  },

  init() {
    // layout.html paints the density before first paint; this covers installs without its script
    paintDensity(readDensity());
    // framed pages (preview, settings frames, compose popup) have no header
    trigger = document.querySelector('#layout-header .gm-icon-settings');
    if (!trigger) return;
    trigger.removeAttribute('onclick');
    trigger.setAttribute('aria-haspopup', 'dialog');
    trigger.setAttribute('aria-expanded', 'false');
    trigger.addEventListener('click', (e) => {
      e.preventDefault();
      this.toggle();
    });
  },
};
