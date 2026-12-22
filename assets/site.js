// Shared behaviour: dark mode, the phone menu, saved quiz scores, topic search.
(() => {
  const root = document.documentElement;
  const store = {
    get(key) { try { return JSON.parse(localStorage.getItem(key)); } catch { return null; } },
    set(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* private window */ } }
  };

  // Dark mode: follow the device until the visitor chooses.
  const themeBtn = document.querySelector('.sb-theme');
  const deviceDark = matchMedia('(prefers-color-scheme: dark)');
  const isDark = () => root.dataset.theme ? root.dataset.theme === 'dark' : deviceDark.matches;
  const label = () => { themeBtn.textContent = isDark() ? 'Light mode' : 'Dark mode'; };
  themeBtn.addEventListener('click', () => {
    root.dataset.theme = isDark() ? 'light' : 'dark';
    store.set('mlprep-theme', root.dataset.theme);
    label();
  });
  deviceDark.addEventListener('change', label);
  label();

  // Lessons menu on phones.
  const menuBtn = document.querySelector('.sb-menu');
  const links = document.querySelector('.sb-links');
  const setMenu = open => { links.classList.toggle('open', open); menuBtn.setAttribute('aria-expanded', open); };
  menuBtn.addEventListener('click', () => setMenu(!links.classList.contains('open')));
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && links.classList.contains('open')) { setMenu(false); menuBtn.focus(); }
  });

  // Lesson pages: when a quiz is finished, keep the best score on this device.
  const lesson = document.body.dataset.lesson;
  const score = document.getElementById('score');
  if (lesson && score) {
    new MutationObserver(() => {
      const m = score.textContent.match(/^(\d+) right, (\d+) of (\d+)/);
      if (!m || m[2] !== m[3]) return;
      const all = store.get('mlprep-quiz') || {};
      if (!all[lesson] || +m[1] > all[lesson][0]) {
        all[lesson] = [+m[1], +m[3]];
        store.set('mlprep-quiz', all);
      }
    }).observe(score, { childList: true, characterData: true, subtree: true });
  }

  // Home page: show the saved scores.
  const showScores = () => {
    const saved = store.get('mlprep-quiz') || {};
    document.querySelectorAll('[data-score]').forEach(el => {
      const s = saved[el.dataset.score];
      el.hidden = !s;
      if (s) el.textContent = `Your best quiz: ${s[0]} of ${s[1]}`;
    });
  };
  showScores();
  addEventListener('pageshow', showScores);

  // Home page: topic search.
  const find = document.getElementById('find');
  if (find) {
    const groups = [...document.querySelectorAll('.topics > div')];
    const count = document.getElementById('found');
    const plain = s => s.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
    find.addEventListener('input', () => {
      const words = plain(find.value).split(' ').filter(Boolean);
      let n = 0;
      groups.forEach(g => {
        let any = 0;
        g.querySelectorAll('li').forEach(li => {
          const text = plain(li.textContent + ' ' + (li.dataset.also || ''));
          li.hidden = !words.every(w => text.includes(w));
          if (!li.hidden) any++;
        });
        g.hidden = !any;
        n += any;
      });
      count.textContent = !words.length ? '' : n ? `${n} ${n === 1 ? 'topic' : 'topics'} found` : 'No topic matches. Try a shorter word, such as "margin" or "recall".';
    });
  }
})();
