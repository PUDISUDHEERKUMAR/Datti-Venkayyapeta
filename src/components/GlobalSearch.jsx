
import { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import "./GlobalSearch.css";

const API_URL = import.meta.env.VITE_API_URL || "https://datti-venkayyapeta.onrender.com";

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
    "Srikakulam": "శ్రీకాకుళం",
    "Kakinada": "కాకినాడ",
    "East Godavari": "తూర్పు గోదావరి",
    "West Godavari": "పశ్చిమ గోదావరి"
};

const weatherDescriptions = {
    0: "ఆకాశం నిర్మలంగా ఉంటుంది",
    1: "కొద్దిగా మేఘాలు",
    2: "పాక్షికంగా మేఘావృతం",
    3: "మేఘావృతం",
    45: "పొగమంచు",
    48: "దట్టమైన పొగమంచు",
    51: "తేలికపాటి చిరుజల్లులు",
    53: "మోస్తరు చిరుజల్లులు",
    55: "దట్టమైన చిరుజల్లులు",
    61: "తేలికపాటి వర్షం",
    63: "మోస్తరు వర్షం",
    65: "భారీ వర్షం",
    71: "తేలికపాటి మంచు వర్షం",
    73: "మోస్తరు మంచు వర్షం",
    75: "భారీ మంచు వర్షం",
    80: "తేలికపాటి జల్లులు",
    81: "మోస్తరు జల్లులు",
    82: "భారీ జల్లులు",
    95: "ఉరుములతో కూడిన వర్షం",
    96: "వడగళ్లతో ఉరుములు",
    99: "భారీ వడగళ్లతో ఉరుములు"
};

const makeSearchText = (...values) =>
    values
        .filter(value => value !== null && value !== undefined)
        .join(" ")
        .toLowerCase();

