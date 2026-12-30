
const axios = require("axios");

const API_URL = "https://api.dharun.dev/v1/mandi";
const COMMODITIES_URL = "https://api.dharun.dev/v1/mandi/commodities";

const nearbyDistricts = [
    "Visakhapatnam",
    "Anakapalli",
    "Vijayanagaram"
];

function normalizeCommodity(value = "") {
    return value.trim().toLowerCase();
}

function getLatestPrices(prices) {
    const commodityMap = new Map();

    for (const item of prices) {
        const commodity = normalizeCommodity(item.commodity);

        if (!commodity) continue;

        const existing = commodityMap.get(commodity);

        const currentDate = new Date(item.date);
        const existingDate = existing
            ? new Date(existing.date)
            : null;

        if (
            !existing ||
            (
                !Number.isNaN(currentDate.getTime()) &&
                (
                    Number.isNaN(existingDate.getTime()) ||
                    currentDate > existingDate
                )
            )
        ) {
            commodityMap.set(commodity, item);
        }
    }

    return Array.from(commodityMap.values());
}

async function getMarketPrices() {
    try {
        // Get available commodities in Andhra Pradesh
        const commodityResponse = await axios.get(
            COMMODITIES_URL,
            {
                params: {
                    state: "Andhra Pradesh"
                },
                timeout: 20000
            }
        );

        const commodities = commodityResponse.data?.data || [];

        const allPrices = [];

        // Fetch prices in small batches
        for (let i = 0; i < commodities.length; i += 5) {
            const batch = commodities.slice(i, i + 5);

            const results = await Promise.all(
                batch.map(async (item) => {
                    try {
                        const response = await axios.get(
                            API_URL,
                            {
                                params: {
                                    state: "Andhra Pradesh",
                                    commodity: item.commodity,
                                    limit: 100
                                },
                                timeout: 20000
                            }
                        );

                        return response.data?.data || [];

                    } catch (error) {
                        console.error(
                            `Failed to fetch ${item.commodity}:`,
                            error.message
                        );

                        return [];
                    }
                })
            );

            allPrices.push(...results.flat());
        }

        // Remove exact duplicate market records
        const uniqueRecords = Array.from(
            new Map(
                allPrices.map((item) => [
                    `${item.date}-${item.district}-${item.market}-${normalizeCommodity(item.commodity)}`,
                    item
                ])
            ).values()
        );

        // Separate nearby and other district records
        const nearbyRecords = uniqueRecords.filter((item) =>
            nearbyDistricts.includes(item.district?.trim())
        );

        const otherRecords = uniqueRecords.filter((item) =>
            !nearbyDistricts.includes(item.district?.trim())
        );

        // Select one latest price for each nearby crop
        const nearbyPrices = getLatestPrices(nearbyRecords);

        // Do not repeat crops already displayed in nearby prices
        const nearbyCrops = new Set(
            nearbyPrices.map((item) =>
                normalizeCommodity(item.commodity)
            )
        );

        const remainingOtherRecords = otherRecords.filter((item) =>
            !nearbyCrops.has(normalizeCommodity(item.commodity))
        );

        // Select one latest price for each remaining crop
        const otherPrices = getLatestPrices(remainingOtherRecords);

        // Sort both sections by latest date
        const sortByDate = (a, b) =>
            new Date(b.date) - new Date(a.date);

        nearbyPrices.sort(sortByDate);
        otherPrices.sort(sortByDate);

        const total = nearbyPrices.length + otherPrices.length;

        console.log("Market Prices Updated");
        console.log("Nearby Unique Crops:", nearbyPrices.length);
        console.log("Other Unique Crops:", otherPrices.length);
        console.log("Total Unique Crops:", total);

        return {
            nearbyPrices,
            otherPrices,
            total
        };

    } catch (error) {
        console.error(
            "Market Prices Error:",
            error.message
        );

        throw error;
    }
}

module.exports = getMarketPrices;
