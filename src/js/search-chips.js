// Search filter chips under the list header, like Gmail's after a search: "Unread", "Flagged",
// "With attachment" and a date chip. They drive core's own search objects (the search filter
// and date interval selects in mail.html's search options) and core's filter_mailbox(), so the
// query, scope and paging stay core's; labels are core's option texts in the user's language.
// Shown while a search or a filter is active.
import { open as openMenu, close as closeMenu } from './popup.js';

const label = (n, fallback) => {
  const s = window.rcmail?.get_label?.(n);
  return s && s !== n ? s : fallback;
};

// core's filter values (program/actions/mail/index.php search_filter)
const FILTERS = [
  (v) => v === 'UNSEEN',
  (v) => v === 'FLAGGED',
  (v) => /Content-Type multipart\/m/.test(v), // "With attachment"
];

function setSelect(sel, value) {
  sel.value = value;
  // custom dropdown wrappers (controls.js) follow the native select
  sel.dispatchEvent(new Event('change', { bubbles: true }));
}

export const searchChips = {
  init() {
    const rc = window.rcmail;
    const header = document.getElementById('messagelist-header');
    if (!rc || rc.env.task !== 'mail' || !header) return;
    // core keeps gui objects as element ids until rcmail.init() resolves them (the skin boots first)
    const resolve = (o, id) =>
      (typeof o === 'string' ? document.getElementById(o) : o) || document.getElementById(id);
    const filter = () => resolve(rc.gui_objects?.search_filter, 'searchfilter');
    const interval = () => resolve(rc.gui_objects?.search_interval, 's_interval');
    if (!filter()) return;

    const bar = document.createElement('div');
    bar.className = 'gm-search-chips';
    bar.setAttribute('role', 'toolbar');
    bar.setAttribute('aria-label', label('searchmod', 'Search modifiers'));
    bar.hidden = true;
    header.after(bar);

    const apply = () => rc.filter_mailbox(filter().value);

    // one chip per filter option core offers (exclusive, like core's single filter select)
    const chips = [];
    for (const test of FILTERS) {
      const opt = [...filter().options].find((o) => test(o.value));
      if (!opt) continue;
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = 'gm-chip';
      chip.setAttribute('aria-pressed', 'false');
      chip.innerHTML = '<i class="ico ico-check" aria-hidden="true"></i><span></span>';
      chip.querySelector('span').textContent = opt.textContent;
      chip.addEventListener('click', () => {
        setSelect(filter(), filter().value === opt.value ? 'ALL' : opt.value);
        apply();
      });
      chips.push({ chip, value: opt.value });
      bar.append(chip);
    }

    // date chip: a menu with core's interval options
    let dateChip = null;
    const sel = interval();
    if (sel) {
      dateChip = document.createElement('button');
      dateChip.type = 'button';
      dateChip.className = 'gm-chip gm-chip-menu';
      dateChip.innerHTML =
        '<span></span><i class="ico ico-arrow-drop-down" aria-hidden="true"></i>';
      const menu = document.createElement('div');
      menu.id = 'gm-interval-menu';
      menu.className = 'popupmenu';
      const ul = document.createElement('ul');
      ul.className = 'menu listing';
      ul.setAttribute('role', 'menu');
      for (const o of sel.options) {
        const li = document.createElement('li');
        li.setAttribute('role', 'none');
        const a = document.createElement('a');
        a.href = '#';
        a.setAttribute('role', 'menuitem');
        a.textContent = o.value ? o.textContent : label('gm_anytime', 'Any time');
        a.addEventListener('click', (e) => {
          e.preventDefault();
          closeMenu(menu.id);
          setSelect(sel, o.value);
          apply();
        });
        li.append(a);
        ul.append(li);
      }
      menu.append(ul);
      document.body.append(menu);
      dateChip.addEventListener('click', (e) => {
        e.preventDefault();
        openMenu(menu, dateChip, e);
      });
      bar.append(dateChip);
    }

    const sync = () => {
      const f = filter().value;
      const i = sel ? sel.value : '';
      for (const { chip, value } of chips) {
        const on = f === value;
        chip.classList.toggle('gm-on', on);
        chip.setAttribute('aria-pressed', on ? 'true' : 'false');
      }
      if (dateChip) {
        const o = [...sel.options].find((x) => x.value === i);
        dateChip.querySelector('span').textContent =
          i && o ? o.textContent : label('gm_anytime', 'Any time');
        dateChip.classList.toggle('gm-on', !!i);
      }
      bar.hidden = !(rc.env.search_request || (f && f !== 'ALL') || i);
      document.getElementById('layout-list')?.classList.toggle('gm-has-chips', !bar.hidden);
    };
    rc.addEventListener('listupdate', sync);
    rc.addEventListener('afterlist', sync);
    rc.addEventListener('init', sync);
    sync();
  },
};
