
const express = require("express");
const cors = require("cors");
const axios = require("axios");
const mongoose = require("mongoose");
require("dotenv").config();

const getAgricultureNews = require("./news");
const getMarketPrices = require("./market");

// Import routers
const authRouter = require("./routes/auth");
const adminManagementRouter = require("./routes/admins");
const jobsRouter = require("./routes/jobs");
const villageNewsRouter = require("./routes/villageNews");
const eventsRouter = require("./routes/events");
const galleryRouter = require("./routes/gallery");
const studentRoutes = require("./routes/students");
const contactRoutes = require("./routes/contacts");
const issueRoutes = require("./routes/issues");

console.log("Jobs router imported successfully");

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());

// Register routes
app.use("/api/auth", authRouter);
app.use("/api/admins", adminManagementRouter);
app.use("/api/jobs", jobsRouter);
app.use("/api/village-news", villageNewsRouter);
app.use("/api/events", eventsRouter);
app.use("/api/gallery", galleryRouter);
app.use("/api/students", studentRoutes);
app.use("/api/contacts", contactRoutes);
app.use("/api/issues", issueRoutes);

console.log("Jobs API registered at /api/jobs");

// Village location: Datti Venkayyapeta, Badangi
const VILLAGE_LOCATION = {
    latitude: 18.4648,
    longitude: 83.4577
};

// Weather cache
let weatherCache = null;
let weatherCacheTime = 0;
let weatherRequestInProgress = null;

const WEATHER_CACHE_DURATION = 15 * 60 * 1000;

// Home route
app.get("/", (req, res) => {
    res.send("Mana Ooru Mana Balam Backend is running!");
});

// Database status
app.get("/api/db-status", (req, res) => {
    res.json({
        success: mongoose.connection.readyState === 1,
        database: mongoose.connection.name || null,
        status: mongoose.connection.readyState === 1
            ? "MongoDB connected"
            : "MongoDB disconnected"
    });
});

// Farmer Corner API
app.get("/api/farmers", (req, res) => {
    res.json({
        success: true,
        message: "Farmer Corner API is working!"
    });
});

// Agriculture news API
app.get("/api/farmers/news", async (req, res) => {
    console.log("Agriculture news route reached!");

    try {
        const news = await getAgricultureNews();

        res.status(200).json({
            success: true,
            count: news.length,
            news
        });

    } catch (error) {
        console.error("News API Error:", error.message);

        res.status(500).json({
            success: false,
            message: "Unable to fetch agriculture news",
            error: error.message
        });
    }
});

// Market prices API
app.get("/api/farmers/market-prices", async (req, res) => {
    console.log("Market prices route reached!");

    try {
        const result = await getMarketPrices();

        res.status(200).json({
            success: true,
            count: result.total,
            nearbyPrices: result.nearbyPrices,
            otherPrices: result.otherPrices
        });

    } catch (error) {
        console.error("Market Prices API Error:", error.message);

        res.status(500).json({
            success: false,
            message: "Unable to fetch market prices",
            error: error.message
        });
    }
});

// Weather API
app.get("/api/farmers/weather", async (req, res) => {
    console.log("Weather route reached!");

    const now = Date.now();

    // Return cached weather when available
    if (
        weatherCache &&
        now - weatherCacheTime < WEATHER_CACHE_DURATION
    ) {
        console.log("Weather served from cache");

        return res.status(200).json(weatherCache);
    }

    // Prevent simultaneous requests to the weather provider
    if (weatherRequestInProgress) {
        try {
            const data = await weatherRequestInProgress;
            return res.status(200).json(data);
        } catch (error) {
            if (weatherCache) {
                return res.status(200).json(weatherCache);
            }

            return res.status(503).json({
                success: false,
                message: "Weather service temporarily unavailable"
            });
        }
    }

    weatherRequestInProgress = (async () => {
        const response = await axios.get(
            "https://api.open-meteo.com/v1/forecast",
            {
                params: {
                    latitude: VILLAGE_LOCATION.latitude,
                    longitude: VILLAGE_LOCATION.longitude,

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
                    forecast_days: 7
                },
                timeout: 20000
            }
        );

        const weatherData = {
            success: true,

            location: {
                name: "Datti Venkayyapeta",
                mandal: "Badangi",
                district: "Vizianagaram",
                ...VILLAGE_LOCATION
            },

            current: response.data.current,
            daily: response.data.daily
        };

        weatherCache = weatherData;
        weatherCacheTime = Date.now();

        console.log("Weather data updated successfully!");

        return weatherData;
    })();

    try {
        const weatherData = await weatherRequestInProgress;

        return res.status(200).json(weatherData);

    } catch (error) {
        const status = error.response?.status;

        console.error(
            "Weather API Error:",
            status || error.message
        );

        if (weatherCache) {
            console.log("Serving previously cached weather data");

            return res.status(200).json(weatherCache);
        }

        return res.status(status === 429 ? 503 : 500).json({
            success: false,
            message: status === 429
                ? "Weather service is temporarily rate limited. Please try again later."
                : "Unable to fetch weather information"
        });

    } finally {
        weatherRequestInProgress = null;
    }
});

// Census population API
app.get("/api/village/census", (req, res) => {
    console.log("Census API route reached!");

    res.status(200).json({
        success: true,

        village: {
            name: "Datti Venkayyapeta",
            mandal: "Badangi",
            district: "Vizianagaram",
            state: "Andhra Pradesh",
            villageCode: "582554"
        },

        censusYear: 2011,

        statistics: {
            households: 98,
            totalPopulation: 384,
            malePopulation: 190,
            femalePopulation: 194
        },

        source: {
            name: "Census of India",
            year: 2011,
            description: "Primary Census Abstract"
        }
    });
});

// 404 handler
app.use((req, res) => {
    console.log("404 ROUTE:", req.method, req.originalUrl);

    res.status(404).json({
        success: false,
        message: "API route not found",
        requestedURL: req.originalUrl
    });
});

// Start server
const startServer = async () => {
    try {
        if (!process.env.MONGODB_URI) {
            throw new Error("MONGODB_URI is missing from .env");
        }

        await mongoose.connect(process.env.MONGODB_URI);

        console.log("MongoDB connected successfully!");
        console.log("Database:", mongoose.connection.name);

        app.listen(PORT, () => {
            console.log("--------------------------------");
            console.log("Mana Ooru Mana Balam Backend");
            console.log(`Server running on port ${PORT}`);
            console.log("Jobs API: /api/jobs");
            console.log("Weather API: /api/farmers/weather");
            console.log("--------------------------------");
        });

    } catch (error) {
        console.error("Database connection failed:", error.message);
        process.exit(1);
    }
};

startServer();
