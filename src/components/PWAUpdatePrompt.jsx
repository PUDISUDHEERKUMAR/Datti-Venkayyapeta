import { useRegisterSW } from "virtual:pwa-register/react";
import "./PWAUpdatePrompt.css";

function PWAUpdatePrompt() {
    const {
        needRefresh: [needRefresh, setNeedRefresh],
        updateServiceWorker
    } = useRegisterSW({
        onRegisterError(error) {
            console.error("Service worker registration error:", error);
        }
    });

    if (!needRefresh) {
        return null;
    }

    return (
        <div className="pwa-update-toast" role="status" aria-live="polite">
            <div className="pwa-update-text">
                <i className="fa-solid fa-rotate" aria-hidden="true"></i>
                <span>A new version of Mana Ooru Mana Balam is available.</span>
            </div>
            <div className="pwa-update-actions">
                <button
                    type="button"
                    className="pwa-update-btn-primary"
                    onClick={() => updateServiceWorker(true)}
                >
                    Update Now
                </button>
                <button
                    type="button"
                    className="pwa-update-btn-later"
                    onClick={() => setNeedRefresh(false)}
                >
                    Later
                </button>
            </div>
        </div>
    );
}

export default PWAUpdatePrompt;
