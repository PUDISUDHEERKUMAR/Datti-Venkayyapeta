
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import "./FarmerCorner.css";

const API_URL =
    import.meta.env.VITE_API_URL || "http://localhost:5000";

const WEATHER_CACHE_KEY = "villageWeatherCache";
const WEATHER_CACHE_DURATION = 15 * 60 * 1000;

function FarmerCorner() {
    const [news, setNews] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const [nearbyPrices, setNearbyPrices] = useState([]);
    const [otherPrices, setOtherPrices] = useState([]);
    const [marketLoading, setMarketLoading] = useState(true);
    const [marketError, setMarketError] = useState("");

    const [weather, setWeather] = useState(null);
    const [weatherLoading, setWeatherLoading] = useState(true);
    const [weatherError, setWeatherError] = useState("");

    // Agriculture news
    useEffect(() => {
        fetch(`${API_URL}/api/farmers/news`)
            .then((response) => {
                if (!response.ok) {
                    throw new Error("Failed to fetch news");
                }
                return response.json();
            })
            .then((data) => {
                setNews(data.news || []);
                setLoading(false);
            })
            .catch((err) => {
                console.error("News API Error:", err);
                setError("వార్తలను పొందడంలో సమస్య ఏర్పడింది.");
                setLoading(false);
            });
    }, []);

    // Market prices
    useEffect(() => {
        fetch(`${API_URL}/api/farmers/market-prices`)
            .then((response) => {
                if (!response.ok) {
                    throw new Error("Failed to fetch market prices");
                }
                return response.json();
            })
            .then((data) => {
                setNearbyPrices(data.nearbyPrices || []);
                setOtherPrices(data.otherPrices || []);
                setMarketLoading(false);
            })
            .catch((err) => {
                console.error("Market Prices API Error:", err);
                setMarketError("మార్కెట్ ధరలను పొందడంలో సమస్య ఏర్పడింది.");
                setMarketLoading(false);
            });
    }, []);

    // Village weather directly from Open-Meteo
    useEffect(() => {
        let cancelled = false;

        const fetchWeather = async () => {
            try {
                // Check browser cache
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
                                setWeatherLoading(false);
                            }
                            return;
                        }
                    } catch (cacheError) {
                        console.error("Weather cache error:", cacheError);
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
                    throw new Error(
                        `Weather API failed: ${response.status}`
                    );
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

                // Cache successful weather response
                localStorage.setItem(
                    WEATHER_CACHE_KEY,
                    JSON.stringify({
                        timestamp: Date.now(),
                        data: weatherData
                    })
                );

                if (!cancelled) {
                    setWeather(weatherData);
                    setWeatherError("");
                }

            } catch (err) {
                console.error("Weather API Error:", err);

                // Try previously saved weather data
                const cached = localStorage.getItem(WEATHER_CACHE_KEY);

                if (cached) {
                    try {
                        const parsed = JSON.parse(cached);

                        if (
                            parsed.data?.current &&
                            parsed.data?.daily &&
                            !cancelled
                        ) {
                            setWeather(parsed.data);
                            setWeatherError("");
                            return;
                        }
                    } catch (cacheError) {
                        console.error("Weather cache error:", cacheError);
                    }
                }

                if (!cancelled) {
                    setWeatherError(
                        "వాతావరణ సమాచారాన్ని పొందలేకపోయాము."
                    );
                }

            } finally {
                if (!cancelled) {
                    setWeatherLoading(false);
                }
            }
        };

        fetchWeather();

        return () => {
            cancelled = true;
        };
    }, []);

    const cropNames = {
        "Ragi(Finger Millet)": "రాగులు",
        "Paddy(Common)": "సాధారణ వరి",
        "Paddy(Fine/Superfine/Grade A)": "సన్న రకం వరి",
        "Paddy": "వరి",
        "Rice": "బియ్యం",
        "Maize": "మొక్కజొన్న",
        "Cotton": "పత్తి",
        "Groundnut": "వేరుశనగ",
        "Ground Nut Seed": "వేరుశనగ విత్తనాలు",
        "Red Gram": "కందులు",
        "Red gram/Arhar/Tur(whole)": "కందులు",
        "Red gram split/Arhar dal/Tur dal": "కందిపప్పు",
        "Green Gram(Moong)(Whole)": "పెసలు",
        "Black Gram(Urd Beans)(Whole)": "మినుములు",
        "Chili Red": "ఎర్ర మిరపకాయలు",
        "Tomato": "టమాటా",
        "Onion": "ఉల్లిపాయలు",
        "Turmeric": "పసుపు",
        "Banana": "అరటిపండ్లు",
        "Bengal Gram(Gram)(Whole)": "శనగలు",
        "Cashewnuts": "జీడిపప్పు",
        "Coconut": "కొబ్బరికాయలు",
        "Gur(Jaggery)": "బెల్లం",
        "Jowar(Sorghum)": "జొన్నలు",
        "Mousambi(Sweet Lime)": "బత్తాయి",
        "Papaya": "బొప్పాయి",
        "Sesamum(Sesame,Gingelly,Til)": "నువ్వులు",
        "Tamarind Fruit": "చింతపండు"
    };

    const districtNames = {
        "Visakhapatnam": "విశాఖపట్నం",
        "Anakapalli": "అనకాపల్లి",
        "Anakapally": "అనకాపల్లి",
        "Vijayanagaram": "విజయనగరం",
        "Vizianagaram": "విజయనగరం",
        "Ananthapuramu": "అనంతపురం",
        "East Godavari": "తూర్పు గోదావరి",
        "West Godavari": "పశ్చిమ గోదావరి",
        "Srikakulam": "శ్రీకాకుళం",
        "Kakinada": "కాకినాడ",
        "Krishna": "కృష్ణా",
        "Nandyal": "నంద్యాల",
        "Palnadu": "పల్నాడు",
        "Prakasam": "ప్రకాశం",
        "YSR Kadapa": "వైఎస్ఆర్ కడప",
        "Tirupathi": "తిరుపతి",
        "Chittor": "చిత్తూరు",
        "Kurnool": "కర్నూలు",
        "Annamayya": "అన్నమయ్య",
        "Bapatla": "బాపట్ల",
        "Eluru": "ఏలూరు",
        "Parvathipuram Manyam": "పార్వతీపురం మన్యం",
        "Sri Sathya Sai": "శ్రీ సత్యసాయి",
        "Alluri Sitharama Raju": "అల్లూరి సీతారామరాజు",
        "Dr.B.R.A.Konaseema": "డాక్టర్ బి.ఆర్. అంబేద్కర్ కోనసీమ",
        "Polavaram": "పోలవరం"
    };

    // Translate weather codes into Telugu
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

    const formatForecastDate = (date) => {
        return new Date(date + "T00:00:00").toLocaleDateString(
            "te-IN",
            {
                weekday: "short",
                day: "numeric",
                month: "short"
            }
        );
    };

    const NewsCards = ({ items }) => (
        <div className="farmer-scroll">
            {items.map((item, index) => (
                <div className="farmer-card" key={item.link || index}>
                    <h3>{item.title}</h3>

                    <p>{item.publisher || "వార్తా సంస్థ"}</p>

                    <p>
                        {item.publishedAt
                            ? new Date(item.publishedAt).toLocaleDateString("en-IN")
                            : "తేదీ అందుబాటులో లేదు"}
                    </p>

                    {item.link && (
                        <a
                            href={item.link}
                            target="_blank"
                            rel="noopener noreferrer"
                        >
                            పూర్తి వార్త చదవండి
                        </a>
                    )}
                </div>
            ))}
        </div>
    );

    const MarketCards = ({ items }) => (
        <div className="farmer-scroll">
            {items.map((item, index) => (
                <div
                    className="farmer-card"
                    key={`${item.date}-${item.market}-${item.commodity}-${index}`}
                >
                    <h3>
                        {cropNames[item.commodity] || item.commodity}
                    </h3>

                    <p>మార్కెట్: {item.market}</p>

                    <p>
                        జిల్లా:{" "}
                        {districtNames[item.district] || item.district}
                    </p>

                    <p>
                        కనిష్ట ధర: ₹
                        {Number(item.min_price).toLocaleString("en-IN", {
                            maximumFractionDigits: 2
                        })}
                    </p>

                    <p>
                        గరిష్ట ధర: ₹
                        {Number(item.max_price).toLocaleString("en-IN", {
                            maximumFractionDigits: 2
                        })}
                    </p>

                    <p>
                        మోడల్ ధర: ₹
                        {Number(item.modal_price).toLocaleString("en-IN", {
                            maximumFractionDigits: 2
                        })}
                    </p>

                    <p>
                        తేదీ:{" "}
                        {item.date
                            ? new Date(item.date + "T00:00:00").toLocaleDateString("en-IN")
                            : "అందుబాటులో లేదు"}
                    </p>

                    <p>ధరలు క్వింటాల్‌కు (100 కిలోలు)</p>
                </div>
            ))}
        </div>
    );

    return (
        <div className="farmer-page">

            <section className="farmer-header">
                <h1>మన రైతు వేదిక</h1>
                <p>మన రైతుల అభివృద్ధి కోసం మన ఊరి ప్రత్యేక వేదిక</p>
            </section>

            {/* Agriculture News */}
            <section className="farmer-section">
                <h2>పంట కబుర్లు</h2>
                <p>ఆంధ్రప్రదేశ్ మరియు దేశవ్యాప్తంగా తాజా వ్యవసాయ వార్తలు</p>

                {loading && <p>వార్తలు లోడ్ అవుతున్నాయి...</p>}

                {error && <p>{error}</p>}

                {!loading && !error && (
                    news.length > 0 ? (
                        <NewsCards items={news} />
                    ) : (
                        <p>వార్తలు అందుబాటులో లేవు.</p>
                    )
                )}
            </section>

            {/* Market Prices */}
            <section className="farmer-section">
                <h2>మార్కెట్ ధరలు</h2>
                <p>ఆంధ్రప్రదేశ్ మార్కెట్లలో పంటల తాజా ధరలు</p>

                {marketLoading && (
                    <p>మార్కెట్ ధరలు లోడ్ అవుతున్నాయి...</p>
                )}

                {marketError && <p>{marketError}</p>}

                {!marketLoading && !marketError && (
                    <>
                        <h3>సమీప మార్కెట్ ధరలు</h3>
                        <p>విశాఖపట్నం, అనకాపల్లి మరియు విజయనగరం జిల్లాలు</p>

                        {nearbyPrices.length > 0 ? (
                            <MarketCards items={nearbyPrices} />
                        ) : (
                            <p>సమీప మార్కెట్ల ధరలు అందుబాటులో లేవు.</p>
                        )}

                        <h3>ఆంధ్రప్రదేశ్ ఇతర మార్కెట్ ధరలు</h3>
                        <p>రాష్ట్రంలోని ఇతర జిల్లాల మార్కెట్ ధరలు</p>

                        {otherPrices.length > 0 ? (
                            <MarketCards items={otherPrices.slice(0, 20)} />
                        ) : (
                            <p>ఇతర మార్కెట్ల ధరలు అందుబాటులో లేవు.</p>
                        )}
                    </>
                )}
            </section>

            {/* Weather Information */}
            <section className="farmer-section">
                <h2>వాతావరణ సమాచారం</h2>
                <p>దత్తి వెంకయ్యపేట గ్రామానికి తాజా వాతావరణ వివరాలు</p>

                {weatherLoading && (
                    <p>వాతావరణ సమాచారం లోడ్ అవుతోంది...</p>
                )}

                {weatherError && <p>{weatherError}</p>}

                {!weatherLoading && !weatherError && weather && (
                    <>
                        <div className="farmer-scroll">

                            <div className="farmer-card">
                                <h3>ప్రస్తుత వాతావరణం</h3>

                                <h2>
                                    {getWeatherIcon(weather.current.weather_code)}
                                    {" "}
                                    {weather.current.temperature_2m}°C
                                </h2>

                                <p>
                                    {getWeatherDescription(
                                        weather.current.weather_code
                                    )}
                                </p>

                                <p>
                                    అనుభూతి ఉష్ణోగ్రత:{" "}
                                    {weather.current.apparent_temperature}°C
                                </p>
                            </div>

                            <div className="farmer-card">
                                <h3>తేమ శాతం</h3>
                                <h2>
                                    {weather.current.relative_humidity_2m}%
                                </h2>
                                <p>ప్రస్తుత గాలిలో తేమ</p>
                            </div>

                            <div className="farmer-card">
                                <h3>గాలి వేగం</h3>
                                <h2>
                                    {weather.current.wind_speed_10m} km/h
                                </h2>
                                <p>ప్రస్తుత గాలి వేగం</p>
                            </div>

                            <div className="farmer-card">
                                <h3>వర్షపాతం</h3>
                                <h2>
                                    {weather.current.precipitation} mm
                                </h2>
                                <p>ప్రస్తుతం నమోదైన వర్షపాతం</p>
                            </div>

                        </div>

                        <h3>7 రోజుల వాతావరణ సూచన</h3>
                        <p>రాబోయే ఏడు రోజుల ఉష్ణోగ్రతలు మరియు వర్ష సూచన</p>

                        <div className="farmer-scroll">
                            {weather.daily.time.map((date, index) => (
                                <div className="farmer-card" key={date}>
                                    <h3>
                                        {formatForecastDate(date)}
                                    </h3>

                                    <h2>
                                        {getWeatherIcon(
                                            weather.daily.weather_code[index]
                                        )}
                                    </h2>

                                    <p>
                                        {getWeatherDescription(
                                            weather.daily.weather_code[index]
                                        )}
                                    </p>

                                    <p>
                                        గరిష్టం:{" "}
                                        {weather.daily.temperature_2m_max[index]}°C
                                    </p>

                                    <p>
                                        కనిష్టం:{" "}
                                        {weather.daily.temperature_2m_min[index]}°C
                                    </p>

                                    <p>
                                        వర్ష సూచన:{" "}
                                        {weather.daily.precipitation_probability_max[index]}%
                                    </p>
                                </div>
                            ))}
                        </div>

                        <p>
                            వాతావరణ సమాచారం: Open-Meteo
                        </p>

                        <div style={{ marginTop: "18px" }}>
                            <Link
                                to="/farmers/weather"
                                style={{
                                    display: "inline-flex",
                                    alignItems: "center",
                                    gap: "8px",
                                    padding: "10px 18px",
                                    borderRadius: "7px",
                                    background: "#218447",
                                    color: "#ffffff",
                                    textDecoration: "none",
                                    fontWeight: 600,
                                    fontSize: "14px"
                                }}
                            >
                                <span>పూర్తి వాతావరణ వివరాలు చూడండి</span>
                                <i className="fa-solid fa-arrow-right" aria-hidden="true"></i>
                            </Link>
                        </div>
                    </>
                )}
            </section>

        </div>
    );
}

export default FarmerCorner;
