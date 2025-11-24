// home.js: personalize homepage if logged in
window.addEventListener('DOMContentLoaded', async () => {
  const userBox = document.getElementById('userBox');
  const actions = document.getElementById('actions');
  const usernameSpan = document.getElementById('username');
  const logoutBtn = document.getElementById('logoutBtn');
  const welcomeTitle = document.getElementById('welcomeTitle');
  const welcomeSubtitle = document.getElementById('welcomeSubtitle');

  try {
    const res = await fetch('/api/me');
    const j = await res.json();
    if (j.user && j.user.username) {
      // mark page as logged-in (CSS will show the top logout button)
      document.body.classList.add('logged-in');
      userBox.style.display = '';
      actions.style.display = 'none';
      usernameSpan.textContent = j.user.username;
      welcomeTitle.textContent = 'Welcome!';
      welcomeSubtitle.textContent = 'You are logged in.';
      // show profile link
      const navProfile = document.getElementById('navProfile');
      if (navProfile) navProfile.classList.remove('hidden');
    }
  } catch (err) {
    // ignore
  }

  // Modal logic
  const logoutModal = document.getElementById('logoutModal');
  const confirmLogout = document.getElementById('confirmLogout');
  const cancelLogout = document.getElementById('cancelLogout');
  const topLogout = document.getElementById('topLogout');

  function showLogoutModal() {
    if (logoutModal) logoutModal.classList.add('show');
  }
  function hideLogoutModal() {
    if (logoutModal) logoutModal.classList.remove('show');
  }
  async function doLogout() {
    hideLogoutModal();
    try {
      await fetch('/api/logout', { method: 'POST' });
    } finally {
      document.body.classList.remove('logged-in');
      location.reload();
    }
  }
  if (logoutBtn) {
    logoutBtn.addEventListener('click', showLogoutModal);
  }
  if (topLogout) {
    topLogout.addEventListener('click', showLogoutModal);
  }
  if (confirmLogout) {
    confirmLogout.addEventListener('click', doLogout);
  }
  if (cancelLogout) {
    cancelLogout.addEventListener('click', hideLogoutModal);
  }
});
