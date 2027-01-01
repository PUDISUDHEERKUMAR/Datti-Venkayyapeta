import { useNavigate } from "react-router-dom";
import "./BackButton.css";

function BackButton({ fallback = "/" }) {
    const navigate = useNavigate();

    const handleBack = () => {
        // React Router tracks internal navigation depth on window.history.state.idx.
        // If visitor navigated here from inside the app, return to the previous page;
        // otherwise (direct URL / refresh / external link), go to the parent fallback.
        const historyIdx = window.history?.state?.idx;
        if (typeof historyIdx === "number" && historyIdx > 0) {
            navigate(-1);
        } else {
            navigate(fallback);
        }
    };

    return (
        <div className="page-back-row">
            <button
                type="button"
                className="page-back-btn"
                onClick={handleBack}
                aria-label="Go back"
            >
                <i className="fa-solid fa-arrow-left" aria-hidden="true"></i>
                <span>Back</span>
            </button>
        </div>
    );
}

export default BackButton;
