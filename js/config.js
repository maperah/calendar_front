// Configuration file for API endpoints
// Update these settings based on your Django server configuration

const CONFIG = {
    // Django server configuration
    DJANGO_HOST: 'localhost',
    DJANGO_PORT: 8000,
    
    // API endpoints (relative to Django server)
    API_ENDPOINTS: {
        events: '/api/events/',
        subscribe: '/api/subscribe/'
    },
    
    // CORS settings
    CORS_ENABLED: true,
    
    // Get full API URL
    getApiUrl: function(endpoint) {
        return `http://${this.DJANGO_HOST}:${this.DJANGO_PORT}${this.API_ENDPOINTS[endpoint]}`;
    }
};

// Export for use in other files
if (typeof module !== 'undefined' && module.exports) {
    module.exports = CONFIG;
}
