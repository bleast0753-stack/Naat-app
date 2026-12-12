// Supabase Auth requires an email for password accounts. This maps a username to
// a reserved, non-deliverable address internally so the app only asks for a name and password.
const authForm = document.querySelector('#loginForm');
authForm.innerHTML = `<label for="displayName">Username</label>
  <input id="displayName" maxlength="30" required autocomplete="username" placeholder="3–30 letters, numbers, . _ -">
  <label for="accountPassword">Password</label>
  <input id="accountPassword" type="password" minlength="8" required autocomplete="current-password" placeholder="At least 8 characters">
  <button id="accountSubmit" class="primary" type="submit">Sign in</button>
  <button id="accountMode" class="cancel" type="button">Create account</button>
  <small id="authHint">Use the same username and password on another device. Password recovery is unavailable without an email.</small>`;

let authMode = 'signin';
const usernameInput = document.querySelector('#displayName');
const passwordInput = document.querySelector('#accountPassword');
function normalizeUsername(value) {
  return value.trim().toLowerCase().replace(/\s+/g, '.');
}
function updateAuthMode() {
  const signingUp = authMode === 'signup';
  passwordInput.autocomplete = signingUp ? 'new-password' : 'current-password';
  translateAuthLabels();
}
function translateAuthLabels() {
  const words = {
    en: ['Username','Password','Sign in','Create account','I already have an account','Choose a unique username and remember your password. There is no email-based password reset.','Use the same username and password on another device. Password recovery is unavailable without an email.'],
    rom: ['Username','Password','Sign in','Account banayein','Mera account pehle se hai','Naya username chunein aur password yaad rakhein. Email se password reset nahi hoga.','Doosre device par bhi yahi username aur password use karein. Email na hone ki wajah se password reset nahi ho sakta.'],
    ur: ['صارف نام','پاس ورڈ','سائن اِن','اکاؤنٹ بنائیں','میرا اکاؤنٹ پہلے سے ہے','نیا صارف نام چنیں اور پاس ورڈ یاد رکھیں۔ ای میل سے پاس ورڈ بحال نہیں ہوگا۔','دوسرے آلے پر بھی یہی صارف نام اور پاس ورڈ استعمال کریں۔ ای میل نہ ہونے سے پاس ورڈ بحال نہیں ہوسکتا۔']
  }[lang] || ['Username','Password','Sign in','Create account','I already have an account','',''];
  authForm.querySelector('label[for="displayName"]').textContent = words[0];
  authForm.querySelector('label[for="accountPassword"]').textContent = words[1];
  document.querySelector('#accountSubmit').textContent = authMode === 'signup' ? words[3] : words[2];
  document.querySelector('#accountMode').textContent = authMode === 'signup' ? words[4] : words[3];
  document.querySelector('#authHint').textContent = authMode === 'signup' ? words[5] : words[6];
}
document.querySelector('#accountMode').onclick = () => {
  authMode = authMode === 'signup' ? 'signin' : 'signup';
  updateAuthMode();
};
updateAuthMode();
const renderWithAuth = render;
render = function (id) { renderWithAuth(id); translateAuthLabels(); };
authForm.onsubmit = async event => {
  event.preventDefault();
  if (!cloud) return toast('Supabase is not configured');
  const username = normalizeUsername(usernameInput.value);
  const password = passwordInput.value;
  if (!/^[a-z0-9._-]{3,30}$/.test(username)) {
    return toast('Use 3–30 letters, numbers, dots, underscores, or hyphens for the username');
  }
  if (password.length < 8) return toast('Use a password with at least 8 characters');
  const email = `${username}@accounts.noor.invalid`;
  try {
    let result;
    if (authMode === 'signup') {
      result = await cloud.auth.signUp({ email, password, options: { data: { display_name: usernameInput.value.trim() } } });
      if (result.error) throw result.error;
      if (!result.data.session) return toast('Account created. Email confirmation must be disabled in Supabase to sign in without email.');
    } else {
      result = await cloud.auth.signInWithPassword({ email, password });
      if (result.error) throw result.error;
    }
    cloudUser = result.data.user;
    displayName = cloudUser.user_metadata?.display_name || usernameInput.value.trim();
    localStorage.setItem('noor-display-name', displayName);
    passwordInput.value = '';
    loginPanel.classList.remove('show');
    document.querySelector('#accountButton').textContent = displayName;
    await loadShared();
  } catch (error) {
    const msg = String(error?.message || '');
    toast(msg.includes('already registered') ? 'That username already exists. Sign in instead.' : msg.includes('Invalid login') ? 'Username or password is incorrect.' : 'Account action failed. Check the Supabase Auth settings.');
  }
};


// Keep one user's private local cache from moving into another account.
const loadSharedBeforeUserIsolation = loadShared;
loadShared = async function () {
  naats = naats.filter(item => !item.owner_id);
  await loadSharedBeforeUserIsolation();
};

document.querySelector('#accountButton').onclick = async () => {
  if (!cloudUser) {
    authMode = 'signin';
    updateAuthMode();
    return showLogin();
  }
  if (!confirm(`Sign out ${displayName}?`)) return;
  const { error } = await cloud.auth.signOut();
  if (error) return toast('Could not sign out');
  localStorage.removeItem('noor-display-name');
  location.reload();
};
