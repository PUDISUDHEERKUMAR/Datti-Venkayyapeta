const STORAGE_KEY = "villageActivities";
const MAX_AGE_DAYS = 3;
const MAX_ACTIVITIES = 20;

const getValidActivities = () => {
    try {
        const activities = JSON.parse(
            localStorage.getItem(STORAGE_KEY) || "[]"
        );

        const cutoffTime =
            Date.now() - MAX_AGE_DAYS * 24 * 60 * 60 * 1000;

        return activities.filter((activity) => {
            const activityTime = new Date(activity.timestamp).getTime();

            return (
                !Number.isNaN(activityTime) &&
                activityTime >= cutoffTime
            );
        });
    } catch (error) {
        console.error("Unable to load activities:", error);
        return [];
    }
};

export const logActivity = (action, details) => {
    const activities = getValidActivities();

    const newActivity = {
        id: Date.now(),
        action,
        details,
        timestamp: new Date().toISOString()
    };

    const updatedActivities = [
        newActivity,
        ...activities
    ].slice(0, MAX_ACTIVITIES);

    localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(updatedActivities)
    );

    window.dispatchEvent(
        new Event("villageActivitiesUpdated")
    );
};

export const cleanOldActivities = () => {
    const activities = getValidActivities();

    localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(activities)
    );

    window.dispatchEvent(
        new Event("villageActivitiesUpdated")
    );
};