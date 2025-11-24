// darkmode.js: toggles dark mode
window.addEventListener('DOMContentLoaded', () => {
  const toggle = document.getElementById('darkToggle');
  if (!toggle) return;
  // restore previous mode
  if (localStorage.getItem('darkMode') === 'true') {
    document.body.classList.add('dark');
    toggle.textContent = '☀️';
  }
  // perform a quick auth check on every page to avoid UI flicker
  (async function(){
    try {
      const res = await fetch('/api/me', { credentials: 'same-origin' });
      const ct = res.headers.get('content-type') || '';
      if (ct.includes('application/json')) {
        const j = await res.json();
        if (j.user && j.user.username) {
          document.body.classList.add('logged-in');
          const navProfile = document.getElementById('navProfile');
          if (navProfile) navProfile.classList.remove('hidden');
          // Home button behaviour: on the homepage, show Home only when logged-in
          const navHome = document.querySelector('.nav a[href="/"]');
          if (navHome) {
            if (location.pathname === '/' || location.pathname === '/index.html') {
              navHome.classList.remove('hidden');
            } else {
              // on other pages keep Home visible so users can navigate back
              navHome.classList.remove('hidden');
            }
          }
        }
      }
    } catch (err) {
      // ignore
    } finally {
      document.body.classList.add('auth-checked');
    }
  })();
  toggle.addEventListener('click', () => {
    const isDark = document.body.classList.toggle('dark');
    toggle.textContent = isDark ? '☀️' : '🌙';
    localStorage.setItem('darkMode', isDark ? 'true' : 'false');
  });
});
