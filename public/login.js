const loginPw = document.getElementById('loginPw');
const toggleLoginPw = document.getElementById('toggleLoginPw');
const loginEyeIcon = document.getElementById('loginEyeIcon');

if (toggleLoginPw && loginPw) {
  toggleLoginPw.addEventListener('click', () => {
    const isHidden = loginPw.type === 'password';
    loginPw.type = isHidden ? 'text' : 'password';
    loginEyeIcon.innerHTML = isHidden
      ? '<path stroke="#3b82f6" stroke-width="2" d="M1.5 12S5.5 5.5 12 5.5 22.5 12 22.5 12 18.5 18.5 12 18.5 1.5 12 1.5 12Z"/><circle cx="12" cy="12" r="3" stroke="#3b82f6" stroke-width="2"/><line x1="5" y1="19" x2="19" y2="5" stroke="#ef4444" stroke-width="2"/>'
      : '<path stroke="#3b82f6" stroke-width="2" d="M1.5 12S5.5 5.5 12 5.5 22.5 12 22.5 12 18.5 18.5 12 18.5 1.5 12 1.5 12Z"/><circle cx="12" cy="12" r="3" stroke="#3b82f6" stroke-width="2"/>';
  });
}
const form = document.getElementById('loginForm');
const msg = document.getElementById('msg');
const userInput = document.querySelector('#loginForm input[name="username"]') || document.querySelector('input[name="username"]');

function clientStripEmojiAndControl(s) {
  if (!s) return '';
  try {
    return String(s)
      .replace(/[\u{1F600}-\u{1F64F}\u{1F300}-\u{1F5FF}\u{1F680}-\u{1F6FF}\u2600-\u26FF\u2700-\u27BF\u{FE00}-\u{FE0F}\u{1F900}-\u{1F9FF}]/gu, '')
      .replace(/[\u0000-\u001F\u007F-\u009F]/g, '');
  } catch (e) {
    return String(s).replace(/[\u0000-\u001F\u007F-\u009F]/g, '');
  }
}

if (userInput) {
  userInput.addEventListener('input', () => {
    const cleaned = clientStripEmojiAndControl(userInput.value);
    if (cleaned !== userInput.value) {
      userInput.value = cleaned;
      msg.textContent = 'Invalid characters removed from username.';
      setTimeout(() => { if (msg.textContent === 'Invalid characters removed from username.') msg.textContent = ''; }, 2000);
    }
  });
}
const submitBtn = form.querySelector('button[type="submit"]');
let lockTimer = null;

function startLockCountdown(lockUntil) {
  // disable form
  const inputs = form.querySelectorAll('input');
  inputs.forEach(i => i.disabled = true);
  if (submitBtn) submitBtn.disabled = true;

  function update() {
    const now = Date.now();
    const left = lockUntil - now;
    if (left <= 0) {
      // re-enable
      inputs.forEach(i => i.disabled = false);
      if (submitBtn) submitBtn.disabled = false;
      msg.textContent = '';
      clearInterval(lockTimer);
      lockTimer = null;
      return;
    }
    const mins = Math.floor(left / 60000);
    const secs = Math.floor((left % 60000) / 1000).toString().padStart(2, '0');
    msg.textContent = `Account locked. Try again in ${mins}:${secs}`;
  }
  update();
  lockTimer = setInterval(update, 1000);
}

form.addEventListener('submit', async e=>{
  e.preventDefault();
  msg.textContent='';
  const data = new FormData(form);
  const payload = Object.fromEntries(data.entries());
  try{
    const res = await fetch('/api/login',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(payload)});
    const j = await res.json();
    if (!res.ok) {
      // handle lock response
      if (j.lockUntil) {
        startLockCountdown(Number(j.lockUntil));
        throw new Error(j.error || 'Account locked');
      }
      if (j.attemptsLeft !== undefined) {
        throw new Error((j.error || 'Invalid credentials') + ` (${j.attemptsLeft} attempts left)`);
      }
      throw new Error(j.error || 'Login failed');
    }
    msg.classList.add('success');
    msg.textContent = 'Logged in — redirecting...';
    setTimeout(()=> location.href='/', 600);
  }catch(err){
    msg.classList.remove('success');
    msg.textContent = err.message;
  }
});
