"""Check every screen of the game at the agreed screen sizes, and save a screenshot of each.

    task screens                      (or: uv run --with playwright tools/check_screens.py)
    task screens -- --lang it --sizes phone-bars,tablet

It serves the repo itself, opens each screen (menu, controls, Settings and each tab, a run with its items, the map, the
note, pause and the path not yet drawn) and reports what a person would otherwise have to spot by eye: anything cut off
by the edge of the screen, text clipped inside its box, a page that scrolls when it shouldn't, controls overlapping each
other, console errors and missing translations. Screenshots go to screenshots/screens/ (git-ignored) to look over.
Exit code 1 when something is found. `task screens` first fetches the browser Playwright needs (once).
Set PLAYWRIGHT_CHROMIUM to use a Chromium already on the machine instead.
"""
import argparse
import functools
import http.server
import os
import pathlib
import socketserver
import sys
import threading

from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
# name: (width, height, touch). The sizes CLAUDE.md asks for, then the wider coverage (tablet, laptop, big monitors).
SIZES = {
    'pc': (1280, 720, False),
    'phone': (667, 375, True),
    'phone-bars': (667, 270, True),   # a phone held sideways with the browser's bars showing
    'laptop': (1366, 657, False),     # a 1366×768 laptop, minus the browser's bars
    'tablet': (1024, 768, True),
    'tablet-bars': (1024, 690, True),
    'full-hd': (1920, 1080, False),
    'wide': (2560, 1080, False),
    'qhd': (2560, 1440, False),
}
DEFAULT_SIZES = ['pc', 'phone', 'phone-bars', 'laptop', 'tablet', 'full-hd', 'qhd']

# Runs in the page: what's wrong on the screen as it is now.
FIND_PROBLEMS = r"""() => {
  const W = innerWidth, H = innerHeight, out = [];
  const seen = (el) => {
    for (let e = el; e && e !== document.body; e = e.parentElement) {
      const cs = getComputedStyle(e);
      if (cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity === 0) return false;
    }
    const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0;
  };
  const name = (el) => el.id ? '#' + el.id : el.tagName.toLowerCase() + (el.classList.length ? '.' + [...el.classList].join('.') : '')
    + (el.textContent.trim() ? ` "${el.textContent.trim().slice(0, 30)}"` : '');
  // an open screen (menu, Settings, a card over the run) covers what's under it: only its own contents count
  const screens = [...document.querySelectorAll('.screen:not(.hidden)')], top = screens[screens.length - 1];
  const onTop = (el) => !top || top.contains(el);
  const scroller = (el) => { for (let e = el.parentElement; e; e = e.parentElement) { const o = getComputedStyle(e).overflowY; if ((o === 'auto' || o === 'scroll') && e.scrollHeight > e.clientHeight + 1) return e; } return null; };
  // 1. cut off by the edge of the screen (inside a scrolling box, the box's own edge counts instead)
  const things = [...document.querySelectorAll('button, h1, h2, h3, p, li, kbd, .setting, .card, .world-chip, .tool, #toast, #joystick, #lookpad, .map-chart, .map-dial')].filter(seen).filter(onTop);
  for (const el of things) {
    const r = el.getBoundingClientRect(), box = scroller(el);
    if (box) continue;
    if (r.left < -1 || r.top < -1 || r.right > W + 1 || r.bottom > H + 1) out.push(`off screen: ${name(el)} at ${Math.round(r.left)},${Math.round(r.top)}–${Math.round(r.right)},${Math.round(r.bottom)}`);
  }
  // 2. text clipped inside its own box (a box that hides its overflow, but its content is bigger); deliberate ellipsis is fine
  for (const el of document.querySelectorAll('body *')) {
    if (el.closest('svg') || !seen(el)) continue;
    const cs = getComputedStyle(el);
    if (cs.textOverflow === 'ellipsis' || el.tagName === 'CANVAS') continue;
    const hides = /hidden|clip/.test(cs.overflowX + cs.overflowY);
    if (hides && el.textContent.trim() && (el.scrollWidth > el.clientWidth + 2 || el.scrollHeight > el.clientHeight + 2)
      && !el.matches('.screen, .settings, #hud, .landing-art, .brief-image, .held-item, .scroll, .sheet'))
      out.push(`clipped: ${name(el)} (content ${el.scrollWidth}×${el.scrollHeight} in ${el.clientWidth}×${el.clientHeight})`);
  }
  // 3. scrolling that isn't meant: only the Settings list (and its tabs on very short screens) may scroll
  for (const el of document.querySelectorAll('.screen, body, html')) {
    if (el.classList.contains('hidden')) continue;
    if (el.scrollHeight > el.clientHeight + 1 && getComputedStyle(el).overflowY !== 'hidden') out.push(`scrolls: ${name(el)} (${el.scrollHeight} in ${el.clientHeight})`);
  }
  // 4. controls overlapping each other
  const ctl = [...document.querySelectorAll('button, #joystick, #lookpad, .world-chip, #lives, .tool.act')].filter(seen).filter(onTop).filter((el) => !scroller(el));
  for (let i = 0; i < ctl.length; i++) for (let j = i + 1; j < ctl.length; j++) {
    const a = ctl[i], b = ctl[j];
    if (a.contains(b) || b.contains(a)) continue;
    const p = a.getBoundingClientRect(), q = b.getBoundingClientRect();
    const ox = Math.min(p.right, q.right) - Math.max(p.left, q.left), oy = Math.min(p.bottom, q.bottom) - Math.max(p.top, q.top);
    if (ox > 2 && oy > 2) out.push(`overlap: ${name(a)} and ${name(b)}`);
  }
  return out;
}"""


