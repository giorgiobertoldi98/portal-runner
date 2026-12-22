// DOM-based HUD and screens. Static text is in index.html (data-i18n keys); text set from here goes through tr().
import { tr } from '../i18n/i18n.js';
const $ = (id) => document.getElementById(id);

// a toast's fade-out (#toast's transition in style.css), then the pause before the next one
const TOAST_FADE = 450, TOAST_GAP = 1000;
const HEART = '<svg viewBox="0 0 24 24" width="22" height="22"><path d="M12 21s-7.5-4.6-10-9.2C.4 8.6 2.3 4.5 6.2 4.5c2.2 0 3.6 1.2 4.4 2.4h2.8c.8-1.2 2.2-2.4 4.4-2.4 3.9 0 5.8 4.1 4.2 7.3C19.5 16.4 12 21 12 21z"/></svg>';

const ICONS = {
  hand: '<svg viewBox="0 0 24 24" width="21" height="21"><path d="M8 13V5.5a1.5 1.5 0 0 1 3 0V11m0-1V4.5a1.5 1.5 0 0 1 3 0V11m0-5.5a1.5 1.5 0 0 1 3 0V13m0-4.5a1.5 1.5 0 0 1 3 0V15a7 7 0 0 1-7 7h-1a7 7 0 0 1-5.6-2.8L3.6 15a1.6 1.6 0 0 1 2.4-2z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round"/></svg>',
};

export class HUD {
  constructor() {
    this.el = {
      hud: $('hud'), gemCount: $('gem-count'), dropN: $('drop-n'), act: $('btn-act'), actLabel: $('act-label'), actIcon: $('btn-act').querySelector('.ico'), gemIcon: $('gem-icon'), dropIcon: $('drop-icon'), lives: $('lives'), level: $('level'), drop: $('btn-drop'), callChip: $('call-chip'), callText: $('call-text'), callBar: $('call-bar'),
      banner: $('banner'), bannerName: $('banner-name'),
      bannerTag: $('banner-tag'), toast: $('toast'), vignette: $('vignette'), fade: $('fade'),
      menu: $('screen-menu'), settings: $('screen-settings'), pause: $('screen-pause'), end: $('screen-end'), help: $('screen-help'), loading: $('screen-loading'), beyond: $('screen-beyond'),
      items: $('items'), itemLabel: $('item-label'), itemName: $('item-name'),
      mapBtn: $('btn-map'), noteBtn: $('btn-note'), endTitle: $('end-title'), endText: $('end-text'), endStats: $('end-stats'), joystick: $('joystick'),
    };
    this.test = $('btn-test');
    this.itemBtns = { note: this.el.noteBtn, map: this.el.mapBtn };   // item id -> its button
    this.bannerTimer = null;
    this.toastTimer = null;   // set while a toast shows, fades or waits out the gap after it
    this.toasts = [];         // waiting their turn
  }

  // overRun: the pause and controls cards sit over the dimmed run with the HUD behind them; from the menu the controls
  // card sits over the dimmed menu instead
  showScreen(name, overRun = name === 'pause' || name === 'help') {
    const overMenu = name === 'help' && !overRun;
    for (const k of ['menu', 'settings', 'pause', 'end', 'help', 'loading', 'beyond']) this.el[k].classList.toggle('hidden', k !== name && !(overMenu && k === 'menu'));
    this.el.hud.classList.toggle('hidden', name !== null && !overRun);
  }

  showing(name) { return !this.el[name].classList.contains('hidden'); }

  setAccent(css) { document.documentElement.style.setProperty('--accent', css); }

  setWorld(name) { this.el.level.textContent = name; }
  // a snapshot of this world's gem (ui/gemIcon.js): the counter's icon and the face of Drop gem
  setGemIcon(url) { this.el.gemIcon.src = url; this.el.dropIcon.src = url; }

  setGems(filled, quota, carrying, open) {
    this.el.gemCount.textContent = `${filled} / ${quota}`;
    // how many you carry shows only on Drop gem
    this.el.dropN.textContent = carrying ? String(carrying) : '';
    this.el.hud.classList.toggle('portal-open', open);
    this.el.hud.classList.toggle('no-gems', !quota);   // a world without gems: the chip is just its name
  }

  // radius in metres, k = 0..1 of max; found = gems inside the ring
  setCall(on, radius = 0, k = 0, found = 0, trail = false) {
    this.el.callChip.classList.toggle('show', on);
    if (!on) return;
    const r = Math.round(radius);
    this.el.callText.textContent = found ? tr('hud.answered', { count: found, r }) : trail ? tr('hud.nothingInRange') : tr('hud.callingRadius', { r });
    this.el.callBar.style.width = `${Math.round(k * 100)}%`;
  }

