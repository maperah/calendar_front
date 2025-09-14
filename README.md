# Event Calendar Frontend

This is the frontend for the Event Calendar application that connects to a Django backend API.

## Features

- **Dynamic Event Loading**: Fetches events from Django API
- **Email Subscription**: Users can subscribe to event updates
- **Event Filtering**: Filter events by activity, chapter, date, type, and category
- **Search Functionality**: Search events by activity name, details, or chapter
- **Responsive Design**: Built with UIKit framework
- **Real-time Updates**: Automatically refreshes events every 5 minutes

## Setup Instructions

### 1. Django Backend Setup

Make sure your Django backend has the following API endpoints:

```python
# urls.py
from django.urls import path
from . import views

urlpatterns = [
    path('api/events/', views.get_events, name='get_events'),
    path('api/subscribe/', views.subscribe, name='subscribe'),
]
```

### 2. CORS Configuration

Add CORS headers to your Django settings to allow frontend requests:

```python
# settings.py
INSTALLED_APPS = [
    # ... other apps
    'corsheaders',
]

MIDDLEWARE = [
    # ... other middleware
    'corsheaders.middleware.CorsMiddleware',
    'django.middleware.common.CommonMiddleware',
]

# Allow requests from your frontend
CORS_ALLOWED_ORIGINS = [
    "http://localhost:3000",  # if using a dev server
    "http://127.0.0.1:3000",
    # Add your production domains here
]

# Or for development, allow all origins (not recommended for production)
CORS_ALLOW_ALL_ORIGINS = True
```

### 3. Frontend Configuration

Update the configuration in `js/config.js`:

```javascript
const CONFIG = {
    // Update these settings for your Django server
    DJANGO_HOST: 'localhost',  // Your Django server host
    DJANGO_PORT: 8000,         // Your Django server port
    
    // These should match your Django URL patterns
    API_ENDPOINTS: {
        events: '/api/events/',
        subscribe: '/api/subscribe/'
    }
};
```

### 4. Django Models

Ensure your Django models match the expected structure:

```python
# models.py
from django.db import models

class Event(models.Model):
    date = models.DateField()
    activity = models.CharField(max_length=200)
    details = models.TextField()
    chapters = models.CharField(max_length=100, blank=True)
    
    def __str__(self):
        return f"{self.activity} - {self.date}"

class Subscriber(models.Model):
    email = models.EmailField(unique=True)
    created_at = models.DateTimeField(auto_now_add=True)
    
    def __str__(self):
        return self.email
```

### 5. Django Views

Your views should return data in the expected format:

```python
# views.py
from django.shortcuts import render
from django.http import JsonResponse
from django.views.decorators.csrf import csrf_exempt
from .models import Event, Subscriber
import json

def get_events(request):
    events = Event.objects.all().values('id', 'date', 'activity', 'details', 'chapters')
    return JsonResponse(list(events), safe=False)

@csrf_exempt
def subscribe(request):
    if request.method == 'POST':
        data = json.loads(request.body)
        email = data.get('email')
        if email:
            subscriber, created = Subscriber.objects.get_or_create(email=email)
            if created:
                return JsonResponse({'success': True, 'message': 'Subscription successful'})
            return JsonResponse({'success': False, 'message': 'Email already subscribed'})
    return JsonResponse({'success': False, 'message': 'Invalid request'})
```

## File Structure

```
/
├── index.html              # Main page (events calendar)
├── events.html             # Alternative events page
├── css/
│   └── main.css           # Main stylesheet
├── js/
│   ├── config.js          # Configuration file
│   ├── api-integration.js # API integration logic
│   ├── datepicker.js      # Date picker functionality
│   └── uikit.js          # UIKit framework
└── img/                   # Images and assets
```

## Usage

1. **View Events**: Events are automatically loaded when the page loads
2. **Search Events**: Use the search bar in the navigation to find specific events
3. **Filter Events**: Use the filter options in the header banner to narrow down events
4. **Subscribe**: Click the "Subscribe" button to get email notifications about new events

## API Integration Details

### Events API
- **Endpoint**: `GET /api/events/`
- **Response**: Array of event objects
- **Event Object**:
  ```json
  {
    "id": 1,
    "date": "2025-09-15",
    "activity": "Workshop on Django",
    "details": "Learn Django development",
    "chapters": "Tech Chapter"
  }
  ```

### Subscription API
- **Endpoint**: `POST /api/subscribe/`
- **Request Body**:
  ```json
  {
    "email": "user@example.com"
  }
  ```
- **Response**:
  ```json
  {
    "success": true,
    "message": "Subscription successful"
  }
  ```

## Troubleshooting

### Common Issues

1. **CORS Errors**: Make sure CORS is properly configured in Django
2. **API Not Found**: Check that your Django URLs match the configuration
3. **No Events Loading**: Verify Django server is running and accessible
4. **Subscription Not Working**: Check Django view and ensure CSRF is properly handled

### Development Tips

1. Use browser developer tools to check for JavaScript errors
2. Monitor network requests to see if API calls are successful
3. Check Django server logs for backend errors
4. Ensure your Django development server allows connections from your frontend

## Production Deployment

1. Update `js/config.js` with production server details
2. Ensure CORS settings are properly configured for production domains
3. Use HTTPS in production
4. Consider using environment variables for configuration

## Browser Support

This application uses modern JavaScript features and requires:
- Chrome 60+
- Firefox 55+
- Safari 12+
- Edge 79+
