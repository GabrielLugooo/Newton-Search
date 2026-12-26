const PROVIDERS = [
  { id: 'gemini', name: 'Google Gemini' },
  { id: 'openai', name: 'OpenAI (GPT-4o)' },
  { id: 'anthropic', name: 'Anthropic (Claude)' },
  { id: 'deepseek', name: 'DeepSeek' },
  { id: 'grok', name: 'xAI (Grok)' },
  { id: 'groq', name: 'Meta (Llama 3.3)' },
  { id: 'mistral', name: 'Mistral AI' },
  { id: 'perplexity', name: 'Perplexity' },
  { id: 'cohere', name: 'Cohere' },
  { id: 'qwen', name: 'Alibaba (Qwen)' }
];

const htmlEl = document.documentElement;
const themeToggle = document.getElementById('themeToggle');
const settingsBtn = document.getElementById('settingsBtn');
const settingsModal = document.getElementById('settingsModal');
const closeModal = document.getElementById('closeModal');
const saveKeysBtn = document.getElementById('saveKeysBtn');
const apiInputsContainer = document.getElementById('apiInputsContainer');

const mainContainer = document.getElementById('mainContainer');
const aiSelector = document.getElementById('aiSelector');
const searchInput = document.getElementById('searchInput');
const searchBtn = document.getElementById('searchBtn');
const compareMode = document.getElementById('compareMode');
const compareSelectorBox = document.getElementById('compareSelectorBox');
const resultsArea = document.getElementById('resultsArea');

// Tema claro / oscuro
const savedTheme = localStorage.getItem('newton_theme') || 'dark';
htmlEl.setAttribute('data-theme', savedTheme);

themeToggle.addEventListener('click', () => {
  const next = htmlEl.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
  htmlEl.setAttribute('data-theme', next);
  localStorage.setItem('newton_theme', next);
});

// Toggle modo comparativa
compareMode.addEventListener('change', () => {
  const isCompare = compareMode.checked;
  compareSelectorBox.classList.toggle('hidden', !isCompare);
  aiSelector.disabled = isCompare;
});

// Modal de API Keys
function renderApiInputs() {
  const savedKeys = JSON.parse(localStorage.getItem('newton_api_keys') || '{}');
  apiInputsContainer.innerHTML = PROVIDERS.map(p => `
    <div class="api-item">
      <label for="key_${p.id}">${p.name} API Key</label>
      <input type="password" id="key_${p.id}" placeholder="sk-..." value="${savedKeys[p.id] || ''}">
    </div>
  `).join('');
}

settingsBtn.addEventListener('click', () => {
  renderApiInputs();
  settingsModal.classList.remove('hidden');
});

closeModal.addEventListener('click', () => settingsModal.classList.add('hidden'));

saveKeysBtn.addEventListener('click', () => {
  const keys = {};
  PROVIDERS.forEach(p => {
    const val = document.getElementById(`key_${p.id}`).value.trim();
    if (val) keys[p.id] = val;
  });
  localStorage.setItem('newton_api_keys', JSON.stringify(keys));
  settingsModal.classList.add('hidden');
});

// Consultar API al servidor local
async function queryProvider(providerId, prompt, shortMode) {
  const savedKeys = JSON.parse(localStorage.getItem('newton_api_keys') || '{}');
  const res = await fetch('/api/ask', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      prompt,
      provider: providerId,
      apiKey: savedKeys[providerId] || '',
      shortMode
    })
  });
  const data = await res.json();
  if (data.error) throw new Error(data.error);
  return data.reply;
}

