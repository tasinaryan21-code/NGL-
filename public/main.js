
const identify = document.querySelector("#identify");
const nameWrap = document.querySelector("#nameWrap");
const form = document.querySelector("#messageForm");
const statusEl = document.querySelector("#status");

identify.addEventListener("change", () => {
  nameWrap.hidden = !identify.checked;
  document.querySelector("#senderName").required = identify.checked;
});

form.addEventListener("submit", async (event) => {
  event.preventDefault();

  statusEl.textContent = "Sending...";

  const payload = {
    message: document.querySelector("#message").value,
    identify: identify.checked,
    senderName: document.querySelector("#senderName").value
  };

  try {
    const response = await fetch("/api/messages", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || "Could not send message.");
    }

    form.reset();
    nameWrap.hidden = true;
    statusEl.textContent = "Message sent. Thanks!";

  } catch (error) {
    statusEl.textContent = error.message;
  }
});
