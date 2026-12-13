const loginForm = document.querySelector("#loginForm");
const passwordInput = document.querySelector("#password");
const loginStatus = document.querySelector("#loginStatus");
const loginPanel = document.querySelector("#loginPanel");
const inboxPanel = document.querySelector("#inboxPanel");
const logoutButton = document.querySelector("#logout");
const messagesEl = document.querySelector("#messages");

async function loadMessages() {
  const response = await fetch("/api/admin/messages");

  if (!response.ok) {
    throw new Error("Could not load messages.");
  }

  const data = await response.json();
  messagesEl.replaceChildren();

  if (!data.messages.length) {
    messagesEl.textContent = "No messages yet.";
    return;
  }

  data.messages.forEach((item) => {
    const card = document.createElement("article");
    const message = document.createElement("p");
    const sender = document.createElement("p");
    const date = document.createElement("small");

    message.textContent = item.message;
    sender.textContent = item.senderName
      ? `Sender: ${item.senderName} (identified voluntarily)`
      : "Sender chose to remain anonymous";

    date.textContent = new Date(item.createdAt).toLocaleString();

    card.append(message, sender, date);
    messagesEl.append(card);
  });
}

loginForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  loginStatus.textContent = "Logging in...";

  try {
    const response = await fetch("/api/admin/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password: passwordInput.value })
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || "Login failed.");
    }

    loginPanel.hidden = true;
    inboxPanel.hidden = false;
    await loadMessages();
  } catch (error) {
    loginStatus.textContent = error.message;
  }
});

logoutButton.addEventListener("click", async () => {
  await fetch("/api/admin/logout", { method: "POST" });
  inboxPanel.hidden = true;
  loginPanel.hidden = false;
  loginForm.reset();
});
