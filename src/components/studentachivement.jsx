
import { useEffect, useState } from "react";

const API_URL =
    import.meta.env.VITE_API_URL ||
    "https://datti-venkayyapeta.onrender.com";

function StudentAchievements() {
    const [students, setStudents] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const loadStudents = async () => {
            try {
                const response = await fetch(`${API_URL}/api/students`);
                const data = await response.json();

                if (!response.ok || !data.success) {
                    throw new Error(
                        data.message || "Unable to load achievements"
                    );
                }

                setStudents(data.students || []);
            } catch (error) {
                console.error("Unable to load achievements:", error);
                setStudents([]);
            } finally {
                setLoading(false);
            }
        };

        loadStudents();
    }, []);

    // Separate government jobs from all other achievements
    const governmentAchievers = students.filter((student) =>
        student.category?.toLowerCase().includes("government job")
    );

    const otherAchievers = students.filter(
        (student) =>
            !student.category?.toLowerCase().includes("government job")
    );

    // Reusable achievement card
    const renderAchievementCards = (achievers) => (
        <div className="achievement-grid">
            {achievers.map((student) => (
                <div className="achievement-card" key={student._id}>
                    {student.photoUrl && (
                        <div className="achievement-image">
                            <img
                                src={student.photoUrl}
                                alt={student.name}
                            />
                        </div>
                    )}

                    <div className="achievement-info">
                        <h3>{student.name}</h3>

                        <h4>{student.achievement}</h4>

                        <div className="achievement-description">
                            <p>{student.description}</p>
                        </div>

                        <span>{student.category}</span>
                    </div>
                </div>
            ))}
        </div>
    );

    return (
        <section
            className="student-achievements"
            id="village-achievements"
        >
            <h2>Village Achievements</h2>

            <p>
                Celebrating the success and achievements of our village people
            </p>

            {loading ? (
                <p>Loading achievements...</p>
            ) : students.length === 0 ? (
                <p>No village achievements available yet.</p>
            ) : (
                <>
                    {/* Government Achievers */}
                    {governmentAchievers.length > 0 && (
                        <div className="achievement-section">
                            <h3 className="achievement-section-title">
                                Government Achievers
                            </h3>

                            <p className="achievement-section-description">
                                Celebrating our villagers serving in government
                                departments and public sector organisations.
                            </p>

                            {renderAchievementCards(governmentAchievers)}
                        </div>
                    )}

                    {/* Other Achievers */}
                    {otherAchievers.length > 0 && (
                        <div className="achievement-section">
                            <h3 className="achievement-section-title">
                                Other Achievers
                            </h3>

                            <p className="achievement-section-description">
                                Recognising excellence in education, sports,
                                business and other fields.
                            </p>

                            {renderAchievementCards(otherAchievers)}
                        </div>
                    )}
                </>
            )}
        </section>
    );
}

export default StudentAchievements;
