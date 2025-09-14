// API Integration for Event Calendar - All Events Page
// Configuration - Update these URLs based on your Django server
const API_CONFIG = {
    baseUrl: CONFIG ? `http://${CONFIG.DJANGO_HOST}:${CONFIG.DJANGO_PORT}` : 'http://localhost:8000',
    endpoints: {
        events: CONFIG ? CONFIG.API_ENDPOINTS.events : '/api/events/',
        subscribe: CONFIG ? CONFIG.API_ENDPOINTS.subscribe : '/api/subscribe/'
    }
};

// Global variables
let allEvents = [];
let filteredEvents = [];

// Utility functions
function parseDate(dateString) {
    // Parse dd-mm-yyyy format
    if (typeof dateString === 'string' && dateString.includes('-')) {
        const parts = dateString.split('-');
        if (parts.length === 3) {
            const day = parseInt(parts[0], 10);
            const month = parseInt(parts[1], 10) - 1; // Month is 0-indexed in JavaScript Date
            const year = parseInt(parts[2], 10);
            return new Date(year, month, day);
        }
    }
    // Fallback to regular Date parsing
    return new Date(dateString);
}

function formatDate(dateString) {
    const date = parseDate(dateString);
    if (isNaN(date.getTime())) {
        return 'Invalid Date';
    }
    const options = { 
        year: 'numeric', 
        month: 'short', 
        day: 'numeric' 
    };
    return date.toLocaleDateString('en-US', options);
}

function getMonthAbbreviation(dateString) {
    const date = parseDate(dateString);
    if (isNaN(date.getTime())) {
        return 'Invalid';
    }
    return date.toLocaleDateString('en-US', { month: 'short' });
}

function getDay(dateString) {
    const date = parseDate(dateString);
    if (isNaN(date.getTime())) {
        return 'Invalid';
    }
    return date.getDate();
}

// Event card creation
function createEventCard(event) {
    const eventDate = parseDate(event.date);
    const month = getMonthAbbreviation(event.date);
    const day = getDay(event.date);
    
    // Check if event is in the past
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const isPastEvent = eventDate < today;
    
    return `
        <div>
            <div class="uk-card uk-card-small uk-card-default uk-card-hover uk-border-rounded-large uk-overflow-hidden ${isPastEvent ? 'uk-card-muted' : ''}">
                <div class="uk-card-media-top uk-inline uk-light">
                    <img src="https://source.unsplash.com/640x380/?event,conference" alt="${event.activity}">
                    <div class="uk-position-cover uk-overlay-xlight"></div>
                    ${isPastEvent ? '<div class="uk-position-small uk-position-top-left"><span class="uk-label uk-label-warning">Past Event</span></div>' : ''}
                    <div class="uk-position-small uk-position-top-right">
                        <a href="#" class="uk-icon-button uk-like uk-position-z-index uk-position-relative" 
                           data-uk-icon="heart" onclick="toggleFavorite(this)"></a>
                    </div>            
                </div>
                <div class="uk-card-body">
                    <div data-uk-grid>
                        <div class="uk-width-auto uk-text-center">
                            <span class="uk-display-block uk-text-small uk-text-bold uk-text-primary uk-text-uppercase">${month}</span>
                            <span class="uk-display-block uk-h4 uk-margin-xsmall-top">${day}</span>
                        </div>
                        <div class="uk-width-expand">
                            <h3 class="uk-card-title">${event.activity}</h3>
                            <p class="uk-text-muted uk-text-small">${event.details}</p>
                            ${event.chapters ? `<p class="uk-text-primary uk-text-small"><strong>Chapter:</strong> ${event.chapters}</p>` : ''}
                        </div>
                    </div>
                </div>
                <a href="event.html?id=${event.id || 'default'}" class="uk-position-cover"></a>
            </div>
        </div>
    `;
}

// API functions
async function fetchEvents() {
    try {
        showLoading(true);
        const response = await fetch(`${API_CONFIG.baseUrl}${API_CONFIG.endpoints.events}`);
        
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        const events = await response.json();
        
        // Show all events (including past ones) - no date filtering
        const sortedEvents = events.filter(event => {
            const eventDate = parseDate(event.date);
            return !isNaN(eventDate.getTime()); // Only skip events with invalid dates
        });
        
        // Sort events by date (earliest first - chronological order)
        sortedEvents.sort((a, b) => {
            const dateA = parseDate(a.date);
            const dateB = parseDate(b.date);
            return dateA - dateB; // Sort earliest first for chronological order
        });
        
        allEvents = sortedEvents;
        filteredEvents = [...sortedEvents];
        
        populateChapterFilter(sortedEvents);
        displayEvents(sortedEvents);
        showLoading(false);
        
    } catch (error) {
        console.error('Error fetching events:', error);
        showError('Failed to load events. Please check your connection and try again.');
        showLoading(false);
    }
}

async function subscribeUser(email) {
    try {
        const response = await fetch(`${API_CONFIG.baseUrl}${API_CONFIG.endpoints.subscribe}`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ email: email })
        });
        
        const result = await response.json();
        return result;
        
    } catch (error) {
        console.error('Error subscribing user:', error);
        return { success: false, message: 'Subscription failed. Please try again.' };
    }
}

// Display functions
function displayEvents(events) {
    const container = document.getElementById('eventsContainer');
    const noEventsMessage = document.getElementById('noEventsMessage');
    
    if (events.length === 0) {
        container.innerHTML = '';
        noEventsMessage.classList.remove('uk-hidden');
    } else {
        noEventsMessage.classList.add('uk-hidden');
        container.innerHTML = events.map(createEventCard).join('');
    }
}

