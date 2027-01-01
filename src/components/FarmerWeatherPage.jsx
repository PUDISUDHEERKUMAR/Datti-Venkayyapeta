import { useEffect, useState } from "react";
import PublicPageShell from "./PublicPageShell";
import "./FarmerCorner.css";

const WEATHER_CACHE_KEY = "villageWeatherCache";
const WEATHER_CACHE_DURATION = 15 * 60 * 1000;

const getWeatherDescription = (code) => {
    const descriptions = {
        0: "ఆకాశం నిర్మలంగా ఉంటుంది",
        1: "కొద్దిగా మేఘాలు",
        2: "పాక్షికంగా మేఘావృతం",
        3: "మేఘావృతం",
        45: "పొగమంచు",
        48: "దట్టమైన పొగమంచు",
        51: "తేలికపాటి చిరుజల్లులు",
        53: "మోస్తరు చిరుజల్లులు",
        55: "దట్టమైన చిరుజల్లులు",
        56: "తేలికపాటి గడ్డకట్టే చిరుజల్లులు",
        57: "దట్టమైన గడ్డకట్టే చిరుజల్లులు",
        61: "తేలికపాటి వర్షం",
        63: "మోస్తరు వర్షం",
        65: "భారీ వర్షం",
        66: "తేలికపాటి గడ్డకట్టే వర్షం",
        67: "భారీ గడ్డకట్టే వర్షం",
        71: "తేలికపాటి మంచు వర్షం",
        73: "మోస్తరు మంచు వర్షం",
        75: "భారీ మంచు వర్షం",
        77: "మంచు రేణువులు",
        80: "తేలికపాటి జల్లులు",
        81: "మోస్తరు జల్లులు",
        82: "భారీ జల్లులు",
        85: "తేలికపాటి మంచు జల్లులు",
        86: "భారీ మంచు జల్లులు",
        95: "ఉరుములతో కూడిన వర్షం",
        96: "వడగళ్లతో ఉరుములు",
        99: "భారీ వడగళ్లతో ఉరుములు"
    };

    return descriptions[code] || "వాతావరణ సమాచారం అందుబాటులో లేదు";
};

const getWeatherIcon = (code) => {
    if (code === 0) return "☀";
    if ([1, 2].includes(code)) return "🌤";
    if (code === 3) return "☁";
    if ([45, 48].includes(code)) return "🌫";
    if ([51, 53, 55, 56, 57].includes(code)) return "🌦";
    if ([61, 63, 65, 66, 67, 80, 81, 82].includes(code)) return "🌧";
    if ([71, 73, 75, 77, 85, 86].includes(code)) return "❄";
    if ([95, 96, 99].includes(code)) return "⛈";
    return "🌤";
};

const formatForecastDate = (date) =>
    new Date(date + "T00:00:00").toLocaleDateString("te-IN", {
        weekday: "short",
        day: "numeric",
        month: "short"
    });

