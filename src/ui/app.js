/**
 * Notes App - Frontend JavaScript
 * Vanilla JS client for notes API
 */

// API base URL
const API_BASE = '/api';

// State
let currentPage = 1;
let currentSearch = { keyword: '', tags: [] };
let editingNote = null;

// DOM elements
const notesList = document.getElementById('notes-list');
const pagination = document.getElementById('pagination');
const newNoteBtn = document.getElementById('new-note-btn');
const noteModal = document.getElementById('note-modal');
const closeModalBtn = document.getElementById('close-modal');
const cancelBtn = document.getElementById('cancel-btn');
const noteForm = document.getElementById('note-form');
const searchInput = document.getElementById('search-input');
const tagsInput = document.getElementById('tags-input');
const searchBtn = document.getElementById('search-btn');
const clearSearchBtn = document.getElementById('clear-search-btn');
const modalTitle = document.getElementById('modal-title');
const titleInput = document.getElementById('note-title');
const contentInput = document.getElementById('note-content');
const tagsFormInput = document.getElementById('note-tags');
const titleCount = document.getElementById('title-count');
const contentCount = document.getElementById('content-count');

// Initialize app
init();

function init() {
  loadNotes();
  attachEventListeners();
}

function attachEventListeners() {
  newNoteBtn.addEventListener('click', () => openModal());
  closeModalBtn.addEventListener('click', closeModal);
  cancelBtn.addEventListener('click', closeModal);
  noteForm.addEventListener('submit', handleSubmit);
  searchBtn.addEventListener('click', handleSearch);
  clearSearchBtn.addEventListener('click', handleClearSearch);
  titleInput.addEventListener('input', () => updateCharCount(titleInput, titleCount, 500));
  contentInput.addEventListener('input', () => updateCharCount(contentInput, contentCount, 100000));
}

// API calls
async function apiRequest(endpoint, options = {}) {
  try {
    const response = await fetch(`${API_BASE}${endpoint}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...options.headers,
      },
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || 'Request failed');
    }

    return data;
  } catch (error) {
    showToast(error.message, 'error');
    throw error;
  }
}

async function loadNotes() {
  try {
    notesList.innerHTML = '<div class="loading">Loading notes...</div>';

    let endpoint = `/notes?page=${currentPage}&pageSize=50`;

    if (currentSearch.keyword || currentSearch.tags.length > 0) {
      endpoint = `/notes/search?page=${currentPage}&pageSize=50`;
      if (currentSearch.keyword) {
        endpoint += `&q=${encodeURIComponent(currentSearch.keyword)}`;
      }
      if (currentSearch.tags.length > 0) {
        endpoint += `&tags=${currentSearch.tags.map(t => encodeURIComponent(t)).join(',')}`;
      }
    }

    const result = await apiRequest(endpoint);
    renderNotes(result.data);
    renderPagination(result.pagination);
  } catch (error) {
    notesList.innerHTML = '<div class="empty-state"><h3>Error loading notes</h3></div>';
  }
}

async function createNote(data) {
  return apiRequest('/notes', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

async function updateNote(id, data) {
  return apiRequest(`/notes/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(data),
  });
}

async function deleteNote(id) {
  return apiRequest(`/notes/${id}`, {
    method: 'DELETE',
  });
}

async function generateSummary(id) {
  return apiRequest(`/notes/${id}/summary`, {
    method: 'POST',
  });
}

// UI rendering
function renderNotes(notes) {
  if (notes.length === 0) {
    notesList.innerHTML = '<div class="empty-state"><h3>No notes found</h3><p>Create your first note to get started!</p></div>';
    return;
  }

  notesList.innerHTML = notes.map(note => `
    <div class="note-card" data-id="${note.id}">
      <h3>${escapeHtml(note.title)}</h3>
      <div class="note-content">${escapeHtml(note.content)}</div>
      ${note.tags.length > 0 ? `
        <div class="note-tags">
          ${note.tags.map(tag => `<span class="tag">${escapeHtml(tag)}</span>`).join('')}
        </div>
      ` : ''}
      ${note.summary ? `
        <div class="ai-summary">
          ✨ ${escapeHtml(note.summary)}
        </div>
      ` : ''}
      <div class="note-meta">
        Updated: ${formatDate(note.updatedAt)}
      </div>
      <div class="note-actions">
        <button class="btn btn-primary btn-small edit-btn" data-id="${note.id}">Edit</button>
        ${!note.summary && note.content.length >= 50 ? `
          <button class="btn btn-secondary btn-small summary-btn" data-id="${note.id}">✨ AI Summary</button>
        ` : ''}
        <button class="btn btn-danger btn-small delete-btn" data-id="${note.id}">Delete</button>
      </div>
    </div>
  `).join('');

  // Attach event listeners
  document.querySelectorAll('.edit-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      handleEdit(btn.dataset.id);
    });
  });

  document.querySelectorAll('.delete-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      handleDelete(btn.dataset.id);
    });
  });

  document.querySelectorAll('.summary-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      handleGenerateSummary(btn.dataset.id, btn);
    });
  });
}

