const $ = id => document.getElementById(id);
const tabsEl = $("tabs");
const area = $("browser-area");
const address = $("address");
const statusText = $("status");
let tabs = [];
let activeId = null;
let nextId = 1;

function normalizeInput(value) {
  const text = value.trim();
  if (!text) return "https://www.google.com";
  if (/^(https?:\/\/|file:\/\/)/i.test(text)) return text;
  if (/^localhost(:\d+)?(\/|$)/i.test(text) || /^[\w.-]+\.[a-z]{2,}([/:?#]|$)/i.test(text)) return `https://${text}`;
  return `https://www.google.com/search?q=${encodeURIComponent(text)}`;
}

function activeTab() { return tabs.find(tab => tab.id === activeId); }

function createTab(url = "") {
  const tab = { id: nextId++, title: "New tab", url, view: null };
  tabs.push(tab);
  activeId = tab.id;
  renderTabs();
  showActiveTab();
  if (url) navigate(url);
  return tab;
}

function renderTabs() {
  tabsEl.replaceChildren();
  for (const tab of tabs) {
    const button = document.createElement("button");
    button.className = `tab ${tab.id === activeId ? "active" : ""}`;
    button.setAttribute("role", "tab");
    button.setAttribute("aria-selected", String(tab.id === activeId));
    const favicon = document.createElement("span");
    favicon.className = "tab-favicon";
    const title = document.createElement("span");
    title.className = "tab-title";
    title.textContent = tab.title;
    const close = document.createElement("span");
    close.className = "tab-close";
    close.textContent = "×";
    close.title = "Close tab";
    close.addEventListener("click", event => {
      event.stopPropagation();
      closeTab(tab.id);
    });
    button.append(favicon, title, close);
    button.addEventListener("click", () => switchTab(tab.id));
    tabsEl.append(button);
  }
}

function showActiveTab() {
  for (const tab of tabs) {
    if (tab.view) tab.view.style.display = tab.id === activeId ? "flex" : "none";
  }
  const tab = activeTab();
  if (!tab) return;
  if (!tab.view && !tab.url) {
    $("welcome").style.display = "flex";
    address.value = "";
  } else if (tab.view) {
    $("welcome").style.display = "none";
    address.value = tab.url || "";
  }
  $("back").disabled = !tab.view || !tab.view.canGoBack();
  $("forward").disabled = !tab.view || !tab.view.canGoForward();
}

function switchTab(id) {
  activeId = id;
  renderTabs();
  showActiveTab();
}

function closeTab(id) {
  const index = tabs.findIndex(tab => tab.id === id);
  if (index < 0) return;
  const [tab] = tabs.splice(index, 1);
  if (tab.view) tab.view.remove();
  if (!tabs.length) createTab();
  else {
    if (activeId === id) activeId = tabs[Math.max(0, index - 1)].id;
    renderTabs();
    showActiveTab();
  }
}

function navigate(input) {
  const tab = activeTab();
  if (!tab) return;
  const url = normalizeInput(input);
  if (!tab.view) {
    const view = document.createElement("webview");
    view.setAttribute("partition", "persist:clover");
    view.setAttribute("allowpopups", "false");
    view.setAttribute("src", url);
    view.addEventListener("page-title-updated", event => {
      tab.title = event.title || "New tab";
      renderTabs();
    });
    view.addEventListener("did-navigate", event => {
      tab.url = event.url;
      if (tab.id === activeId) address.value = event.url;
    });
    view.addEventListener("did-navigate-in-page", event => {
      tab.url = event.url;
      if (tab.id === activeId) address.value = event.url;
    });
    view.addEventListener("did-start-loading", () => {
      if (tab.id === activeId) statusText.textContent = "Loading…";
    });
    view.addEventListener("did-stop-loading", () => {
      if (tab.id === activeId) {
        statusText.textContent = "Clover is ready";
        $("back").disabled = !view.canGoBack();
        $("forward").disabled = !view.canGoForward();
      }
    });
    view.addEventListener("did-fail-load", event => {
      if (event.errorCode !== -3 && tab.id === activeId) statusText.textContent = "Page couldn't load";
    });
    view.addEventListener("dom-ready", () => {
      if (tab.id === activeId) $("welcome").style.display = "none";
    });
    tab.view = view;
    area.append(view);
  }
  tab.url = url;
  $("welcome").style.display = "none";
  address.value = url;
  tab.view.loadURL(url);
  showActiveTab();
}

$("address-form").addEventListener("submit", event => {
  event.preventDefault();
  navigate(address.value);
});
$("welcome-form").addEventListener("submit", event => {
  event.preventDefault();
  navigate($("welcome-input").value);
});
$("new-tab").addEventListener("click", () => createTab());
$("clear-tabs").addEventListener("click", () => {
  for (const tab of tabs) if (tab.view) tab.view.remove();
  tabs = [];
  activeId = null;
  createTab();
});
$("back").addEventListener("click", () => {
  const tab = activeTab();
  if (tab?.view?.canGoBack()) tab.view.goBack();
});
$("forward").addEventListener("click", () => {
  const tab = activeTab();
  if (tab?.view?.canGoForward()) tab.view.goForward();
});
$("reload").addEventListener("click", () => {
  const tab = activeTab();
  if (tab?.view) tab.view.reload();
});
$("home").addEventListener("click", () => {
  const tab = activeTab();
  if (tab?.view) { tab.view.remove(); tab.view = null; tab.url = ""; tab.title = "New tab"; }
  $("welcome").style.display = "flex";
  address.value = "";
  renderTabs();
  showActiveTab();
});
$("bookmark").addEventListener("click", () => {
  const tab = activeTab();
  if (!tab?.url) return;
  statusText.textContent = "Bookmark saved for this session";
  $("bookmark").textContent = "★ Bookmarked";
  setTimeout(() => { $("bookmark").textContent = "☆ Bookmarks"; }, 1200);
});
$("menu").addEventListener("click", () => {
  statusText.textContent = "Clover menu — more options coming soon";
});
document.querySelectorAll("[data-url]").forEach(button => {
  button.addEventListener("click", () => navigate(button.dataset.url));
});

window.clover?.getVersion().then(version => { $("version").textContent = `v${version}`; });
createTab();

const updateBanner = $("update-banner");
const updateMessage = $("update-message");
$("update-install").addEventListener("click", () => window.clover?.installUpdate());
$("update-dismiss").addEventListener("click", () => { updateBanner.hidden = true; });
window.clover?.onUpdateState(state => {
  if (!state || !updateBanner) return;
  if (state.status === "downloaded") {
    updateMessage.textContent = `Clover Browser ${state.version} is ready to install.`;
    $("update-install").hidden = false;
    updateBanner.hidden = false;
  } else if (state.status === "downloading") {
    updateMessage.textContent = `Downloading Clover Browser update… ${state.percent}%`;
    $("update-install").hidden = true;
    updateBanner.hidden = false;
  } else if (state.status === "available") {
    updateMessage.textContent = `Clover Browser ${state.version} is available. Downloading…`;
    $("update-install").hidden = true;
    updateBanner.hidden = false;
  } else if (state.status === "error") {
    updateMessage.textContent = "Couldn't check for updates. Try again later.";
    $("update-install").hidden = true;
    updateBanner.hidden = false;
  } else if (state.status === "current") {
    updateBanner.hidden = true;
  }
});
