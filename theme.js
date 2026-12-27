// Apply the saved preference before the stylesheet paints the first frame.
(() => {
  const root = document.documentElement;
  const key = 'sumith.appearance';
  const dark = matchMedia('(prefers-color-scheme: dark)');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const meta = document.querySelector('meta[name="theme-color"]');
  const valid = value => ['light', 'dark', 'system'].includes(value) ? value : 'system';
  let preference = 'system';
  try { preference = valid(localStorage.getItem(key)); } catch {}
  function paint() {
    const isDark = preference === 'system' ? dark.matches : preference === 'dark';
    root.dataset.theme = isDark ? 'dark' : 'light';
    root.style.colorScheme = root.dataset.theme;
    meta.content = isDark ? '#100f10' : '#f9f3e8';
  }
  paint();

  document.addEventListener('DOMContentLoaded', () => {
    const trigger = document.querySelector('#appearance');
    const group = document.querySelector('#choices');
    const buttons = Array.from(group.querySelectorAll('button'));
    function describe() {
      const label = preference[0].toUpperCase() + preference.slice(1);
      document.querySelector('#mode-name').textContent = label;
      const description = 'Theme — ' + label + (preference === 'system' ? ' (' + root.dataset.theme + ')' : '');
      trigger.setAttribute('aria-label', description);
      trigger.title = description;
      buttons.forEach(btn => btn.setAttribute('aria-pressed', String(btn.dataset.modeChoice === preference)));
    }
    function change(value) {
      preference = valid(value);
      const update = () => {
        paint();
        describe();
        window.dispatchEvent(new Event('portfolio-theme'));
      };
      if (reduced.matches || !document.startViewTransition) update();
      else document.startViewTransition(update);
    }
    function open(show, focus = false) {
      group.hidden = !show;
      trigger.setAttribute('aria-expanded', String(show));
      if (focus) (show ? group.querySelector('[aria-pressed="true"]') : trigger).focus({preventScroll:true});
    }
    trigger.onclick = () => open(group.hidden, true);
    buttons.forEach(button => button.onclick = () => {
      const selected = button.dataset.modeChoice;
      open(false, true);
      try { localStorage.setItem(key, selected); } catch {}
      if (preference !== selected) change(selected);
    });
    document.addEventListener('click', e => {
      if (!e.target.closest('.appearance')) open(false);
    });
    document.addEventListener('focusin', e => {
      if (!e.target.closest('.appearance')) open(false);
    });
    document.addEventListener('keydown', e => {
      if (group.hidden) return;
      if (e.key === 'Escape') open(false, true);
      if (['ArrowUp','ArrowDown'].includes(e.key)) {
        e.preventDefault();
        const index = buttons.indexOf(document.activeElement);
        buttons[(index + (e.key === 'ArrowDown' ? 1 : 2)) % 3].focus();
      }
    });
    dark.addEventListener('change', () => { if (preference === 'system') change('system'); });
    window.addEventListener('storage', e => { if (e.key === key || e.key === null) change(e.newValue); });
    describe();
  });
})();
