
let state = {
    books: [],
    loading: false,
    favorites: JSON.parse(localStorage.getItem('fav_pro')) || [],
    expandedIds: []
};

const API_BASE = 'https://www.googleapis.com/books/v1/volumes';
let searchTimer = null;

async function fetchBooks(query) {

    updateState({ loading: true });
    render();

    try {
        await new Promise(resolve => setTimeout(resolve, 800));

        const response = await fetch(`${API_BASE}?q=${encodeURIComponent(query)}&maxResults=21`);
        const data = await response.json();

        const processedBooks = (data.items || []).map(item => ({
            id: item.id,
            title: item.volumeInfo.title || 'Untitled',
            author: (item.volumeInfo.authors || ['Unknown Artist']).join(', '),
            category: (item.volumeInfo.categories || ['General']).join(', '),
            description: item.volumeInfo.description || 'No summary available for this archive entry.',
            image: item.volumeInfo.imageLinks?.thumbnail || 'https://via.placeholder.com/400x600?text=No+Cover',
            publishedDate: item.volumeInfo.publishedDate || '0000',
            saleability: item.saleInfo?.saleability || 'NOT_FOR_SALE'
        }));

        updateState({ books: processedBooks, loading: false });
    } catch (error) {
        console.error('Archive Access Error:', error);
        updateState({ books: [], loading: false });
    }

    render();
}

async function fetchInitialBooks() {
    updateState({ loading: true });
    render();

    const queries = [
        'thinking fast and slow',
        'ganbatte!',
        'class 10 Biology ncert',
        'Sex education',
        'Geronimo stilton',
        'chamak comic'
    ];

    try {
        const fetchPromises = queries.map(q => 
            fetch(`${API_BASE}?q=${encodeURIComponent(q)}&maxResults=1`).then(res => res.json())
        );

        const results = await Promise.all(fetchPromises);
        
        const initialBooks = results
            .filter(data => data.items && data.items.length > 0)
            .map(data => {
                const item = data.items[0];
                return {
                    id: item.id,
                    title: item.volumeInfo.title || 'Untitled',
                    author: (item.volumeInfo.authors || ['Unknown Artist']).join(', '),
                    category: (item.volumeInfo.categories || ['General']).join(', '),
                    description: item.volumeInfo.description || 'No summary available for this archive entry.',
                    image: item.volumeInfo.imageLinks?.thumbnail || 'https://via.placeholder.com/400x600?text=No+Cover',
                    publishedDate: item.volumeInfo.publishedDate || '0000',
                    saleability: item.saleInfo?.saleability || 'NOT_FOR_SALE'
                };
            });

        updateState({ books: initialBooks, loading: false });
    } catch (error) {
        console.error('Landing Page Error:', error);
        updateState({ books: [], loading: false });
    }

    render();
}

function updateState(newState) {

    state = { ...state, ...newState };
}

function toggleFavorite(id) {
    const isFav = state.favorites.includes(id);
    const newFavs = isFav 
        ? state.favorites.filter(favId => favId !== id)
        : [...state.favorites, id];
    
    updateState({ favorites: newFavs });
    localStorage.setItem('fav_pro', JSON.stringify(newFavs));
    render();
}

function toggleExpand(id) {
    const isExpanded = state.expandedIds.includes(id);
    const newExpanded = isExpanded
        ? state.expandedIds.filter(exId => exId !== id)
        : [...state.expandedIds, id];
    
    updateState({ expandedIds: newExpanded });
    render();
}

function handleSearch() {

    clearTimeout(searchTimer);
    const query = document.getElementById('searchInput').value;
    
    if (query.trim().length > 2) {
        searchTimer = setTimeout(() => fetchBooks(query), 500);
    } else if (query.trim().length === 0) {
        fetchInitialBooks();
    }
}


function handleUIUpdate() {
    render(); 
}

function toggleTheme() {
    document.body.classList.toggle('dark-mode');
    const isDark = document.body.classList.contains('dark-mode');
    localStorage.setItem('theme_pro', isDark ? 'dark' : 'light');
}



function render() {
    const grid = document.getElementById('booksGrid');
    const loading = document.getElementById('loading');
    const noResults = document.getElementById('noResults');

    loading.style.display = state.loading ? 'block' : 'none';


    const category = document.getElementById('genreFilter').value;
    const saleStatus = document.getElementById('priceFilter').value;
    const sortOrder = document.getElementById('sortOrder').value;

  
    const processed = state.books
        .filter(book => category === 'all' || book.category.toLowerCase().includes(category))
        .filter(book => saleStatus === 'all' || book.saleability === saleStatus)
        .sort((a, b) => {
            if (sortOrder === 'title-az') return a.title.localeCompare(b.title);
            if (sortOrder === 'title-za') return b.title.localeCompare(a.title);
            if (sortOrder === 'newest') return b.publishedDate.localeCompare(a.publishedDate);
            return 0;
        });


    noResults.style.display = (!state.loading && processed.length === 0) ? 'block' : 'none';
    grid.innerHTML = '';

    processed.map(book => {
        const card = createCard(book);
        grid.appendChild(card);
    });
}

function createCard(book) {
    const isFav = state.favorites.includes(book.id);
    const isExpanded = state.expandedIds.includes(book.id);
    
    const div = document.createElement('div');
    div.className = 'book-card';
    div.innerHTML = `
        <div class="card-image-box">
            <img src="${book.image}" alt="${book.title}">
        </div>
        <div class="card-content">
            <p class="card-meta">${book.category}</p>
            <h3 class="card-title">${book.title}</h3>
            <p class="card-author">${book.author}</p>
            <p class="card-desc ${isExpanded ? 'expanded' : ''}" onclick="toggleExpand('${book.id}')">
                ${book.description}
            </p>
        </div>
        <div class="card-footer">
            <div class="card-f-info">
                ${book.publishedDate.split('-')[0]} • ${book.saleability === 'FREE' ? 'FREE' : 'PAID'}
            </div>
            <button class="fav-btn ${isFav ? 'active' : ''}" onclick="toggleFavorite('${book.id}')">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path>
                </svg>
            </button>
        </div>
    `;
    return div;
}



function init() {
  
    if (localStorage.getItem('theme_pro') === 'dark') {
        document.body.classList.add('dark-mode');
    }

    document.getElementById('searchInput').addEventListener('input', handleSearch);
    document.getElementById('genreFilter').addEventListener('change', handleUIUpdate);
    document.getElementById('priceFilter').addEventListener('change', handleUIUpdate);
    document.getElementById('sortOrder').addEventListener('change', handleUIUpdate);
    document.getElementById('themeToggle').addEventListener('click', toggleTheme);

    fetchInitialBooks();
}

init();