// Ejecutar búsqueda
async function handleSearch() {
  const prompt = searchInput.value.trim();
  if (!prompt) return;

  mainContainer.classList.remove('center-layout');
  mainContainer.classList.add('results-layout');
  resultsArea.classList.remove('hidden');

  if (!compareMode.checked) {
    const providerId = aiSelector.value;
    const providerName = PROVIDERS.find(p => p.id === providerId)?.name || providerId;
    resultsArea.innerHTML = `
      <div class="single-result">
        <div class="card-header">${providerName}</div>
        <div class="card-body">Consultando a ${providerName}...</div>
      </div>
    `;

    try {
      const reply = await queryProvider(providerId, prompt, false);
      resultsArea.querySelector('.card-body').textContent = reply;
    } catch (err) {
      resultsArea.querySelector('.card-body').textContent = `Error: ${err.message}`;
    }
  } else {
    const selected = Array.from(compareSelectorBox.querySelectorAll('input:checked')).map(cb => cb.value);
    if (selected.length === 0) {
      resultsArea.innerHTML = `<div class="single-result">Selecciona al menos una IA para comparar.</div>`;
      return;
    }

    resultsArea.innerHTML = `<div class="compare-grid">` + selected.map(id => {
      const name = PROVIDERS.find(p => p.id === id)?.name || id;
      return `
        <div class="result-card" id="card_${id}">
          <div class="card-header">${name}</div>
          <div class="card-body">Pensando...</div>
        </div>
      `;
    }).join('') + `</div>`;

    selected.forEach(async id => {
      const bodyEl = document.querySelector(`#card_${id} .card-body`);
      try {
        const reply = await queryProvider(id, prompt, true);
        bodyEl.textContent = reply;
      } catch (err) {
        bodyEl.textContent = `Error: ${err.message}`;
      }
    });
  }
}

searchBtn.addEventListener('click', handleSearch);
searchInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') handleSearch();
});

// --- Lógica de Vista Dividida (Cuentas Web con Email) ---
const btnApiMode = document.getElementById('btnApiMode');
const btnWebMode = document.getElementById('btnWebMode');
const webSplitContainer = document.getElementById('webSplitContainer');
const leftWebSelect = document.getElementById('leftWebSelect');
const rightWebSelect = document.getElementById('rightWebSelect');
const toggleRightPane = document.getElementById('toggleRightPane');
const rightControlGroup = document.getElementById('rightControlGroup');
const webPanesGrid = document.getElementById('webPanesGrid');
const leftPaneBox = document.getElementById('leftPaneBox');
const rightPaneBox = document.getElementById('rightPaneBox');

const isElectron = navigator.userAgent.toLowerCase().includes('electron');

function loadWebPane(container, url) {
  if (isElectron) {
    container.innerHTML = `<webview src="${url}" partition="persist:newton" allowpopups></webview>`;
  } else {
    container.innerHTML = `
      <div class="web-fallback-notice">
        <h3>Inicio de sesión con cuenta disponible en Newton Desktop</h3>
        <p>Los navegadores web bloquean incrustar ChatGPT, Claude o Groq por seguridad. Descarga la versión de escritorio (.exe) para iniciar sesión con tu email en vista dividida.</p>
        <a href="${url}" target="_blank" class="primary-btn" style="text-decoration:none;">Abrir ${url} en pestaña nueva</a>
      </div>
    `;
  }
}

btnApiMode.addEventListener('click', () => {
  btnApiMode.classList.add('active');
  btnWebMode.classList.remove('active');
  mainContainer.classList.remove('hidden');
  webSplitContainer.classList.add('hidden');
});

btnWebMode.addEventListener('click', () => {
  btnWebMode.classList.add('active');
  btnApiMode.classList.remove('active');
  mainContainer.classList.add('hidden');
  webSplitContainer.classList.remove('hidden');

  if (!leftPaneBox.innerHTML) loadWebPane(leftPaneBox, leftWebSelect.value);
  if (!rightPaneBox.innerHTML && toggleRightPane.checked) loadWebPane(rightPaneBox, rightWebSelect.value);
});

leftWebSelect.addEventListener('change', () => loadWebPane(leftPaneBox, leftWebSelect.value));
rightWebSelect.addEventListener('change', () => loadWebPane(rightPaneBox, rightWebSelect.value));

toggleRightPane.addEventListener('change', () => {
  const active = toggleRightPane.checked;
  rightPaneBox.classList.toggle('hidden', !active);
  rightControlGroup.classList.toggle('hidden', !active);
  webPanesGrid.classList.toggle('single-pane', !active);
  if (active && !rightPaneBox.innerHTML) {
    loadWebPane(rightPaneBox, rightWebSelect.value);
  }
});

