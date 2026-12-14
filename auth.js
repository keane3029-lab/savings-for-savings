const authForm = document.getElementById("auth-form");
const authEmail = document.getElementById("auth-email");
const authStatus = document.getElementById("auth-status");
const signOutBtn = document.getElementById("sign-out");

authForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const email = authEmail.value.trim();
  if (!email) return;

  const { error } = await db.auth.signInWithOtp({
    email,
    options: { emailRedirectTo: window.location.href },
  });

  authStatus.textContent = error
    ? error.message
    : "check your email for the sign in link";
});

signOutBtn.addEventListener("click", async () => {
  await db.auth.signOut();
});

db.auth.onAuthStateChange((_event, session) => {
  if (session) {
    authStatus.textContent = `signed in as ${session.user.email}`;
    authForm.hidden = true;
    signOutBtn.hidden = false;
  } else {
    authStatus.textContent = "not signed in";
    authForm.hidden = false;
    signOutBtn.hidden = true;
  }
});