function showLoading(show) {
    const loadingIndicator = document.getElementById('loadingIndicator');
    if (show) {
        loadingIndicator.classList.remove('uk-hidden');
    } else {
        loadingIndicator.classList.add('uk-hidden');
    }
}

function showError(message) {
    const container = document.getElementById('eventsContainer');
    container.innerHTML = `
        <div class="uk-width-1-1">
            <div class="uk-alert-danger" data-uk-alert>
                <a class="uk-alert-close" data-uk-close></a>
                <p>${message}</p>
            </div>
        </div>
    `;
}

function populateChapterFilter(events) {
    const chapterSelect = document.getElementById('searchChapter');
    const chapters = [...new Set(events.map(event => event.chapters).filter(Boolean))];
    
    // Clear existing options except "All Chapters"
    chapterSelect.innerHTML = '<option value="">All Chapters</option>';
    
    chapters.forEach(chapter => {
        const option = document.createElement('option');
        option.value = chapter;
        option.textContent = chapter;
        chapterSelect.appendChild(option);
    });
}

// Filter functions
function filterEvents() {
    const searchActivity = document.getElementById('searchActivity').value.toLowerCase();
    const searchChapter = document.getElementById('searchChapter').value;
    const searchDate = document.getElementById('datepicker').value;
    const typeFilter = document.getElementById('typeFilter').value;
    const categoryFilter = document.getElementById('categoryFilter').value;
    
    filteredEvents = allEvents.filter(event => {
        const matchesActivity = !searchActivity || 
            event.activity.toLowerCase().includes(searchActivity) ||
            event.details.toLowerCase().includes(searchActivity);
        
        const matchesChapter = !searchChapter || event.chapters === searchChapter;
        
        // Handle date comparison for dd-mm-yyyy format
        let matchesDate = !searchDate;
        if (searchDate && event.date) {
            // Convert both dates to comparable format
            const eventDate = parseDate(event.date);
            const filterDate = new Date(searchDate);
            if (!isNaN(eventDate.getTime()) && !isNaN(filterDate.getTime())) {
                matchesDate = eventDate.toDateString() === filterDate.toDateString();
            }
        }
        
        // For type and category filters, you might need to add these fields to your Event model
        // For now, we'll skip these filters or implement basic logic
        const matchesType = !typeFilter; // Implement based on your needs
        const matchesCategory = !categoryFilter; // Implement based on your needs
        
        return matchesActivity && matchesChapter && matchesDate && matchesType && matchesCategory;
    });
    
    displayEvents(filteredEvents);
}

// Event handlers
function toggleFavorite(element) {
    element.classList.toggle('uk-text-danger');
    // You can implement favorite functionality here
    // Maybe save to localStorage or send to server
}

function handleSubscription(event) {
    event.preventDefault();
    
    const email = document.getElementById('subscriptionEmail').value;
    const messageDiv = document.getElementById('subscriptionMessage');
    
    if (!email) {
        showSubscriptionMessage('Please enter a valid email address.', 'danger');
        return;
    }
    
    // Show loading state
    const submitBtn = event.target.querySelector('button[type="submit"]');
    const originalText = submitBtn.textContent;
    submitBtn.textContent = 'Subscribing...';
    submitBtn.disabled = true;
    
    subscribeUser(email).then(result => {
        if (result.success) {
            showSubscriptionMessage(result.message || 'Successfully subscribed!', 'success');
            document.getElementById('subscriptionEmail').value = '';
        } else {
            showSubscriptionMessage(result.message || 'Subscription failed. Please try again.', 'danger');
        }
        
        // Reset button
        submitBtn.textContent = originalText;
        submitBtn.disabled = false;
    });
}

function showSubscriptionMessage(message, type) {
    const messageDiv = document.getElementById('subscriptionMessage');
    messageDiv.className = `uk-margin uk-alert-${type}`;
    messageDiv.textContent = message;
    messageDiv.classList.remove('uk-hidden');
    
    // Hide message after 5 seconds
    setTimeout(() => {
        messageDiv.classList.add('uk-hidden');
    }, 5000);
}

// Search functionality
function setupSearch() {
    const searchInput = document.getElementById('searchInput');
    const searchForm = document.getElementById('searchForm');
    
    if (searchForm) {
        searchForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const query = searchInput.value.toLowerCase();
            
            filteredEvents = allEvents.filter(event => 
                event.activity.toLowerCase().includes(query) ||
                event.details.toLowerCase().includes(query) ||
                (event.chapters && event.chapters.toLowerCase().includes(query))
            );
            
            displayEvents(filteredEvents);
            
            // Scroll to events section
            document.getElementById('events-section').scrollIntoView({ behavior: 'smooth' });
        });
    }
}

// Initialize the application
document.addEventListener('DOMContentLoaded', function() {
    // Fetch events when page loads
    fetchEvents();
    
    // Setup event listeners
    document.getElementById('filterEvents').addEventListener('click', (e) => {
        e.preventDefault();
        filterEvents();
    });
    
    // Setup filter change listeners
    document.getElementById('searchActivity').addEventListener('input', filterEvents);
    document.getElementById('searchChapter').addEventListener('change', filterEvents);
    document.getElementById('datepicker').addEventListener('change', filterEvents);
    document.getElementById('typeFilter').addEventListener('change', filterEvents);
    document.getElementById('categoryFilter').addEventListener('change', filterEvents);
    
    // Setup subscription form
    document.getElementById('subscriptionForm').addEventListener('submit', handleSubscription);
    
    // Setup search functionality
    setupSearch();
    
    // Setup periodic refresh (every 5 minutes)
    setInterval(fetchEvents, 5 * 60 * 1000);
});

// Export functions for global use
window.toggleFavorite = toggleFavorite;
window.API_CONFIG = API_CONFIG;
