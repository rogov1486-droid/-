const searchForm = document.getElementById("searchForm");
const cityInput = document.getElementById("cityInput");
const statusText = document.getElementById("status");

const weatherCard = document.getElementById("weatherCard");
const cityName = document.getElementById("cityName");
const weatherIcon = document.getElementById("weatherIcon");
const description = document.getElementById("description");
const temperature = document.getElementById("temperature");
const humidity = document.getElementById("humidity");
const wind = document.getElementById("wind");

const forecast = document.getElementById("forecast");
const history = document.getElementById("history");
const clearHistory = document.getElementById("clearHistory");

const HISTORY_KEY = "weatherHistory";

const weatherDescriptions = {
    0: ["Ясно", "☀️"],
    1: ["Преимущественно ясно", "🌤️"],
    2: ["Переменная облачность", "⛅"],
    3: ["Пасмурно", "☁️"],
    45: ["Туман", "🌫️"],
    48: ["Изморозь", "🌫️"],
    51: ["Лёгкая морось", "🌦️"],
    53: ["Морось", "🌦️"],
    55: ["Сильная морось", "🌧️"],
    61: ["Небольшой дождь", "🌧️"],
    63: ["Дождь", "🌧️"],
    65: ["Сильный дождь", "🌧️"],
    71: ["Небольшой снег", "🌨️"],
    73: ["Снег", "❄️"],
    75: ["Сильный снег", "❄️"],
    80: ["Ливень", "🌧️"],
    81: ["Сильный ливень", "🌧️"],
    82: ["Очень сильный ливень", "⛈️"],
    95: ["Гроза", "⛈️"],
    96: ["Гроза с градом", "⛈️"],
    99: ["Сильная гроза", "⛈️"]
};

function getWeatherInfo(code) {
    return weatherDescriptions[code] ||
        ["Переменная погода", "🌡️"];
}

function showStatus(message) {
    statusText.textContent = message;
}

async function getCity(city) {
    const url =
        "https://geocoding-api.open-meteo.com/v1/search?name=" +
        encodeURIComponent(city) +
        "&count=1&language=ru&format=json";

    const response = await fetch(url);

    if (!response.ok) {
        throw new Error("Ошибка подключения к серверу.");
    }

    const data = await response.json();

    if (!data.results || data.results.length === 0) {
        throw new Error("Город не найден!");
    }

    return data.results[0];
}async function getWeather(latitude, longitude) {
    const params = new URLSearchParams({
        latitude: latitude,
        longitude: longitude,
        current: "temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m",
        daily: "weather_code,temperature_2m_max,temperature_2m_min",
        forecast_days: "5",
        timezone: "auto"
    });

    const response = await fetch(
        "https://api.open-meteo.com/v1/forecast?" + params
    );

    if (!response.ok) {
        throw new Error("Не удалось загрузить погоду.");
    }

    return await response.json();
}

function showWeather(place, data) {
    const current = data.current;
    const info = getWeatherInfo(current.weather_code);

    cityName.textContent =
        place.name + ", " + place.country;

    weatherIcon.textContent = info[1];
    weatherIcon.setAttribute("aria-label", info[0]);

    description.textContent = info[0];

    temperature.textContent =
        Math.round(current.temperature_2m) + "°C";

    humidity.textContent =
        current.relative_humidity_2m + "%";

    wind.textContent =
        current.wind_speed_10m + " км/ч";

    weatherCard.hidden = false;

    showForecast(data.daily);
}

function showForecast(daily) {
    forecast.replaceChildren();

    daily.time.forEach((date, index) => {
        const info = getWeatherInfo(
            daily.weather_code[index]
        );

        const item = document.createElement("div");
        item.className = "forecast-item";

        const day = document.createElement("p");
        day.textContent = new Date(date + "T12:00:00")
            .toLocaleDateString("ru-RU", {
                weekday: "short",
                day: "numeric"
            });

        const icon = document.createElement("div");
        icon.className = "forecast-icon";
        icon.textContent = info[1];

        const high = document.createElement("p");
        high.textContent =
            Math.round(daily.temperature_2m_max[index]) + "°";

        const low = document.createElement("p");
        low.textContent =
            Math.round(daily.temperature_2m_min[index]) + "°";

        item.append(day, icon, high, low);
        forecast.append(item);
    });
}

function getHistory() {
    try {
        const saved = JSON.parse(
            localStorage.getItem(HISTORY_KEY) || "[]"
        );

        return Array.isArray(saved) ? saved : [];
    } catch {
        return [];
    }
}

function saveCity(place) {
    let cities = getHistory();

    cities = cities.filter(city =>
        city.name.toLowerCase() !== place.name.toLowerCase()
    );

    cities.unshift({
        name: place.name,
        country: place.country
    });

    try {
        localStorage.setItem(
            HISTORY_KEY,
            JSON.stringify(cities.slice(0, 6))
        );
    } catch {
        showStatus("Не удалось сохранить историю.");
    }

    showHistory();
}function showHistory() {
    const cities = getHistory();

    history.replaceChildren();

    cities.forEach(city => {
        const button = document.createElement("button");

        button.textContent = city.name;
        button.type = "button";

        button.addEventListener("click", () => {
            loadWeather(city.name);
        });

        history.append(button);
    });
}

async function loadWeather(city) {
    if (!city.trim()) {
        showStatus("Введите название города.");
        return;
    }

    showStatus("Загрузка погоды...");

    try {
        const place = await getCity(city);
        const data = await getWeather(
            place.latitude,
            place.longitude
        );

        showWeather(place, data);
        saveCity(place);

        showStatus("Погода успешно обновлена!");
    } catch (error) {
        showStatus(error.message);
    }
}

// Поиск города
searchForm.addEventListener("submit", event => {
    event.preventDefault();
    loadWeather(cityInput.value);
});

// Очистка истории
clearHistory.addEventListener("click", () => {
    localStorage.removeItem(HISTORY_KEY);
    showHistory();
    showStatus("История очищена.");
});

// Изменение поля поиска
cityInput.addEventListener("input", () => {
    if (!cityInput.value.trim()) {
        showStatus("Введите название города.");
    }
});

// Отображение истории при запуске
showHistory();

