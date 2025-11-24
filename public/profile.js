window.addEventListener('DOMContentLoaded', async () => {
  const profileUsername = document.getElementById('profileUsername');
  const profileCreated = document.getElementById('profileCreated');
  const notLogged = document.getElementById('notLogged');
  const editBtn = document.getElementById('editBtn');
  const profileEdit = document.getElementById('profileEdit');
  const profileActions = document.getElementById('profileActions');
  const profileForm = document.getElementById('profileForm');
  const editName = document.getElementById('editName');
  const editUsername = document.getElementById('editUsername');
  const cancelEdit = document.getElementById('cancelEdit');
  const profileMsg = document.getElementById('profileMsg');
  try {
    const res = await fetch('/api/me', { credentials: 'same-origin' });
    let j;
    const ct = res.headers.get('content-type') || '';
    if (ct.includes('application/json')) {
      j = await res.json();
    } else {
      // non-JSON (HTML) response - show as error and treat as not logged
      console.warn('Non-JSON response from /api/me', await res.text());
      j = { user: null };
    }
    if (j.user && j.user.username) {
      profileUsername.textContent = j.user.username;
      // mark page as logged-in so header shows Logout and related actions
      document.body.classList.add('logged-in');
      const navProfile = document.getElementById('navProfile');
      if (navProfile) navProfile.classList.remove('hidden');
      const profileName = document.getElementById('profileName');
      if (profileName) profileName.textContent = j.user.name || '-';

      // populate edit form fields if present
      if (editName) editName.value = j.user.name || '';
      if (editUsername) editUsername.value = j.user.username || '';
    } else {
      notLogged.classList.remove('hidden');
      if (profileUsername) profileUsername.textContent = '-';
      if (profileCreated) profileCreated.textContent = '-';
    }
  } catch (err) {
    notLogged.classList.remove('hidden');
  }

  // Use modal-based logout confirmation (profile page)
  const topLogout = document.getElementById('topLogout');
  const logoutModal = document.getElementById('logoutModal');
  const confirmLogout = document.getElementById('confirmLogout');
  const cancelLogout = document.getElementById('cancelLogout');

  function showLogoutModal() {
    if (logoutModal) logoutModal.classList.add('show');
  }
  function hideLogoutModal() {
    if (logoutModal) logoutModal.classList.remove('show');
  }

  if (topLogout) {
    topLogout.addEventListener('click', (e) => {
      e.preventDefault();
      showLogoutModal();
    });
  }

  if (cancelLogout) {
    cancelLogout.addEventListener('click', (e) => {
      e.preventDefault();
      hideLogoutModal();
    });
  }

  if (confirmLogout) {
    confirmLogout.addEventListener('click', async (e) => {
      e.preventDefault();
      hideLogoutModal();
      try {
        await fetch('/api/logout', { method: 'POST', credentials: 'same-origin' });
      } finally {
        document.body.classList.remove('logged-in');
        location.href = '/';
      }
    });
  }

  // Edit flow
  if (editBtn && profileEdit && profileActions) {
    editBtn.addEventListener('click', () => {
      profileEdit.classList.remove('hidden');
      profileActions.classList.add('hidden');
      profileMsg.textContent = '';
    });
  }

  if (cancelEdit && profileEdit && profileActions) {
    cancelEdit.addEventListener('click', () => {
      profileEdit.classList.add('hidden');
      profileActions.classList.remove('hidden');
      profileMsg.textContent = '';
    });
  }

  if (profileForm) {
    profileForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      profileMsg.textContent = '';
      const payload = {
        username: editUsername.value ? String(editUsername.value).trim() : undefined,
        name: editName.value ? String(editName.value).trim() : ''
      };
      try {
        const r = await fetch('/api/me', { method: 'PATCH', credentials: 'same-origin', headers: { 'content-type': 'application/json' }, body: JSON.stringify(payload) });
        const ct = r.headers.get('content-type') || '';
        let data;
        if (ct.includes('application/json')) {
          data = await r.json();
        } else {
          // server returned HTML (likely a redirect/login page) - show text
          const text = await r.text();
          throw new Error(text || 'Unexpected response from server');
        }
        if (!r.ok) throw new Error(data.error || 'Update failed');
        // update UI
        const profileName = document.getElementById('profileName');
        const profileUsername = document.getElementById('profileUsername');
        if (profileName) profileName.textContent = data.user.name || '-';
        if (profileUsername) profileUsername.textContent = data.user.username || '-';
        profileEdit.classList.add('hidden');
        profileActions.classList.remove('hidden');
        profileMsg.textContent = '';
      } catch (err) {
        // try to present clean message from HTML if present
        let msg = err.message || 'Update failed';
        // if message looks like full HTML, show a friendly message
        if (msg.trim().startsWith('<')) msg = 'Server returned an HTML response (not authenticated or server error). Please reload and try again.';
        profileMsg.textContent = msg;
      }
    });
  }
});
