import { createContext, useCallback, useContext, useEffect, useState } from "react";

const APK_URL = "/downloads/mana-ooru-mana-balam.apk";

const InstallContext = createContext({
    canInstall: false,
    isInstalled: false,
    isAndroid: false,
    apkAvailable: false,
    promptInstall: async () => ({ outcome: "unavailable" }),
    statusMessage: "",
    clearStatus: () => {}
});

function checkIsStandalone() {
    if (typeof window === "undefined") return false;
    return (
        window.matchMedia?.("(display-mode: standalone)").matches ||
        window.navigator.standalone === true
    );
}

function detectAndroid() {
    if (typeof window === "undefined") return false;
    return /Android/i.test(window.navigator.userAgent || "");
}

export function InstallProvider({ children }) {
    const [deferredPrompt, setDeferredPrompt] = useState(null);
    const [isInstalled, setIsInstalled] = useState(checkIsStandalone);
    const [apkAvailable, setApkAvailable] = useState(false);
    const [statusMessage, setStatusMessage] = useState("");
    const isAndroid = detectAndroid();

    useEffect(() => {
        const handleBeforeInstallPrompt = (e) => {
            e.preventDefault();
            setDeferredPrompt(e);
            setStatusMessage("");
        };

        const handleAppInstalled = () => {
            setDeferredPrompt(null);
            setIsInstalled(true);
            setStatusMessage("Mana Ooru Mana Balam has been installed!");
        };

        const mq = window.matchMedia?.("(display-mode: standalone)");
        const handleModeChange = (e) => {
            if (e.matches) {
                setIsInstalled(true);
                setDeferredPrompt(null);
            }
        };

        window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
        window.addEventListener("appinstalled", handleAppInstalled);
        mq?.addEventListener?.("change", handleModeChange);

        return () => {
            window.removeEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
            window.removeEventListener("appinstalled", handleAppInstalled);
            mq?.removeEventListener?.("change", handleModeChange);
        };
    }, []);

    // On Android, quietly detect whether a real signed release APK is published.
    useEffect(() => {
        if (!isAndroid) return;
        let cancelled = false;

        fetch(APK_URL, { method: "HEAD", cache: "no-store" })
            .then((res) => {
                const ct = (res.headers.get("content-type") || "").toLowerCase();
                const isReal =
                    res.ok &&
                    !ct.includes("text/html") &&
                    (ct.includes("android.package-archive") ||
                        ct.includes("octet-stream") ||
                        Number(res.headers.get("content-length") || 0) > 100000);
                if (!cancelled) setApkAvailable(isReal);
            })
            .catch(() => {
                if (!cancelled) setApkAvailable(false);
            });

        return () => {
            cancelled = true;
        };
    }, [isAndroid]);

    // Triggers the browser's real native PWA install prompt directly.
    // Never fakes installation and never opens an instruction wall.
    const promptInstall = useCallback(async () => {
        if (isInstalled) {
            setStatusMessage("App is already installed on this device.");
            return { outcome: "installed" };
        }

        if (!deferredPrompt) {
            setStatusMessage(
                "Native install prompt is not available in this browser right now."
            );
            return { outcome: "unavailable" };
        }

        try {
            deferredPrompt.prompt();
            const choice = await deferredPrompt.userChoice;
            setDeferredPrompt(null);

            if (choice?.outcome === "accepted") {
                setStatusMessage("Installing Mana Ooru Mana Balam...");
                return { outcome: "accepted" };
            }

            return { outcome: "dismissed" };
        } catch {
            setStatusMessage("Unable to open the browser install prompt.");
            return { outcome: "error" };
        }
    }, [deferredPrompt, isInstalled]);

    const clearStatus = useCallback(() => setStatusMessage(""), []);

    return (
        <InstallContext.Provider
            value={{
                canInstall: Boolean(deferredPrompt) && !isInstalled,
                isInstalled,
                isAndroid,
                apkAvailable,
                apkUrl: APK_URL,
                promptInstall,
                statusMessage,
                clearStatus
            }}
        >
            {children}
        </InstallContext.Provider>
    );
}

export function usePWAInstall() {
    return useContext(InstallContext);
}
