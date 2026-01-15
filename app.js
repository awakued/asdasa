// Supabase Configuration
const supabaseUrl = "https://zqhkfnkgwjqzebpshvgw.supabase.co"
const supabaseKey = "sb_publishable_LajgMb9W7DLShrlDvPG83Q_H8S9wYfc"

const supabase = window.supabase.createClient(
    supabaseUrl,
    supabaseKey
)

// Storage keys for each page
const STORAGE_KEYS = {
    shared: 'future_plans_shared',
    yours: 'future_plans_yours',
    koky: 'future_plans_koky'
};

// Current active page
let currentPage = 'shared';

// Debounce timer for auto-save
let saveTimers = {};

// Initialize the app
document.addEventListener('DOMContentLoaded', () => {
    initializeNavigation();
    initializeEditors();
    loadAllNotes();
});

// Initialize navigation buttons
function initializeNavigation() {
    const navButtons = document.querySelectorAll('.nav-btn');

    navButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            const targetPage = btn.dataset.page;
            switchPage(targetPage);
        });
    });
}

// Switch between pages
function switchPage(pageName) {
    if (pageName === currentPage) return;

    // Update navigation buttons
    document.querySelectorAll('.nav-btn').forEach(btn => {
        btn.classList.remove('active');
    });
    document.querySelector(`[data-page="${pageName}"]`).classList.add('active');

    // Update pages
    document.querySelectorAll('.page').forEach(page => {
        page.classList.remove('active');
    });
    document.getElementById(`page-${pageName}`).classList.add('active');

    currentPage = pageName;
}

// Initialize all editors
function initializeEditors() {
    Object.keys(STORAGE_KEYS).forEach(pageKey => {
        const editor = document.getElementById(`editor-${pageKey}`);
        const charCount = document.getElementById(`count-${pageKey}`);

        // Update character count on input
        editor.addEventListener('input', () => {
            updateCharCount(pageKey);
            autoSave(pageKey);
        });

        // Initial character count
        updateCharCount(pageKey);
    });
}

// Update character count
function updateCharCount(pageKey) {
    const editor = document.getElementById(`editor-${pageKey}`);
    const charCount = document.getElementById(`count-${pageKey}`);
    const count = editor.value.length;

    charCount.textContent = `${count} حرف`;
}

// Auto-save with debounce
function autoSave(pageKey) {
    const status = document.getElementById(`status-${pageKey}`);

    // Show saving status
    status.textContent = 'جاري الحفظ...';
    status.classList.add('saving');

    // Clear existing timer
    if (saveTimers[pageKey]) {
        clearTimeout(saveTimers[pageKey]);
    }

    // Set new timer (save after 1 second of no typing)
    saveTimers[pageKey] = setTimeout(() => {
        saveNote(pageKey);
        status.textContent = 'تم الحفظ ✓';
        status.classList.remove('saving');
    }, 1000);
}

// Save note to Supabase
async function saveNote(pageKey) {
    const editor = document.getElementById(`editor-${pageKey}`);
    const content = editor.value;
    const timestamp = new Date().toISOString();

    try {
        // Save to Supabase
        const { data, error } = await supabase
            .from('notes')
            .update({
                content: content,
                last_saved: timestamp
            })
            .eq('page_key', pageKey);

        if (error) throw error;

        // Also save to localStorage as backup
        localStorage.setItem(STORAGE_KEYS[pageKey], JSON.stringify({
            content: content,
            lastSaved: timestamp
        }));

    } catch (error) {
        console.error('Error saving to Supabase:', error);
        // Fallback to localStorage only
        localStorage.setItem(STORAGE_KEYS[pageKey], JSON.stringify({
            content: content,
            lastSaved: timestamp
        }));
    }
}

// Load all notes from Supabase
async function loadAllNotes() {
    for (const pageKey of Object.keys(STORAGE_KEYS)) {
        await loadNote(pageKey);
    }
}

// Load note from Supabase
async function loadNote(pageKey) {
    const editor = document.getElementById(`editor-${pageKey}`);

    try {
        // Load from Supabase
        const { data, error } = await supabase
            .from('notes')
            .select('content')
            .eq('page_key', pageKey)
            .single();

        if (error) throw error;

        if (data) {
            editor.value = data.content || '';
            updateCharCount(pageKey);
        }
    } catch (error) {
        console.error('Error loading from Supabase:', error);
        // Fallback to localStorage
        const savedData = localStorage.getItem(STORAGE_KEYS[pageKey]);
        if (savedData) {
            try {
                const data = JSON.parse(savedData);
                editor.value = data.content || '';
                updateCharCount(pageKey);
            } catch (e) {
                console.error('Error loading from localStorage:', e);
            }
        }
    }
}

// Optional: Add keyboard shortcuts
document.addEventListener('keydown', (e) => {
    // Ctrl/Cmd + S to manually save
    if ((e.ctrlKey || e.metaKey) && e.key === 's') {
        e.preventDefault();
        saveNote(currentPage);
        const status = document.getElementById(`status-${currentPage}`);
        status.textContent = 'تم الحفظ ✓';
        status.classList.remove('saving');
    }

    // Ctrl/Cmd + 1/2/3 to switch pages
    if (e.ctrlKey || e.metaKey) {
        if (e.key === '1') {
            e.preventDefault();
            switchPage('shared');
        } else if (e.key === '2') {
            e.preventDefault();
            switchPage('yours');
        } else if (e.key === '3') {
            e.preventDefault();
            switchPage('koky');
        }
    }
});
