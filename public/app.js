const thread = document.getElementById("thread");
const chatForm = document.getElementById("chatForm");
const messageInput = document.getElementById("messageInput");
const messageTemplate = document.getElementById("messageTemplate");
const sourcesBox = document.getElementById("sourcesBox");

function addMessage(role, content, meta = "") {
  const node = messageTemplate.content.cloneNode(true);
  node.querySelector(".role").textContent = role;
  node.querySelector(".meta").textContent = meta;
  node.querySelector(".content").textContent = content;
  thread.append(node);
  thread.scrollTop = thread.scrollHeight;
}

function formatCitations(citations) {
  if (!citations.length) {
    return "No direct citations";
  }
  return citations.map((citation) => `${citation.title} (${citation.domain})`).join(", ");
}

async function fetchSources() {
  const res = await fetch("/api/sources");
  const data = await res.json();
  sourcesBox.textContent = `Knowledge base: ${data.map((doc) => doc.title).join(" | ")}`;
}

async function submitMessage(text) {
  addMessage("You", text, new Date().toLocaleTimeString());
  addMessage("Aurora", "Thinking...", "");

  const pending = thread.lastElementChild;

  try {
    const res = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message: text })
    });
    const data = await res.json();

    pending.querySelector(".content").textContent = data.response;
    pending.querySelector(".meta").textContent = `confidence: ${Math.round(data.confidence * 100)}% | ${formatCitations(data.citations)}`;
  } catch (error) {
    pending.querySelector(".content").textContent = "Request failed. Please retry.";
    pending.querySelector(".meta").textContent = "error";
  }
}

chatForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const text = messageInput.value.trim();
  if (!text) {
    return;
  }
  messageInput.value = "";
  await submitMessage(text);
});

document.querySelectorAll(".prompt").forEach((button) => {
  button.addEventListener("click", () => {
    const text = button.textContent.trim();
    messageInput.value = text;
    chatForm.dispatchEvent(new Event("submit", { cancelable: true }));
  });
});

fetchSources();
addMessage("Aurora", "Ask me for runbook guidance, release readiness, cost controls, or stakeholder messaging.", "ready");
