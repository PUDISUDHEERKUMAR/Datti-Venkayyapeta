
import { useEffect, useState } from "react";

const API_URL = import.meta.env.VITE_API_URL || "https://datti-venkayyapeta.onrender.com";

function StudentAchievements() {
    const [students, setStudents] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const loadStudents = async () => {
            try {
                const response = await fetch(`${API_URL}/api/students`);
                const data = await response.json();

                if (!response.ok || !data.success) {
                    throw new Error(data.message || "Unable to load achievements");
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

    return (
        <section className="student-achievements" id="village-achievements">
            <h2>Village Achievements</h2>
            <p>
                Celebrating the success and achievements of our village students
            </p>

            {loading ? (
                <p>Loading achievements...</p>
            ) : students.length === 0 ? (
                <p>No village achievements available yet.</p>
            ) : (
                <div className="achievement-grid">
                    {students.map((student) => (
                        <div className="achievement-card" key={student._id}>
                            {student.photoUrl && (
                                <img src={student.photoUrl} alt={student.name} />
                            )}
                            <div className="achievement-info">
                                <h3>{student.name}</h3>
                                <h4>{student.achievement}</h4>
                                <p>{student.description}</p>
                                <span>{student.category}</span>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </section>
    );
}

export default StudentAchievements;