  // Your items (things you hold up to read: the note, the map), in the order you found them, and the selected one:
  // a slot bar on every device. Setting them shows nothing by itself (a world handing you items at its start
  // highlights none): the selection shows only when you pick one or one is introduced (flashItemLabel).
  setItems(ids, sel) {
    const key = ids.join() + '|' + sel;
    if (this.itemsKey === key) return;
    this.itemsKey = key;
    const box = this.el.items;
    box.classList.toggle('none', !ids.length);
    for (const [id, btn] of Object.entries(this.itemBtns)) {
      const i = ids.indexOf(id);
      btn.classList.toggle('show', i >= 0);
      btn.classList.toggle('sel', id === sel);
      btn.style.order = String(i);
    }
    box.classList.toggle('many', ids.length > 1);
    this.el.itemName.textContent = sel ? this.itemBtns[sel].getAttribute('aria-label') : '';
  }
  // the selection shows (the ring, the others dimmed, the name above the bar) only for a moment after you pick an item
  // or one is introduced; the rest of the time the bar sits quiet, though Space still knows which one is selected
  flashItemLabel(ms = 2600) {
    this.el.itemLabel.classList.add('show');
    this.el.items.classList.add('picking');
    clearTimeout(this.labelTimer);
    this.labelTimer = setTimeout(() => { this.el.itemLabel.classList.remove('show'); this.el.items.classList.remove('picking'); }, ms);
  }
  // an item met for the first time: its name above the bar for a few seconds and a short glow on its button
  introduce(btn) {
    this.el.itemName.textContent = btn.getAttribute('aria-label');
    this.flashItemLabel(3600);
    this.fresh(btn);
  }
  // a tool calling for attention until it's used (a new item that couldn't be held up the moment it was found):
  // a slow glow, and its name stays shown above the slot bar while it's selected
  attention(btn, on) {
    btn.classList.toggle('attn', !!on);
    this.el.items.classList.toggle('attn', !!this.el.items.querySelector('.tool.sel.attn'));
  }
  // a tool that just appeared glows and shows its name for a moment, so it's noticed
  fresh(btn) { btn.classList.remove('fresh'); void btn.offsetWidth; btn.classList.add('fresh'); }

  // the contextual action (e.g. "Take the map" next to the crate): { id, label, icon } or null
  setAction(a) {
    const id = a ? a.id : null;
    if (this.actId === id) return;
    this.actId = id;
    this.el.act.classList.toggle('show', !!a);
    if (!a) return;
    this.el.actLabel.textContent = a.label;
    this.el.act.setAttribute('aria-label', a.label);
    // taking an item shows that item's own icon, copied from its button so the two can never differ
    const item = this.itemBtns[a.icon];
    this.el.actIcon.innerHTML = item ? item.querySelector('svg').outerHTML : ICONS[a.icon] || ICONS.hand;
  }

  // a world's test button: { id, label, waiting }, or nothing
  setTest(b) {
    const id = b?.id ?? null;
    if (this.testId === id) return;
    this.testId = id;
    this.test.classList.toggle('hidden', !b);
    if (!b) return;
    this.test.firstElementChild.textContent = b.label;
    this.test.classList.toggle('waiting', b.waiting);
  }

  setDrop(on) {
    if (on && !this.dropTaught) { this.dropTaught = true; this.fresh(this.el.drop); }
    this.el.drop.classList.toggle('show', on);
  }

  setLives(n, max) {
    let html = '';
    for (let i = 0; i < max; i++) html += `<span class="heart ${i < n ? '' : 'lost'}">${HEART}</span>`;
    this.el.lives.innerHTML = html;
  }

  showBanner(name, tag) {
    this.el.bannerName.textContent = name;
    this.el.bannerTag.textContent = tag;
    this.el.banner.classList.add('show');
    clearTimeout(this.bannerTimer);
    this.bannerTimer = setTimeout(() => this.el.banner.classList.remove('show'), 3600);
  }

  // Toasts never replace each other: one waiting while another shows is queued, and appears one second after the
  // previous has faded out, in the order they came.
  toast(msg, ms = 2600) {
    this.toasts.push({ msg, ms });
    if (!this.toastTimer) this.nextToast();
  }
  nextToast() {
    const t = this.toasts.shift();
    if (!t) { this.toastTimer = null; return; }
    this.el.toast.textContent = t.msg;
    this.el.toast.classList.add('show');
    this.toastTimer = setTimeout(() => {
      this.el.toast.classList.remove('show');
      this.toastTimer = setTimeout(() => this.nextToast(), TOAST_FADE + TOAST_GAP);
    }, t.ms);
  }
  // a new world or the menu: nothing left over from before
  clearToasts() {
    clearTimeout(this.toastTimer);
    this.toastTimer = null; this.toasts = [];
    this.el.toast.classList.remove('show');
  }

  setDanger(k) { this.el.vignette.style.opacity = String(Math.min(1, k * 1.1)); }

  fade(on, color = '#000') {
    this.el.fade.style.background = color;
    this.el.fade.classList.toggle('on', on);
  }

  // the end of a run: caught with no lives left (a run never ends in a win: the way on is the path not yet drawn)
  showEnd(text, stats) {
    this.el.endTitle.textContent = tr('end.lose');
    this.el.endText.textContent = text;
    this.el.endStats.innerHTML = stats.map(([k, v]) => `<div><span>${k}</span><b>${v}</b></div>`).join('');
    this.showScreen('end');
  }

  // the path not yet drawn (markup from ui/beyondArt.js; the title already translated)
  showBeyond({ title, stats, art, backdrop }) {
    $('beyond-title').textContent = title;
    $('beyond-stats').innerHTML = stats.map(([k, v]) => `<div><span>${k}</span><b>${v}</b></div>`).join('');
    $('beyond-pic').innerHTML = art;
    $('beyond-bg').innerHTML = backdrop;
    this.showScreen('beyond');
  }

  setTouch(on) { document.body.classList.toggle('touch', on); }
}
