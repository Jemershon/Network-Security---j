const form = document.getElementById('registerForm');
const pw = document.getElementById('pw');
const togglePw = document.getElementById('togglePw');
const eyeIcon = document.getElementById('eyeIcon');
const nameInput = document.querySelector('input[name="name"]');
const userInput = document.querySelector('input[name="username"]');
const removeHint = () => {};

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

function attachSanitizer(input) {
  if (!input) return;
  input.addEventListener('input', () => {
    const cleaned = clientStripEmojiAndControl(input.value);
    if (cleaned !== input.value) {
      input.value = cleaned;
      const msg = document.getElementById('msg');
      if (msg) {
        msg.textContent = 'Some characters were removed from your input.';
        setTimeout(() => { if (msg.textContent === 'Some characters were removed from your input.') msg.textContent = ''; }, 2200);
      }
    }
  });
}

if (togglePw && pw) {
  togglePw.addEventListener('click', () => {
    const isHidden = pw.type === 'password';
    pw.type = isHidden ? 'text' : 'password';
    eyeIcon.innerHTML = isHidden
      ? '<path stroke="#3b82f6" stroke-width="2" d="M1.5 12S5.5 5.5 12 5.5 22.5 12 22.5 12 18.5 18.5 12 18.5 1.5 12 1.5 12Z"/><circle cx="12" cy="12" r="3" stroke="#3b82f6" stroke-width="2"/><line x1="5" y1="19" x2="19" y2="5" stroke="#ef4444" stroke-width="2"/>'
      : '<path stroke="#3b82f6" stroke-width="2" d="M1.5 12S5.5 5.5 12 5.5 22.5 12 22.5 12 18.5 18.5 12 18.5 1.5 12 1.5 12Z"/><circle cx="12" cy="12" r="3" stroke="#3b82f6" stroke-width="2"/>';
  });
}

attachSanitizer(nameInput);
attachSanitizer(userInput);

const strength = document.getElementById('strength');
const msg = document.getElementById('msg');
const pwHint = document.getElementById('pwHint');

function getPasswordFeedback(p) {
  const feedback = [];
  if (p.length < 8) feedback.push('at least 8 characters');
  if (!/[A-Z]/.test(p)) feedback.push('an uppercase letter');
  if (!/[a-z]/.test(p)) feedback.push('a lowercase letter');
  if (!/\d/.test(p)) feedback.push('a number');
  if (!/[^A-Za-z0-9]/.test(p)) feedback.push('a symbol');
  return feedback;
}

function scorePassword(p){
  let score = 0;
  if (p.length >= 8) score++;
  if (/[A-Z]/.test(p)) score++;
  if (/[a-z]/.test(p)) score++;
  if (/\d/.test(p)) score++;
  if (/[^A-Za-z0-9]/.test(p)) score++;
  return Math.min(score,4);
}

pw.addEventListener('input', ()=>{
  const val = pw.value;
  const s = scorePassword(val);
  strength.value = s;
  const feedback = getPasswordFeedback(val);
  if (val.length === 0) {
    pwHint.textContent = 'Use at least 8 characters, upper & lower case, number, and symbol.';
    pwHint.style.color = '';
  } else if (feedback.length === 0) {
    pwHint.textContent = 'Strong password!';
    pwHint.style.color = 'var(--success)';
  } else {
    pwHint.textContent = 'Add ' + feedback.join(', ');
    pwHint.style.color = 'var(--danger)';
  }
});

form.addEventListener('submit', async (e)=>{
  e.preventDefault();
  msg.textContent='';
  msg.classList.remove('success');
  const data = new FormData(form);
  const password = data.get('password');
  const name = data.get('name') ? String(data.get('name')).trim() : '';
  if (!name) {
    msg.textContent = 'Please provide your name.';
    return;
  }
  if (name.length > 100) {
    msg.textContent = 'Name is too long (max 100 characters).';
    return;
  }
  const feedback = getPasswordFeedback(password);
  if (feedback.length > 0) {
    msg.textContent = 'Password needs ' + feedback.join(', ');
    return;
  }
  const payload = {
    username: data.get('username'),
    password,
    name
  };
  try{
    const res = await fetch('/api/register',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(payload)});
    const j = await res.json();
    if (!res.ok) throw new Error(j.error || 'Failed');
    msg.classList.add('success');
    msg.textContent = 'Account created. Redirecting...';
    setTimeout(()=> location.href='/', 1000);
  }catch(err){
    msg.textContent = err.message;
  }
});
