/*
 * Cliente do chat.
 * Ajuste API_URL para a URL pública do serviço Flask no Render.
 */
const API_URL = "https://chatbot-brigada-de-incendio.onrender.com/api/chat";

// Referências aos elementos da interface.
const form = document.getElementById("chat-form");
const input = document.getElementById("message-input");
const messagesElement = document.getElementById("messages");
const sendButton = document.getElementById("send-button");
const clearButton = document.getElementById("clear-chat");
const charCount = document.getElementById("char-count");

// O histórico guarda apenas mensagens de usuário e assistente.
// A instrução system permanece exclusivamente no servidor.
let conversationHistory = [];
let isSending = false;

/**
 * Converte Markdown para HTML e sanitiza o resultado antes de inseri-lo.
 * Se as bibliotecas externas não carregarem, exibe texto puro com segurança.
 */
function renderSafeMarkdown(text) {
  if (window.marked && window.DOMPurify) {""
    const rawHtml = window.marked.parse(text, {
      breaks: true,
      gfm: true
    });
    return window.DOMPurify.sanitize(rawHtml, {
      USE_PROFILES: { html: true }
    });
  }

  // Fallback seguro: escapar caracteres HTML e preservar quebras de linha.
  const escaped = text.replace(/[&<>"']/g, (character) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;"
  })[character]);
  return escaped.replace(/\n/g, "<br>");
}

/** Adiciona uma mensagem ao histórico visual sem usar HTML não sanitizado. */
function addMessage(role, content, options = {}) {
  const isUser = role === "user";
  const article = document.createElement("article");
  article.className = `message ${isUser ? "user-message" : "assistant-message"}`;

  if (!isUser) {
    const avatar = document.createElement("div");
    avatar.className = "avatar";
    avatar.textContent = "B";
    article.appendChild(avatar);
  }

  const wrapper = document.createElement("div");
  wrapper.className = "message-content";

  const sender = document.createElement("span");
  sender.className = "sender";
  sender.textContent = isUser ? "Você" : "Assistente da Brigada";

  const bubble = document.createElement("div");
  bubble.className = "bubble";

  if (options.typing) {
    bubble.innerHTML = '<span class="typing" aria-label="Gerando resposta"><i></i><i></i><i></i></span>';
  } else if (isUser) {
    // Mensagens do usuário são sempre inseridas como texto puro.
    bubble.textContent = content;
  } else {
    bubble.innerHTML = renderSafeMarkdown(content);
  }

  wrapper.append(sender, bubble);
  article.appendChild(wrapper);
  messagesElement.appendChild(article);
  messagesElement.scrollTop = messagesElement.scrollHeight;
  return article;
}

/** Atualiza o estado visual durante a requisição. */
function setLoading(loading) {
  isSending = loading;
  sendButton.disabled = loading;
  input.disabled = loading;
  sendButton.querySelector("span:first-child").textContent = loading ? "Enviando" : "Enviar";
}

/** Envia a pergunta e o histórico recente ao backend. */
async function sendMessage(message) {
  const historyForRequest = conversationHistory.slice(-20);

  try {
    const response = await fetch(API_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        message,
        history: historyForRequest
      })
    });

    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(data.error || `Erro na API (HTTP ${response.status}).`);
    }
    if (typeof data.response !== "string" || !data.response.trim()) {
      throw new Error("O servidor retornou uma resposta vazia.");
    }

    conversationHistory.push(
      { role: "user", content: message },
      { role: "assistant", content: data.response }
    );
    addMessage("assistant", data.response);
  } catch (error) {
    addMessage(
      "assistant",
      `Não consegui obter uma resposta: ${error.message}\n\nVerifique sua conexão ou tente novamente.`
    );
  } finally {
    setLoading(false);
    input.focus();
  }
}

// Intercepta o formulário para enviar sem recarregar a página.
form.addEventListener("submit", async (event) => {
  event.preventDefault();
  const message = input.value.trim();

  if (!message || isSending) return;
  if (API_URL.includes("SEU-SERVICO")) {
    addMessage("assistant", "Configure a constante API_URL em frontend/app.js com a URL do backend no Render.");
    return;
  }

  addMessage("user", message);
  input.value = "";
  charCount.textContent = "0 / 5000";
  conversationHistory.push({ role: "user", content: message });

  const typingMessage = addMessage("assistant", "", { typing: true });
  setLoading(true);

  // Remove o indicador quando a resposta chegar; a mensagem final será adicionada depois.
  // O indicador é removido em seguida, antes de renderizar a resposta final.
  const sendPromise = sendMessage(message);
  await sendPromise;
  typingMessage.remove();
});

// Contador de caracteres e envio com Ctrl+Enter.
input.addEventListener("input", () => {
  charCount.textContent = `${input.value.length} / 5000`;
  input.style.height = "auto";
  input.style.height = `${Math.min(input.scrollHeight, 130)}px`;
});

input.addEventListener("keydown", (event) => {
  if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) {
    form.requestSubmit();
  }
});

// Reinicia o histórico local e a conversa exibida.
clearButton.addEventListener("click", () => {
  if (isSending) return;
  conversationHistory = [];
  messagesElement.replaceChildren();
  addMessage(
    "assistant",
    "Olá! Posso ajudar com dúvidas sobre brigada de incêndio, prevenção, equipamentos e segurança contra incêndio. Como posso ajudar?"
  );
  input.focus();
});
