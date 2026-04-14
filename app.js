const TAGS = ["AI", "Coding", "Business", "Tech", "Gadgets", "DIY"];
const STATUSES = ["To Watch", "Completed"];
const STORAGE_KEY = "memora-pwa-content-v1";

const TAG_COLORS = {
  AI: "#6EA8FF",
  Coding: "#4AD7A7",
  Business: "#FF8B7B",
  Tech: "#8D9EFF",
  Gadgets: "#FF9E80",
  DIY: "#8BC34A",
  "To Watch": "#FFC76B",
  Completed: "#4AD7A7",
};

const state = {
  items: loadItems(),
  searchQuery: "",
  selectedTag: null,
  statusInput: "To Watch",
  selectedItemId: null,
};

const elements = {
  searchInput: document.querySelector("#searchInput"),
  filterTags: document.querySelector("#filterTags"),
  contentForm: document.querySelector("#contentForm"),
  titleInput: document.querySelector("#titleInput"),
  linkInput: document.querySelector("#linkInput"),
  notesInput: document.querySelector("#notesInput"),
  suggestedTags: document.querySelector("#suggestedTags"),
  smartNotesPreview: document.querySelector("#smartNotesPreview"),
  statusGroup: document.querySelector("#statusGroup"),
  saveButton: document.querySelector("#saveButton"),
  librarySubtitle: document.querySelector("#librarySubtitle"),
  contentList: document.querySelector("#contentList"),
  emptyState: document.querySelector("#emptyState"),
  detailModal: document.querySelector("#detailModal"),
  closeDetailButton: document.querySelector("#closeDetailButton"),
  detailStatus: document.querySelector("#detailStatus"),
  detailTitle: document.querySelector("#detailTitle"),
  detailLinkText: document.querySelector("#detailLinkText"),
  openLinkButton: document.querySelector("#openLinkButton"),
  detailNotes: document.querySelector("#detailNotes"),
  detailTags: document.querySelector("#detailTags"),
  toggleStatusButton: document.querySelector("#toggleStatusButton"),
  deleteButton: document.querySelector("#deleteButton"),
};

wireEvents();
render();
registerServiceWorker();

function wireEvents() {
  elements.searchInput.addEventListener("input", (event) => {
    state.searchQuery = event.target.value;
    renderLibrary();
  });

  elements.contentForm.addEventListener("submit", (event) => {
    event.preventDefault();
    saveContent();
  });

  elements.titleInput.addEventListener("input", renderComposer);
  elements.linkInput.addEventListener("input", renderComposer);
  elements.notesInput.addEventListener("input", renderComposer);

  elements.closeDetailButton.addEventListener("click", closeDetail);
  elements.detailModal.addEventListener("click", (event) => {
    const rect = elements.detailModal.getBoundingClientRect();
    const inside =
      rect.top <= event.clientY &&
      event.clientY <= rect.top + rect.height &&
      rect.left <= event.clientX &&
      event.clientX <= rect.left + rect.width;
    if (!inside) {
      closeDetail();
    }
  });
}

function render() {
  renderFilterTags();
  renderComposer();
  renderLibrary();
}

function renderFilterTags() {
  elements.filterTags.innerHTML = "";
  elements.filterTags.appendChild(
    createChip({
      label: "All",
      selected: state.selectedTag === null,
      onClick: () => {
        state.selectedTag = null;
        renderFilterTags();
        renderLibrary();
      },
    })
  );

  TAGS.forEach((tag) => {
    elements.filterTags.appendChild(
      createChip({
        label: tag,
        selected: state.selectedTag === tag,
        color: TAG_COLORS[tag],
        onClick: () => {
          state.selectedTag = state.selectedTag === tag ? null : tag;
          renderFilterTags();
          renderLibrary();
        },
      })
    );
  });
}

