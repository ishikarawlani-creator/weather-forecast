// Open-Meteo API Endpoints
const GEO_API_URL = 'https://geocoding-api.open-meteo.com/v1/search';
const WEATHER_API_URL = 'https://api.open-meteo.com/v1/forecast';

// WMO Weather Code Mapping to human-readable strings
const weatherCodes = {
    0: 'Clear sky',
    1: 'Mainly clear', 2: 'Partly cloudy', 3: 'Overcast',
    45: 'Fog', 48: 'Depositing rime fog',
    51: 'Light drizzle', 53: 'Moderate drizzle', 55: 'Dense drizzle',
    61: 'Slight rain', 63: 'Moderate rain', 65: 'Heavy rain',
    71: 'Slight snow', 73: 'Moderate snow', 75: 'Heavy snow',
    77: 'Snow grains',
    80: 'Slight rain showers', 81: 'Moderate rain showers', 82: 'Violent rain showers',
    85: 'Slight snow showers', 86: 'Heavy snow showers',
    95: 'Thunderstorm', 96: 'Thunderstorm with slight hail', 99: 'Thunderstorm with heavy hail'
};

// DOM Elements
const searchForm = document.getElementById('search-form');
const cityInput = document.getElementById('city-input');
const loadingIndicator = document.getElementById('loading-indicator');
const errorMessage = document.getElementById('error-message');
const errorText = document.getElementById('error-text');
const weatherContent = document.getElementById('weather-content');

const locationName = document.getElementById('location-name');
const currentTemp = document.getElementById('current-temp');
const currentCondition = document.getElementById('current-condition');
const windSpeed = document.getElementById('wind-speed');
const forecastContainer = document.getElementById('forecast-container');

// Event Listener for the Search Form
searchForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const city = cityInput.value.trim();
    if (city) {
        fetchWeatherData(city);
    }
});

// Primary asynchronous data controller
async function fetchWeatherData(city) {
    showState('loading');
    
    try {
        // Step 1: Geocoding Endpoint (Convert city text to coordinates)
        const geoResponse = await fetch(`${GEO_API_URL}?name=${encodeURIComponent(city)}&count=1&language=en&format=json`);
        if (!geoResponse.ok) throw new Error('Network error reaching geocoding service.');
        
        const geoData = await geoResponse.json();
        if (!geoData.results || geoData.results.length === 0) {
            throw new Error(`Could not find "${city}". Please check spelling.`);
        }
        
        const { latitude, longitude, name, country } = geoData.results[0];
        const fullLocationLabel = `${name}, ${country}`;

        // Step 2: Forecast Endpoint (Use coordinates to fetch actual live weather)
        const weatherParams = `latitude=${latitude}&longitude=${longitude}&current_weather=true&daily=weathercode,temperature_2m_max,temperature_2m_min&timezone=auto`;
        const weatherResponse = await fetch(`${WEATHER_API_URL}?${weatherParams}`);
        if (!weatherResponse.ok) throw new Error('Network error reaching weather service.');
        
        const weatherData = await weatherResponse.json();
        
        // Render UI and Cache selection locally
        updateDashboardUI(fullLocationLabel, weatherData);
        localStorage.setItem('lastSearchedCity', city);
        showState('content');
        
    } catch (error) {
        showState('error', error.message);
    }
}

// Function to update visual view elements dynamically
function updateDashboardUI(location, data) {
    const current = data.current_weather;
    const daily = data.daily;

    // Set Current Weather Card Values
    locationName.textContent = location;
    currentTemp.textContent = `${Math.round(current.temperature)}°C`;
    currentCondition.textContent = weatherCodes[current.weathercode] || 'Unknown Conditions';
    windSpeed.textContent = `${current.windspeed} km/h`;

    // Generate Forecast Grid dynamic nodes
    forecastContainer.innerHTML = '';
    for (let i = 0; i < daily.time.length; i++) {
        const rawDate = new Date(daily.time[i]);
        // Format day label safely (e.g. "Mon")
        const dayLabel = rawDate.toLocaleDateString('en-US', { weekday: 'short' });
        
        const maxTemp = Math.round(daily.temperature_2m_max[i]);
        const minTemp = Math.round(daily.temperature_2m_min[i]);
        const conditionText = weatherCodes[daily.weathercode[i]] || 'Clear';

        const forecastCard = document.createElement('div');
        forecastCard.className = 'forecast-card';
        forecastCard.innerHTML = `
            <div class="forecast-date">${dayLabel}</div>
            <div class="forecast-temp">${maxTemp}° / ${minTemp}°</div>
            <div class="forecast-condition" style="font-size: 0.75rem; color: var(--text-muted);">${conditionText}</div>
        `;
        forecastContainer.appendChild(forecastCard);
    }
}

// Utility control to clean up visibility states cleanly
function showState(state, message = '') {
    loadingIndicator.classList.add('hidden');
    errorMessage.classList.add('hidden');
    weatherContent.classList.add('hidden');

    if (state === 'loading') {
        loadingIndicator.classList.remove('hidden');
    } else if (state === 'error') {
        errorText.textContent = message;
        errorMessage.classList.remove('hidden');
    } else if (state === 'content') {
        weatherContent.classList.remove('hidden');
    }
}

// Check for Ground Rule Persistent Feature on Application Initialization
window.addEventListener('DOMContentLoaded', () => {
    const savedCity = localStorage.getItem('lastSearchedCity');
    if (savedCity) {
        cityInput.value = savedCity;
        fetchWeatherData(savedCity);
    }
});