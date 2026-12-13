const loginPanel = document.querySelector("#loginPanel");
const inboxPanel = document.querySelector("#inboxPanel");
const messagesEl = document.querySelector("#messages");

async function checkLogin() {
  const r = await fetch("/api/admin/status");
  const data = await r.json();
  loginPanel.hidden = data.loggedIn;
  inboxPanel.hidden = !data.loggedIn;
  if (data.loggedIn) loadMessages();
}
async function loadMessages() {
  const r = await fetch("/api/admin/messages");
  if (!r.ok) return;
  const messages = await r.json();
  messagesEl.replaceChildren();
  if (!messages.length) {
    const empty = document.createElement("p"); empty.className = "muted"; empty.textContent = "No messages yet.";
    messagesEl.append(empty); return;
  }
  for (const item of messages) {
    const card = document.createElement("article"); card.className = "message";
    const top = document.createElement("div"); top.className = "messageTop";
    const sender = document.createElement("strong");
    sender.textContent = item.identified ? `From: ${item.sender_name}` : "Anonymous sender";
    const date = document.createElement("time"); date.textContent = new Date(item.created_at + "Z").toLocaleString();
    top.append(sender, date);
    const body = document.createElement("p"); body.textContent = item.message;
    const del = document.createElement("button"); del.className = "danger"; del.textContent = "Delete";
    del.addEventListener("click", async () => {
      if (!confirm("Delete this message?")) return;
      const response = await fetch(`/api/admin/messages/${item.id}`, { method: "DELETE" });
      if (response.ok) loadMessages();
    });
    card.append(top, body, del); messagesEl.append(card);
  }
}
document.querySelector("#loginForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const status = document.querySelector("#loginStatus"); status.textContent = "Checking...";
  const r = await fetch("/api/login", { method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ password: document.querySelector("#password").value }) });
  const data = await r.json();
  if (!r.ok) { status.textContent = data.error || "Login failed."; return; }
  status.textContent = ""; checkLogin();
});
document.querySelector("#logout").addEventListener("click", async () => {
  await fetch("/api/logout", { method: "POST" }); checkLogin();
});
checkLogin();
