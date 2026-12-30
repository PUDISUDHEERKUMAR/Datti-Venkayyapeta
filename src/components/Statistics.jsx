
import { useEffect, useState } from "react";

function Statistics() {
    const [statistics, setStatistics] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        const fetchStatistics = async () => {
            try {
                const response = await fetch(
                    "https://datti-venkayyapeta.onrender.com/api/village/census"
                );

                if (!response.ok) {
                    throw new Error("Failed to fetch Census data");
                }

                const data = await response.json();

                if (!data.success) {
                    throw new Error("Census data unavailable");
                }

                setStatistics(data);
            } catch (err) {
                console.error("Census API Error:", err);
                setError("Unable to load population statistics");
            } finally {
                setLoading(false);
            }
        };

        fetchStatistics();
    }, []);

    if (loading) {
        return <section className="statistics">Loading statistics...</section>;
    }

    if (error || !statistics) {
        return <section className="statistics">{error}</section>;
    }

    const { households, totalPopulation, malePopulation, femalePopulation } =
        statistics.statistics;

    return (
        <section className="statistics">
            <div className="stat-card">
                <i className="fa-solid fa-house"></i>
                <h3>{households}</h3>
                <p>Total Households</p>
            </div>

            <div className="stat-card">
                <i className="fa-solid fa-users"></i>
                <h3>{totalPopulation}</h3>
                <p>Total Population</p>
            </div>

            <div className="stat-card">
                <i className="fa-solid fa-person"></i>
                <h3>{malePopulation}</h3>
                <p>Male Population</p>
            </div>

            <div className="stat-card">
                <i className="fa-solid fa-person-dress"></i>
                <h3>{femalePopulation}</h3>
                <p>Female Population</p>
            </div>

            <p className="statistics-source">
                Source: {statistics.source.name} {statistics.censusYear} |
                Village Code: {statistics.village.villageCode}
            </p>
        </section>
    );
}

export default Statistics;