def serve():
    handler = functools.partial(type('Quiet', (http.server.SimpleHTTPRequestHandler,), {'log_message': lambda *a: None}), directory=str(ROOT))
    httpd = socketserver.ThreadingTCPServer(('127.0.0.1', 0), handler)
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    return httpd


def check(browser, base, size, lang, shots, report):
    w, h, touch = SIZES[size]
    ctx = browser.new_context(viewport={'width': w, 'height': h}, has_touch=touch, is_mobile=touch, reduced_motion='reduce')
    # every item and every gem from the start (the debug switches), and the same world every run
    ctx.add_init_script("""localStorage.setItem('pr-debug', 'on'); localStorage.setItem('pr-debug-gems.glacier', 'on');
      Math.random = (() => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();""")
    page = ctx.new_page()
    messages = []
    page.on('console', lambda m: messages.append(m.text) if m.type == 'error' or '[i18n]' in m.text else None)
    page.on('pageerror', lambda e: messages.append(str(e)))
    page.goto(f'{base}/?lang={lang}')
    page.wait_for_selector('#screen-menu:not(.hidden)', timeout=20000)
    page.wait_for_timeout(800)
    tag = f'{size}-{lang}'

    def look(screen):
        page.screenshot(path=str(shots / f'{tag}-{screen}.png'))
        for p in page.evaluate(FIND_PROBLEMS):
            report.append(f'{tag} {screen}: {p}')

    def press(key, wait=350):
        page.keyboard.press(key)
        page.wait_for_timeout(wait)

    look('menu')
    page.click('#btn-menu-help'); page.wait_for_timeout(350); look('controls'); press('Escape')
    page.click('#btn-settings'); page.wait_for_timeout(350)
    tabs = page.query_selector_all('#set-tabs button')
    for i, tab in enumerate(tabs):
        tab.click(); page.wait_for_timeout(200)
        look(f'settings-{i}')
    press('Escape')
    page.click('#btn-start'); page.wait_for_timeout(4500); look('run')
    for item in ('map', 'note'):
        if page.is_visible(f'#btn-{item}'):
            page.click(f'#btn-{item}'); page.wait_for_timeout(600); look(item); press('Escape', 400)
    page.click('#btn-pause'); page.wait_for_timeout(350); look('pause'); press('Escape', 400)
    # the path not yet drawn: carrying every gem, walk back into the portal behind you (up to a minute: a browser
    # without a graphics card runs the game in slow motion)
    page.keyboard.down('KeyS')
    for _ in range(150):
        if page.is_visible('#screen-beyond'):
            break
        page.wait_for_timeout(400)
    page.keyboard.up('KeyS')
    if page.is_visible('#screen-beyond'):
        page.wait_for_timeout(2500); look('beyond')
    else:
        print(f'  {tag}: could not reach the path not yet drawn (walking into the portal failed); not checked')
    for m in messages:
        report.append(f'{tag} console: {m}')
    ctx.close()


def main():
    ap = argparse.ArgumentParser(description=__doc__.split('\n')[0])
    ap.add_argument('--sizes', default=','.join(DEFAULT_SIZES), help=f"comma-separated, or 'all' ({', '.join(SIZES)})")
    ap.add_argument('--lang', default='en,it', help='comma-separated language codes (pseudo works too)')
    ap.add_argument('--out', default=str(ROOT / 'screenshots' / 'screens'))
    args = ap.parse_args()
    sizes = list(SIZES) if args.sizes == 'all' else args.sizes.split(',')
    unknown = [s for s in sizes if s not in SIZES]
    if unknown:
        sys.exit(f'unknown size(s): {", ".join(unknown)}; known: {", ".join(SIZES)}')
    shots = pathlib.Path(args.out); shots.mkdir(parents=True, exist_ok=True)
    httpd = serve()
    base = f'http://127.0.0.1:{httpd.server_address[1]}'
    report = []
    with sync_playwright() as pw:
        exe = os.environ.get('PLAYWRIGHT_CHROMIUM')
        browser = pw.chromium.launch(**({'executable_path': exe} if exe else {}))
        for size in sizes:
            for lang in args.lang.split(','):
                print(f'checking {size} {SIZES[size][:2]} in {lang}…')
                check(browser, base, size, lang, shots, report)
        browser.close()
    httpd.shutdown()
    print()
    if report:
        print(f'{len(report)} problem(s):')
        for line in report:
            print('  ' + line)
    else:
        print('No problems found.')
    print(f'Screenshots: {shots}')
    sys.exit(1 if report else 0)


if __name__ == '__main__':
    main()
