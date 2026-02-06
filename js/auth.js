// Login page logic (demo admin auth)
(function () {
  const $ = (id) => document.getElementById(id);

  GS.syncCartBadge();

  const form = $("loginForm");
  const messageBox = $("message");
  const username = $("username");
  const password = $("password");

  const DEMO_USER = "admin";
  const DEMO_PASS = "1234";

  if (GS.isAdmin()) {
    window.location.href = "admin.html";
    return;
  }

  form.addEventListener("submit", (e) => {
    e.preventDefault();

    const u = (username.value || "").trim();
    const p = (password.value || "").trim();

    if (!u || !p) return GS.showMessage(messageBox, "Please enter username and password.", "err");

    if (u === DEMO_USER && p === DEMO_PASS) {
      GS.setAdminSession(true);
      GS.showMessage(messageBox, "Login successful. Redirecting…", "ok");
      setTimeout(() => { window.location.href = "admin.html"; }, 600);
      return;
    }

    GS.showMessage(messageBox, "Wrong credentials. Try admin / 1234.", "err");
  });
})();