function renderComposer() {
  const suggestedTags = inferTags(
    elements.titleInput.value,
    elements.linkInput.value,
    elements.notesInput.value
  );
  const smartNotes = generateSmartNotes(
    elements.titleInput.value,
    elements.linkInput.value,
    elements.notesInput.value,
    suggestedTags,
    state.statusInput
  );

  renderChipGroup(
    elements.suggestedTags,
    TAGS.map((tag) => ({
      label: tag,
      selected: suggestedTags.includes(tag),
      disabled: true,
      color: TAG_COLORS[tag],
    }))
  );

  renderChipGroup(
    elements.statusGroup,
    STATUSES.map((status) => ({
      label: status,
      selected: state.statusInput === status,
      onClick: () => {
        state.statusInput = status;
        renderComposer();
      },
    }))
  );

  elements.smartNotesPreview.textContent = smartNotes;
  elements.saveButton.disabled =
    !elements.titleInput.value.trim() || !elements.linkInput.value.trim();
}

function renderLibrary() {
  const items = getFilteredItems();
  elements.librarySubtitle.textContent = `${items.length} items ready to revisit`;
  elements.contentList.innerHTML = "";

  if (!items.length) {
    elements.emptyState.classList.remove("hidden");
    return;
  }

  elements.emptyState.classList.add("hidden");
  items.forEach((item) => {
    const card = document.createElement("article");
    card.className = "content-card";
    card.innerHTML = `
      <div class="card-top">
        <div class="tag-pills">${item.tags.map(createTagPillMarkup).join("")}</div>
        ${createTagPillMarkup(item.status)}
      </div>
      <h3 class="card-title">${escapeHtml(item.title)}</h3>
      <p class="card-link">${escapeHtml(item.link)}</p>
      <p>${escapeHtml(item.notes)}</p>
    `;
    card.addEventListener("click", () => openDetail(item.id));
    elements.contentList.appendChild(card);
  });
}

function openDetail(id) {
  state.selectedItemId = id;
  const item = state.items.find((entry) => entry.id === id);
  if (!item) return;

  elements.detailStatus.innerHTML = createTagPillMarkup(item.status);
  elements.detailTitle.textContent = item.title;
  elements.detailLinkText.textContent = item.link;
  elements.detailNotes.textContent = item.notes || "No notes yet.";
  elements.openLinkButton.onclick = () => window.open(normalizeUrl(item.link), "_blank", "noopener,noreferrer");

  renderChipGroup(
    elements.detailTags,
    TAGS.map((tag) => ({
      label: tag,
      selected: item.tags.includes(tag),
      color: TAG_COLORS[tag],
      onClick: () => toggleDetailTag(tag),
    }))
  );

  elements.toggleStatusButton.textContent =
    item.status === "To Watch" ? "Mark as Completed" : "Move back to To Watch";
  elements.toggleStatusButton.style.background =
    item.status === "To Watch" ? "var(--mint)" : "var(--blue)";
  elements.toggleStatusButton.onclick = () => {
    toggleItemStatus(item.id);
    openDetail(item.id);
  };

  elements.deleteButton.onclick = () => {
    deleteItem(item.id);
    closeDetail();
  };

  elements.detailModal.showModal();
}

function closeDetail() {
  state.selectedItemId = null;
  if (elements.detailModal.open) {
    elements.detailModal.close();
  }
}

function toggleDetailTag(tag) {
  const item = state.items.find((entry) => entry.id === state.selectedItemId);
  if (!item) return;

  if (item.tags.includes(tag)) {
    item.tags = item.tags.filter((entry) => entry !== tag);
  } else {
    item.tags = [...item.tags, tag];
  }

  if (!item.tags.length) {
    item.tags = ["Tech"];
  }

  persistItems();
  renderLibrary();
  openDetail(item.id);
}

function toggleItemStatus(id) {
  state.items = state.items.map((item) =>
    item.id === id
      ? { ...item, status: item.status === "To Watch" ? "Completed" : "To Watch" }
      : item
  );
  persistItems();
  renderLibrary();
}

function deleteItem(id) {
  state.items = state.items.filter((item) => item.id !== id);
  persistItems();
  renderLibrary();
}

function saveContent() {
  const title = elements.titleInput.value.trim();
  const link = elements.linkInput.value.trim();
  const userNotes = elements.notesInput.value.trim();
  if (!title || !link) return;

  const tags = inferTags(title, link, userNotes);
  const item = {
    id: `${Date.now()}-${Math.random().toString(16).slice(2)}`,
    title,
    link: normalizeUrl(link),
    notes: generateSmartNotes(title, link, userNotes, tags, state.statusInput),
    tags,
    status: state.statusInput,
  };

  state.items.unshift(item);
  persistItems();
  elements.contentForm.reset();
  state.statusInput = "To Watch";
  renderComposer();
  renderLibrary();
}

