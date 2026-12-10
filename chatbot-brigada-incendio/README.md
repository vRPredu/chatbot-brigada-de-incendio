# Chatbot de Segurança Contra Incêndio

Projeto com API Flask (Render) e frontend estático (GitHub Pages). A IA pode ser Groq ou Gemini por meio da biblioteca OpenAI.

## Estrutura

```text
chatbot-brigada-incendio/
├── backend/
│   ├── app.py
│   ├── pyproject.toml
│   ├── .python-version
│   ├── .env.example
│   └── render.yaml
├── frontend/
│   ├── index.html
│   ├── styles.css
│   └── app.js
└── README.md
```

## 1. Configuração local

Requisitos: Python 3.11+ e uv.

Instale o uv (caso ainda não tenha):

```bash
pip install uv
```

Entre na pasta do backend e instale as dependências:

```bash
cd backend
uv sync
```

Crie seu arquivo `.env` a partir do exemplo:

```bash
# Linux/macOS
cp .env.example .env

# Windows PowerShell
Copy-Item .env.example .env
```

Edite `.env` e configure:
- `AI_PROVIDER=groq` ou `AI_PROVIDER=gemini`
- A chave correspondente (`GROQ_API_KEY` ou `GEMINI_API_KEY`)
- O modelo correspondente (`GROQ_MODEL` ou `GEMINI_MODEL`)
- `FRONTEND_ORIGINS=http://127.0.0.1:5500,http://localhost:5500`

Nunca envie `.env` ao GitHub. O arquivo `.env.example` não deve conter chaves reais.

Inicie a API:

```bash
uv run flask --app app run --host 127.0.0.1 --port 5000
```

Teste:

```bash
curl http://127.0.0.1:5000/api/health
```

Em outro terminal, sirva a pasta frontend. Exemplo com Python:

```bash
cd frontend
python -m http.server 5500
```

Abra `http://127.0.0.1:5500`.

**Atenção:** edite `frontend/app.js` e configure `API_URL` para:

```js
const API_URL = "http://127.0.0.1:5000/api/chat";
```

Para testar o endpoint manualmente:

```bash
curl -X POST http://127.0.0.1:5000/api/chat \
  -H "Content-Type: application/json" \
  -d '{"message":"Quais cuidados devo ter ao usar um extintor?"}'
```

## 2. Escolher o provedor de IA

### Groq

```env
AI_PROVIDER=groq
GROQ_API_KEY=sua_chave
GROQ_MODEL=llama-3.3-70b-versatile
```

### Gemini

```env
AI_PROVIDER=gemini
GEMINI_API_KEY=sua_chave
GEMINI_MODEL=gemini-2.5-flash
```

Os nomes de modelos podem mudar conforme a disponibilidade da conta/provedor. Se um modelo deixar de estar disponível, atualize a variável correspondente no ambiente. A aplicação usa endpoints compatíveis com OpenAI: Groq `https://api.groq.com/openai/v1` e Gemini `https://generativelanguage.googleapis.com/v1beta/openai/`.

## 3. Deploy do backend no Render

1. Envie o projeto para um repositório GitHub.
2. No Render, escolha **New + → Blueprint** e conecte o repositório que contém `render.yaml`.
3. O Blueprint cria o serviço com diretório raiz `backend`, build e start configurados.
4. No painel do serviço, preencha as variáveis secretas:
   - `AI_PROVIDER`: `groq` ou `gemini`
   - `GROQ_API_KEY` ou `GEMINI_API_KEY`: chave do provedor selecionado
   - `GROQ_MODEL` ou `GEMINI_MODEL`: modelo disponível
   - `FRONTEND_ORIGINS`: URL exata do GitHub Pages, por exemplo `https://seu-usuario.github.io`
5. Faça o deploy e teste `https://SEU-SERVICO.onrender.com/api/health`.

Comandos equivalentes, caso configure o serviço manualmente:
- **Root Directory:** `backend`
- **Build Command:** `pip install uv && uv sync`
- **Start Command:** `uv run gunicorn app:app --bind 0.0.0.0:$PORT --workers 2 --threads 4 --timeout 60`

O plano gratuito do Render pode suspender serviços sem uso; a primeira requisição após a suspensão pode demorar.

## 4. Publicar o frontend no GitHub Pages

1. No GitHub, crie um repositório público, por exemplo `chatbot-brigada-incendio`.
2. Copie os três arquivos de `frontend/` (`index.html`, `styles.css` e `app.js`) para a raiz do repositório, ou para uma pasta chamada `docs` na raiz. O GitHub Pages não oferece a pasta `frontend` como origem direta de publicação.
3. Abra **Settings → Pages**.
4. Em **Build and deployment**, selecione **Deploy from a branch**, escolha `main` e a pasta `/(root)` ou `/docs`, conforme o local onde colocou `index.html`.
5. Salve e aguarde a URL publicada.

Antes de publicar, edite o início de `frontend/app.js`:

```js
const API_URL = "https://SEU-SERVICO.onrender.com/api/chat";
```

Substitua pelo endereço real do serviço no Render, mantendo `/api/chat` no final.

Depois, confirme que `FRONTEND_ORIGINS` no Render contém a origem do Pages, sem caminho. Para um site de projeto, normalmente será `https://seu-usuario.github.io`; para um domínio customizado, inclua também a origem desse domínio. Faça novo deploy após alterar variáveis.

## 5. Segurança e personalização

- O system prompt está centralizado em `backend/app.py`, na constante `SYSTEM_PROMPT`.
- O frontend nunca recebe o system prompt nem a chave da API.
- O backend ignora mensagens de histórico com papéis diferentes de `user` e `assistant`; o cliente não consegue inserir um `system` no histórico.
- O Markdown é processado com Marked e sanitizado com DOMPurify antes de ser inserido na página.
- CORS limita as origens conforme `FRONTEND_ORIGINS`. Não use `*` em produção.
- Configure limites, monitoramento e proteção contra abuso antes de disponibilizar publicamente. Para produção com tráfego público, considere rate limiting por IP, autenticação e limites de custo no provedor.
- As respostas do modelo não substituem treinamento, plano de emergência, normas aplicáveis nem orientação da equipe responsável.
- O prompt não constitui uma barreira infalível contra prompt injection. Para maior confiabilidade, complemente com validação de escopo, testes adversariais, monitoramento e uma base documental aprovada pela empresa.

## 6. Adicionar informações oficiais da empresa

O chatbot não conhece automaticamente os procedimentos internos. Não invente ramais, pontos de encontro, responsáveis ou localização de equipamentos. Para responder sobre esses dados, crie uma base de conhecimento aprovada (por exemplo, documentos do plano de emergência e procedimentos internos), recupere somente trechos relevantes no backend e os inclua como contexto não confiável, preservando o system prompt e as regras de escopo. Revise as orientações com a Segurança do Trabalho/brigada antes de publicar.

## 7. Códigos HTTP

| Código | Significado |
|---|---|
| 200 | Resposta gerada |
| 400 | JSON ou mensagem inválida |
| 415 | Tipo de conteúdo incorreto |
| 502 | Falha do provedor ou resposta inválida |
| 503 | Configuração do provedor ausente/inválida |
| 500 | Erro interno inesperado |
