
import { useEffect, useState } from "react";

const API_URL = import.meta.env.VITE_API_URL || "https://datti-venkayyapeta.onrender.com";

function Gallery() {
    const [photos, setPhotos] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const loadPhotos = async () => {
            try {
                const response = await fetch(`${API_URL}/api/gallery`);
                const data = await response.json();

                if (!response.ok || !data.success) {
                    throw new Error(data.message || "Unable to load gallery");
                }

                setPhotos(data.photos || []);
            } catch (error) {
                console.error("Unable to load gallery:", error);
                setPhotos([]);
            } finally {
                setLoading(false);
            }
        };

        loadPhotos();
    }, []);

    return (
        <section className="village-gallery" id="village-gallery">
            <h2>Village Gallery</h2>

            <p>Beautiful moments and memories of our village</p>

            {loading ? (
                <p>Loading photos...</p>
            ) : photos.length === 0 ? (
                <p>No photos available yet.</p>
            ) : (
                <div className="village-gallery-grid">
                    {photos.map((photo) => (
                        <div className="village-gallery-card" key={photo._id}>
                            <img
                                src={photo.imageUrl}
                                alt={photo.title}
                            />

                            <div className="village-gallery-info">
                                <h3>{photo.title}</h3>
                                <p>{photo.description}</p>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </section>
    );
}

export default Gallery;