function getFilteredItems() {
  const query = state.searchQuery.trim().toLowerCase();
  return state.items.filter((item) => {
    const matchesQuery =
      !query ||
      item.title.toLowerCase().includes(query) ||
      item.link.toLowerCase().includes(query) ||
      item.notes.toLowerCase().includes(query);
    const matchesTag = !state.selectedTag || item.tags.includes(state.selectedTag);
    return matchesQuery && matchesTag;
  });
}

function inferTags(title, link, notes) {
  const text = `${title} ${link} ${notes}`.toLowerCase();
  const tags = new Set();

  const matches = {
    AI: ["ai", "openai", "gpt", "llm", "machine learning", "genai", "prompt"],
    Coding: ["code", "coding", "programming", "developer", "android", "ios", "swift", "kotlin", "compose", "react", "python", "github", "api"],
    Business: ["business", "startup", "marketing", "sales", "finance", "product", "brand", "growth", "founder", "strategy"],
    Tech: ["tech", "technology", "software", "hardware", "innovation", "device", "app"],
    Gadgets: ["gadget", "gadgets", "phone", "iphone", "android phone", "laptop", "tablet", "headphones", "camera", "smartwatch", "review", "unboxing"],
    DIY: ["diy", "how to build", "tutorial", "step by step", "maker", "hack", "repair", "craft", "setup"],
  };

  Object.entries(matches).forEach(([tag, words]) => {
    if (words.some((word) => text.includes(word))) {
      tags.add(tag);
    }
  });

  if (text.includes("instagram.com")) tags.add("Business");
  if (text.includes("youtube.com") || text.includes("youtu.be")) tags.add("Tech");
  if (!tags.size) tags.add("Tech");
  return [...tags];
}

function generateSmartNotes(title, link, userNotes, tags, status) {
  const normalizedTitle = title.trim() || "this content";
  const normalizedLink = normalizeUrl(link);
  let sourceType = "article";

  if (normalizedLink.includes("youtube.com") || normalizedLink.includes("youtu.be")) {
    sourceType = "video";
  } else if (normalizedLink.includes("instagram.com")) {
    sourceType = "Instagram post";
  }

  const tagSummary = tags.join(", ");
  const statusHint =
    status === "To Watch"
      ? "Keep this in the queue for later."
      : "This item is already reviewed.";

  let note = `Saved as a ${sourceType} under ${tagSummary}. Primary item: ${normalizedTitle}. ${statusHint}`;
  if (userNotes.trim()) {
    note += ` Extra context: ${userNotes.trim()}`;
  }
  return note;
}

function normalizeUrl(link) {
  if (link.startsWith("http://") || link.startsWith("https://")) {
    return link;
  }
  return `https://${link}`;
}

function renderChipGroup(container, items) {
  container.innerHTML = "";
  items.forEach((item) => {
    container.appendChild(createChip(item));
  });
}

function createChip({ label, selected, onClick = null, disabled = false, color = null }) {
  const chip = document.createElement("button");
  chip.type = "button";
  chip.className = `chip${selected ? " is-selected" : ""}${disabled ? " is-disabled" : ""}`;
  chip.textContent = label;
  chip.disabled = disabled;
  if (selected && color) {
    chip.style.background = `${color}26`;
    chip.style.borderColor = `${color}6a`;
  }
  if (onClick) chip.addEventListener("click", onClick);
  return chip;
}

function createTagPillMarkup(label) {
  const color = TAG_COLORS[label] || "#6EA8FF";
  return `
    <span class="tag-pill" style="background:${color}26;border-color:${color}59;color:${color}">
      <span class="tag-pill__dot" style="background:${color}"></span>
      ${escapeHtml(label)}
    </span>
  `;
}

function loadItems() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
  } catch {
    return [];
  }
}

function persistItems() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state.items));
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function registerServiceWorker() {
  if ("serviceWorker" in navigator) {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("./service-worker.js").catch(() => {});
    });
  }
}