function FarmerWeatherPage() {
    const [weather, setWeather] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        let cancelled = false;

        const fetchWeather = async () => {
            try {
                const cached = localStorage.getItem(WEATHER_CACHE_KEY);
                if (cached) {
                    try {
                        const parsed = JSON.parse(cached);
                        if (
                            parsed.timestamp &&
                            parsed.data?.current &&
                            parsed.data?.daily &&
                            Date.now() - parsed.timestamp < WEATHER_CACHE_DURATION
                        ) {
                            if (!cancelled) {
                                setWeather(parsed.data);
                                setLoading(false);
                            }
                            return;
                        }
                    } catch {
                        // ignore corrupted cache
                    }
                }

                const params = new URLSearchParams({
                    latitude: "18.4648",
                    longitude: "83.4577",
                    current: [
                        "temperature_2m",
                        "relative_humidity_2m",
                        "apparent_temperature",
                        "is_day",
                        "precipitation",
                        "rain",
                        "weather_code",
                        "wind_speed_10m",
                        "wind_direction_10m"
                    ].join(","),
                    daily: [
                        "weather_code",
                        "temperature_2m_max",
                        "temperature_2m_min",
                        "precipitation_probability_max",
                        "sunrise",
                        "sunset"
                    ].join(","),
                    timezone: "Asia/Kolkata",
                    forecast_days: "7"
                });

                const response = await fetch(
                    `https://api.open-meteo.com/v1/forecast?${params}`
                );

                if (!response.ok) {
                    throw new Error(`Weather API failed: ${response.status}`);
                }

                const data = await response.json();
                if (!data.current || !data.daily) {
                    throw new Error("Invalid weather response");
                }

                const weatherData = {
                    success: true,
                    location: {
                        name: "Datti Venkayyapeta",
                        mandal: "Badangi",
                        district: "Vizianagaram",
                        latitude: 18.4648,
                        longitude: 83.4577
                    },
                    current: data.current,
                    daily: data.daily
                };

                localStorage.setItem(
                    WEATHER_CACHE_KEY,
                    JSON.stringify({ timestamp: Date.now(), data: weatherData })
                );

                if (!cancelled) {
                    setWeather(weatherData);
                    setError("");
                }
            } catch {
                const cached = localStorage.getItem(WEATHER_CACHE_KEY);
                if (cached) {
                    try {
                        const parsed = JSON.parse(cached);
                        if (parsed.data?.current && parsed.data?.daily && !cancelled) {
                            setWeather(parsed.data);
                            setError("");
                            return;
                        }
                    } catch {
                        // ignore corrupted cache
                    }
                }

                if (!cancelled) {
                    setError("వాతావరణ సమాచారాన్ని పొందలేకపోయాము.");
                }
            } finally {
                if (!cancelled) setLoading(false);
            }
        };

        fetchWeather();
        return () => {
            cancelled = true;
        };
    }, []);

    return (
        <PublicPageShell title="Weather & Climate" fallback="/">
            <div className="farmer-page">
                <section className="farmer-header">
                    <h1>వాతావరణ &amp; శీతోష్ణస్థితి వివరాలు</h1>
                    <p>దత్తి వెంకయ్యపేట — ప్రస్తుత వాతావరణం మరియు 7 రోజుల సూచన</p>
                </section>

                <section className="farmer-section">
                    {loading && <p>వాతావరణ సమాచారం లోడ్ అవుతోంది...</p>}
                    {error && <p>{error}</p>}

                    {!loading && !error && weather && (
                        <>
                            <h2>ప్రస్తుత పరిస్థితులు</h2>
                            <div className="farmer-scroll">
                                <div className="farmer-card">
                                    <h3>ప్రస్తుత ఉష్ణోగ్రత</h3>
                                    <h2>
                                        {getWeatherIcon(weather.current.weather_code)}{" "}
                                        {weather.current.temperature_2m}°C
                                    </h2>
                                    <p>{getWeatherDescription(weather.current.weather_code)}</p>
                                    <p>
                                        అనుభూతి: {weather.current.apparent_temperature}°C
                                    </p>
                                </div>

                                <div className="farmer-card">
                                    <h3>తేమ శాతం</h3>
                                    <h2>{weather.current.relative_humidity_2m}%</h2>
                                    <p>ప్రస్తుత గాలిలో తేమ</p>
                                </div>

                                <div className="farmer-card">
                                    <h3>గాలి వేగం</h3>
                                    <h2>{weather.current.wind_speed_10m} km/h</h2>
                                    <p>ప్రస్తుత గాలి వేగం</p>
                                </div>

                                <div className="farmer-card">
                                    <h3>వర్షపాతం</h3>
                                    <h2>{weather.current.precipitation} mm</h2>
                                    <p>ప్రస్తుతం నమోదైన వర్షపాతం</p>
                                </div>
                            </div>

                            <h3>7 రోజుల వాతావరణ సూచన</h3>
                            <div className="farmer-scroll">
                                {weather.daily.time.map((date, index) => (
                                    <div className="farmer-card" key={date}>
                                        <h3>{formatForecastDate(date)}</h3>
                                        <h2>
                                            {getWeatherIcon(weather.daily.weather_code[index])}
                                        </h2>
                                        <p>
                                            {getWeatherDescription(weather.daily.weather_code[index])}
                                        </p>
                                        <p>
                                            గరిష్టం: {weather.daily.temperature_2m_max[index]}°C
                                        </p>
                                        <p>
                                            కనిష్టం: {weather.daily.temperature_2m_min[index]}°C
                                        </p>
                                        <p>
                                            వర్ష సూచన:{" "}
                                            {weather.daily.precipitation_probability_max[index]}%
                                        </p>
                                    </div>
                                ))}
                            </div>

                            <p>వాతావరణ సమాచారం: Open-Meteo</p>
                        </>
                    )}
                </section>
            </div>
        </PublicPageShell>
    );
}

export default FarmerWeatherPage;
