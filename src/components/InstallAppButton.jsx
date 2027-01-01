import { useEffect, useState } from "react";
import "./InstallAppButton.css";

const APK_URL = "/downloads/mana-ooru-mana-balam.apk";

function detectPlatform() {
    const ua = window.navigator.userAgent || "";
    const isIOS =
        /iPhone|iPad|iPod/i.test(ua) ||
        (window.navigator.platform === "MacIntel" && window.navigator.maxTouchPoints > 1);
    const isAndroid = /Android/i.test(ua);
    return { isIOS, isAndroid, isDesktop: !isIOS && !isAndroid };
}

function checkIsStandalone() {
    if (typeof window === "undefined") return false;
    return (
        window.matchMedia?.("(display-mode: standalone)").matches ||
        window.navigator.standalone === true
    );
}

function InstallAppButton() {
    const [deferredPrompt, setDeferredPrompt] = useState(null);
    const [isInstalled, setIsInstalled] = useState(checkIsStandalone);
    const [showModal, setShowModal] = useState(false);
    const [apkAvailable, setApkAvailable] = useState(false);
    const [checkingApk, setCheckingApk] = useState(false);
    const [installNotice, setInstallNotice] = useState("");

    const platform = detectPlatform();

    useEffect(() => {
        const handleBeforeInstallPrompt = (e) => {
            e.preventDefault();
            setDeferredPrompt(e);
        };

        const handleAppInstalled = () => {
            setDeferredPrompt(null);
            setIsInstalled(true);
            setInstallNotice("Mana Ooru Mana Balam has been installed on your device.");
        };

        const displayModeQuery = window.matchMedia?.("(display-mode: standalone)");
        const handleDisplayModeChange = (e) => {
            if (e.matches) setIsInstalled(true);
        };

        window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
        window.addEventListener("appinstalled", handleAppInstalled);
        displayModeQuery?.addEventListener?.("change", handleDisplayModeChange);

        return () => {
            window.removeEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
            window.removeEventListener("appinstalled", handleAppInstalled);
            displayModeQuery?.removeEventListener?.("change", handleDisplayModeChange);
        };
    }, []);

    // Close modal on Escape
    useEffect(() => {
        if (!showModal) return;
        const onKeyDown = (e) => {
            if (e.key === "Escape") setShowModal(false);
        };
        window.addEventListener("keydown", onKeyDown);
        return () => window.removeEventListener("keydown", onKeyDown);
    }, [showModal]);

    // Check whether the real release APK exists (ignore SPA HTML fallback).
    useEffect(() => {
        if (!showModal || !platform.isAndroid) return;

        let cancelled = false;
        const checkApk = async () => {
            try {
                setCheckingApk(true);
                const res = await fetch(APK_URL, { method: "HEAD", cache: "no-store" });
                const contentType = (res.headers.get("content-type") || "").toLowerCase();
                const isRealApk =
                    res.ok &&
                    !contentType.includes("text/html") &&
                    (contentType.includes("android.package-archive") ||
                        contentType.includes("octet-stream") ||
                        Number(res.headers.get("content-length") || 0) > 100000);

                if (!cancelled) setApkAvailable(isRealApk);
            } catch {
                if (!cancelled) setApkAvailable(false);
            } finally {
                if (!cancelled) setCheckingApk(false);
            }
        };

        checkApk();
        return () => {
            cancelled = true;
        };
    }, [showModal, platform.isAndroid]);

    const handleTriggerNativeInstall = async () => {
        if (!deferredPrompt) return;
        setInstallNotice("");

        try {
            deferredPrompt.prompt();
            const choiceResult = await deferredPrompt.userChoice;
            if (choiceResult?.outcome === "accepted") {
                setDeferredPrompt(null);
                setInstallNotice("Installation started! Check your home screen or app drawer.");
            } else {
                setInstallNotice("You can install anytime using this button or your browser menu.");
            }
        } catch {
            setInstallNotice("Unable to open the install prompt. Use your browser menu to install.");
        }
    };

    // Hide the Install button completely once already running as an installed app.
    if (isInstalled) {
        return null;
    }

    return (
        <>
            <button
                type="button"
                className="install-app-btn"
                onClick={() => {
                    setInstallNotice("");
                    setShowModal(true);
                }}
                aria-label="Install Mana Ooru Mana Balam App"
            >
                <i className="fa-solid fa-mobile-screen-button" aria-hidden="true"></i>
                <span>Install App</span>
            </button>

            {showModal && (
                <div
                    className="install-modal-overlay"
                    onClick={() => setShowModal(false)}
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="install-modal-title"
                >
                    <div
                        className="install-modal"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="install-modal-header">
                            <div className="install-modal-brand">
                                <img
                                    src="/icons/pwa-192x192.png"
                                    alt="Mana Ooru Mana Balam icon"
                                />
                                <div>
                                    <h2 id="install-modal-title">Install App</h2>
                                    <p>Mana Ooru Mana Balam · Datti Venkayyapeta</p>
                                </div>
                            </div>

                            <button
                                type="button"
                                className="install-modal-close"
                                onClick={() => setShowModal(false)}
                                aria-label="Close install dialog"
                            >
                                <i className="fa-solid fa-xmark" aria-hidden="true"></i>
                            </button>
                        </div>

                        <div className="install-modal-body">
                            {installNotice && (
                                <div className="install-notice" role="status">
                                    <i className="fa-solid fa-circle-info" aria-hidden="true"></i>
                                    <span>{installNotice}</span>
                                </div>
                            )}

                            {/* Native PWA Install Option (Android Chrome/Edge & Desktop Chrome/Edge) */}
                            {deferredPrompt && (
                                <div className="install-option-card primary">
                                    <div className="install-option-icon">
                                        <i className="fa-solid fa-download" aria-hidden="true"></i>
                                    </div>
                                    <div className="install-option-text">
                                        <h3>Install Web App (Recommended)</h3>
                                        <p>
                                            Fast, lightweight, full-screen access directly from your{" "}
                                            {platform.isAndroid ? "home screen" : "desktop or taskbar"}.
                                        </p>
                                    </div>
                                    <button
                                        type="button"
                                        className="install-action-primary"
                                        onClick={handleTriggerNativeInstall}
                                    >
                                        <i className="fa-solid fa-download" aria-hidden="true"></i>
                                        <span>Install Now</span>
                                    </button>
                                </div>
                            )}

                            {/* Android APK Option (strictly on Android, never claimed installable on Windows) */}
                            {platform.isAndroid && (
                                <div className="install-option-card">
                                    <div className="install-option-icon gold">
                                        <i className="fa-brands fa-android" aria-hidden="true"></i>
                                    </div>
                                    <div className="install-option-text">
                                        <h3>Android APK Download</h3>
                                        {checkingApk ? (
                                            <p>Checking APK availability...</p>
                                        ) : apkAvailable ? (
                                            <p>
                                                Download the signed release APK for direct installation on Android devices.
                                            </p>
                                        ) : (
                                            <p>
                                                The standalone Android APK package is being prepared. You can install the app immediately using the web app option above or your browser menu.
                                            </p>
                                        )}
                                    </div>
                                    {apkAvailable && (
                                        <a
                                            href={APK_URL}
                                            download="mana-ooru-mana-balam.apk"
                                            className="install-action-secondary"
                                        >
                                            <i className="fa-solid fa-file-arrow-down" aria-hidden="true"></i>
                                            <span>Download APK</span>
                                        </a>
                                    )}
                                </div>
                            )}

                            {/* iPhone / iPad Instructions */}
                            {platform.isIOS && (
                                <div className="install-instructions-box">
                                    <h3>
                                        <i className="fa-brands fa-apple" aria-hidden="true"></i>
                                        Install on iPhone / iPad
                                    </h3>
                                    <ol>
                                        <li>
                                            Open this website in <strong>Safari</strong>.
                                        </li>
                                        <li>
                                            Tap the <strong>Share</strong> button{" "}
                                            <i className="fa-solid fa-arrow-up-from-bracket" aria-hidden="true"></i>{" "}
                                            at the bottom of the screen.
                                        </li>
                                        <li>
                                            Scroll down and tap <strong>Add to Home Screen</strong>.
                                        </li>
                                        <li>
                                            Tap <strong>Add</strong> in the top-right corner to finish.
                                        </li>
                                    </ol>
                                </div>
                            )}

                            {/* Fallback instructions when native prompt isn't available */}
                            {!deferredPrompt && !platform.isIOS && (
                                <div className="install-instructions-box">
                                    <h3>
                                        <i
                                            className={`fa-solid ${platform.isAndroid ? "fa-mobile-screen" : "fa-desktop"}`}
                                            aria-hidden="true"
                                        ></i>
                                        Install via Browser Menu
                                    </h3>
                                    {platform.isAndroid ? (
                                        <ol>
                                            <li>Tap the <strong>three-dot menu (⋮)</strong> in Chrome or Edge.</li>
                                            <li>Select <strong>Install app</strong> or <strong>Add to Home screen</strong>.</li>
                                            <li>Confirm by tapping <strong>Install</strong>.</li>
                                        </ol>
                                    ) : (
                                        <ol>
                                            <li>
                                                Look for the <strong>Install</strong> icon inside your browser&apos;s address bar (Chrome or Edge).
                                            </li>
                                            <li>
                                                Or open the browser menu (<strong>⋮</strong>) and choose <strong>Install Mana Ooru Mana Balam</strong> / <strong>Save and share → Install</strong>.
                                            </li>
                                        </ol>
                                    )}
                                </div>
                            )}

                            {platform.isDesktop && (
                                <p className="install-desktop-note">
                                    <i className="fa-solid fa-circle-info" aria-hidden="true"></i>
                                    Android APK files are only for Android phones and tablets. On Windows, Mac, or Linux, use the browser install option above.
                                </p>
                            )}
                        </div>
                    </div>
                </div>
            )}
        </>
    );
}

export default InstallAppButton;