function GlobalSearch() {
    const [query, setQuery] = useState("");
    const [villageData, setVillageData] = useState([]);
    const [farmerData, setFarmerData] = useState([]);
    const [farmerLoading, setFarmerLoading] = useState(true);

    const navigate = useNavigate();
    const location = useLocation();

    // Load published village information from MongoDB
    useEffect(() => {
        let active = true;

        const loadVillageData = async () => {
            const endpoints = [
                `${API_URL}/api/village-news`,
                `${API_URL}/api/events`,
                `${API_URL}/api/students`,
                `${API_URL}/api/gallery/events`,
                `${API_URL}/api/contacts`
            ];

            try {
                const responses = await Promise.all(
                    endpoints.map(async url => {
                        const response = await fetch(url);

                        if (!response.ok) {
                            throw new Error(`Failed to fetch ${url}`);
                        }

                        return response.json();
                    })
                );

                if (!active) return;

                const news = responses[0].news || [];
                const events = responses[1].events || [];
                const students = responses[2].students || [];
                const gallery = responses[3].events || [];
                const contacts = responses[4].contacts || [];

                const searchItems = [
                    // Village News
                    ...news.map(item => ({
                        id: `news-${item._id}`,
                        title: item.title || "Village News",
                        subtitle: `Village News • ${item.category || "General"}`,
                        route: "/news",
                        searchText: makeSearchText(
                            item.title,
                            item.description,
                            item.category,
                            item.date,
                            "village news వార్తలు"
                        )
                    })),

                    // Village Events
                    ...events.map(item => ({
                        id: `event-${item._id}`,
                        title: item.title || "Village Event",
                        subtitle: `Village Event • ${item.date || ""}`,
                        route: "/events",
                        searchText: makeSearchText(
                            item.title,
                            item.date,
                            item.time,
                            item.location,
                            item.description,
                            "village event events కార్యక్రమం పండుగ"
                        )
                    })),

                    // Student Achievements
                    ...students.map(item => ({
                        id: `student-${item._id}`,
                        title: item.name || "Village Achievement",
                        subtitle: `Village Achievement • ${item.achievement || ""}`,
                        route: "/students",
                        searchText: makeSearchText(
                            item.name,
                            item.achievement,
                            item.description,
                            item.category,
                            "student achievement education విజయం విద్య"
                        )
                    })),

                    // Village Gallery Albums
                    ...gallery.map(item => ({
                        id: `gallery-${item._id || item.slug}`,
                        title: item.title || "Village Gallery",
                        subtitle: `Gallery Album • ${item.photoCount || 0} photos`,
                        route: item.slug ? `/gallery/${item.slug}` : "/gallery",
                        searchText: makeSearchText(
                            item.title,
                            item.description,
                            "gallery photos pictures images album ఫోటోలు చిత్రాలు"
                        )
                    })),

                    // Emergency Contacts
                    ...contacts.map(item => ({
                        id: `contact-${item._id}`,
                        title: item.name || "Emergency Contact",
                        subtitle: `${item.service || "Emergency Help"} • ${item.phone || ""}`,
                        route: "/contacts",
                        searchText: makeSearchText(
                            item.name,
                            item.service,
                            item.phone,
                            item.address,
                            "emergency help contact phone ambulance police hospital అత్యవసర సహాయం"
                        )
                    }))
                ];

                setVillageData(searchItems);

            } catch (error) {
                console.error("Village search loading error:", error);

                if (active) {
                    setVillageData([]);
                }
            }
        };

        loadVillageData();

        return () => {
            active = false;
        };
    }, []);

    // Load Farmer Corner API information
    useEffect(() => {
        let active = true;

        const loadFarmerData = async () => {
            const endpoints = [
                `${API_URL}/api/farmers/news`,
                `${API_URL}/api/farmers/market-prices`,
                `${API_URL}/api/farmers/weather`
            ];

            try {
                const responses = await Promise.allSettled(
                    endpoints.map(async url => {
                        const response = await fetch(url);

                        if (!response.ok) {
                            throw new Error(`Request failed: ${url}`);
                        }

                        return response.json();
                    })
                );

                if (!active) return;

                const getData = index =>
                    responses[index].status === "fulfilled"
                        ? responses[index].value
                        : null;

                const newsData = getData(0);
                const marketData = getData(1);
                const weatherData = getData(2);

                const items = [];

                // Agriculture news
                (newsData?.news || []).forEach((item, index) => {
                    items.push({
                        id: `farmer-news-${index}`,
                        title: item.title || "వ్యవసాయ వార్త",
                        subtitle: `పంట కబుర్లు • ${item.publisher || "వ్యవసాయ వార్తలు"}`,
                        route: "/farmers",
                        searchText: makeSearchText(
                            item.title,
                            item.publisher,
                            "farmer agriculture farming crops రైతు వ్యవసాయం పంట కబుర్లు"
                        )
                    });
                });

                // Market prices
                const prices = [
                    ...(marketData?.nearbyPrices || []),
                    ...(marketData?.otherPrices || [])
                ];

                prices.forEach((item, index) => {
                    const crop =
                        cropNames[item.commodity] || item.commodity || "";

                    const district =
                        districtNames[item.district] || item.district || "";

                    items.push({
                        id: `market-${index}`,
                        title: crop,
                        subtitle: `మార్కెట్ ధరలు • ${item.market || ""} • ${district} • ₹${item.modal_price ?? ""}`,
                        route: "/farmers",
                        searchText: makeSearchText(
                            item.commodity,
                            crop,
                            item.market,
                            item.district,
                            district,
                            item.min_price,
                            item.max_price,
                            item.modal_price,
                            item.date,
                            "market price mandi crop ధరలు మార్కెట్"
                        )
                    });
                });

                // Current weather
                if (weatherData?.success && weatherData?.current) {
                    const current = weatherData.current;

                    const description =
                        weatherDescriptions[current.weather_code] ||
                        "వాతావరణ సమాచారం";

                    items.push({
                        id: "farmer-weather-current",
                        title: "ప్రస్తుత వాతావరణం",
                        subtitle: `${current.temperature_2m}°C • ${description}`,
                        route: "/farmers",
                        searchText: makeSearchText(
                            "weather current weather temperature వాతావరణం ఉష్ణోగ్రత",
                            "rain rainfall వర్షం వర్షపాతం",
                            "humidity తేమ",
                            "wind గాలి",
                            current.temperature_2m,
                            current.apparent_temperature,
                            current.relative_humidity_2m,
                            current.wind_speed_10m,
                            current.precipitation,
                            description,
                            "Datti Venkayyapeta దత్తి వెంకయ్యపేట"
                        )
                    });

                    items.push({
                        id: "farmer-weather-rain",
                        title: "వర్షపాతం మరియు వర్ష సూచన",
                        subtitle: `${current.precipitation} mm`,
                        route: "/farmers",
                        searchText: makeSearchText(
                            "rain rainfall precipitation వర్షం వర్షపాతం జల్లులు",
                            current.precipitation,
                            description
                        )
                    });

                    // Seven-day forecast
                    if (weatherData.daily?.time) {
                        weatherData.daily.time.forEach((date, index) => {
                            const code =
                                weatherData.daily.weather_code?.[index];

                            const forecastDescription =
                                weatherDescriptions[code] || "";

                            items.push({
                                id: `weather-forecast-${date}`,
                                title: `వాతావరణ సూచన ${date}`,
                                subtitle: forecastDescription,
                                route: "/farmers",
                                searchText: makeSearchText(
                                    date,
                                    forecastDescription,
                                    weatherData.daily.temperature_2m_max?.[index],
                                    weatherData.daily.temperature_2m_min?.[index],
                                    weatherData.daily.precipitation_probability_max?.[index],
                                    "weather forecast వాతావరణ సూచన వర్షం temperature ఉష్ణోగ్రత"
                                )
                            });
                        });
                    }
                }

                setFarmerData(items);

            } catch (error) {
                console.error("Farmer search loading error:", error);
            } finally {
                if (active) {
                    setFarmerLoading(false);
                }
            }
        };

        loadFarmerData();

        return () => {
            active = false;
        };
    }, []);

    // Search all loaded information
    const results = useMemo(() => {
        const searchText = query.trim().toLowerCase();

        if (!searchText) return [];

        const words = searchText.split(/\s+/);

        return [...villageData, ...farmerData]
            .filter(item =>
                words.every(word => item.searchText.includes(word))
            )
            .slice(0, 15);
    }, [query, villageData, farmerData]);

    const handleResultClick = (item) => {
        setQuery("");

        if (item.route) {
            navigate(item.route);
            return;
        }

        const scrollToSection = () => {
            document.getElementById(item.target)?.scrollIntoView({
                behavior: "smooth",
                block: "start"
            });
        };

        if (location.pathname !== "/") {
            navigate("/");
            window.setTimeout(scrollToSection, 250);
        } else {
            scrollToSection();
        }
    };

    return (
        <div className="global-search">
            <input
                type="search"
                placeholder="Search village information..."
                value={query}
                onChange={event => setQuery(event.target.value)}
                onKeyDown={event => {
                    if (event.key === "Escape") {
                        setQuery("");
                    }
                }}
                aria-label="Search village information"
                autoComplete="off"
            />

            {query.trim() && (
                <div className="search-results">
                    {results.length > 0 ? (
                        results.map(item => (
                            <button
                                type="button"
                                className="search-result"
                                key={item.id}
                                onClick={() => handleResultClick(item)}
                            >
                                <strong>{item.title}</strong>
                                <span>{item.subtitle}</span>
                            </button>
                        ))
                    ) : farmerLoading ? (
                        <p className="no-results">
                            Searching village information...
                        </p>
                    ) : (
                        <p className="no-results">
                            No published information found.
                        </p>
                    )}
                </div>
            )}
        </div>
    );
}

export default GlobalSearch;