function renderPagination(paginationData) {
  const { currentPage: page, totalPages, hasNextPage, hasPreviousPage } = paginationData;

  pagination.innerHTML = `
    <button ${!hasPreviousPage ? 'disabled' : ''} id="prev-page">Previous</button>
    <span class="current-page">Page ${page} of ${totalPages}</span>
    <button ${!hasNextPage ? 'disabled' : ''} id="next-page">Next</button>
  `;

  if (hasPreviousPage) {
    document.getElementById('prev-page').addEventListener('click', () => {
      currentPage--;
      loadNotes();
    });
  }

  if (hasNextPage) {
    document.getElementById('next-page').addEventListener('click', () => {
      currentPage++;
      loadNotes();
    });
  }
}

// Modal handlers
function openModal(note = null) {
  editingNote = note;
  modalTitle.textContent = note ? 'Edit Note' : 'New Note';

  if (note) {
    titleInput.value = note.title;
    contentInput.value = note.content;
    tagsFormInput.value = note.tags.join(', ');
  } else {
    noteForm.reset();
  }

  updateCharCount(titleInput, titleCount, 500);
  updateCharCount(contentInput, contentCount, 100000);

  noteModal.classList.remove('hidden');
}

function closeModal() {
  noteModal.classList.add('hidden');
  editingNote = null;
  noteForm.reset();
}

// Form handlers
async function handleSubmit(e) {
  e.preventDefault();

  const data = {
    title: titleInput.value.trim(),
    content: contentInput.value.trim(),
    tags: tagsFormInput.value
      .split(',')
      .map(t => t.trim())
      .filter(t => t.length > 0),
  };

  // Client-side validation
  if (data.title.length === 0 || data.title.length > 500) {
    showToast('Title must be between 1 and 500 characters', 'error');
    return;
  }

  if (data.content.length === 0 || data.content.length > 100000) {
    showToast('Content must be between 1 and 100,000 characters', 'error');
    return;
  }

  if (data.tags.length > 20) {
    showToast('Maximum 20 tags allowed', 'error');
    return;
  }

  try {
    if (editingNote) {
      await updateNote(editingNote.id, { ...data, version: editingNote.version });
      showToast('Note updated successfully', 'success');
    } else {
      await createNote(data);
      showToast('Note created successfully', 'success');
    }

    closeModal();
    currentPage = 1;
    loadNotes();
  } catch (error) {
    // Error toast already shown by apiRequest
  }
}

async function handleEdit(id) {
  try {
    const note = await apiRequest(`/notes/${id}`);
    openModal(note);
  } catch (error) {
    // Error toast already shown
  }
}

async function handleDelete(id) {
  if (!confirm('Are you sure you want to delete this note?')) {
    return;
  }

  try {
    await deleteNote(id);
    showToast('Note deleted successfully', 'success');
    loadNotes();
  } catch (error) {
    // Error toast already shown
  }
}

async function handleGenerateSummary(id, btn) {
  const originalText = btn.textContent;
  btn.textContent = 'Generating...';
  btn.disabled = true;

  try {
    await generateSummary(id);
    showToast('AI summary generated successfully', 'success');
    loadNotes();
  } catch (error) {
    btn.textContent = originalText;
    btn.disabled = false;
  }
}

function handleSearch() {
  const keyword = searchInput.value.trim();
  const tags = tagsInput.value
    .split(',')
    .map(t => t.trim())
    .filter(t => t.length > 0);

  currentSearch = { keyword, tags };
  currentPage = 1;
  loadNotes();
}

function handleClearSearch() {
  searchInput.value = '';
  tagsInput.value = '';
  currentSearch = { keyword: '', tags: [] };
  currentPage = 1;
  loadNotes();
}

// Utility functions
function updateCharCount(input, countEl, max) {
  countEl.textContent = `${input.value.length}/${max}`;
}

function showToast(message, type = 'success') {
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.textContent = message;

  const container = document.getElementById('toast-container');
  container.appendChild(toast);

  setTimeout(() => {
    toast.remove();
  }, 3000);
}

function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

function formatDate(dateString) {
  const date = new Date(dateString);
  return date.toLocaleDateString() + ' ' + date.toLocaleTimeString();
}
