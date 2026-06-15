// src/app/App.jsx
import { RouterProvider } from "react-router";
import { router } from "./routes";
import { useEffect, useState } from "react";
import { useSiteSettingsStore } from "./store/siteSettingsStore";
import { useAuthStore } from "./store/authStore";

export default function App() {
  const fetchSettings = useSiteSettingsStore((state) => state.fetchSettings);
  const storeName = useSiteSettingsStore((state) => state.storeName);
  const onesignalAppId = useSiteSettingsStore((state) => state.onesignalAppId);
  const user = useAuthStore((state) => state.user);
  const [oneSignalReady, setOneSignalReady] = useState(false);

  // Jab app start ho (mount ho) toh backend se database wali settings mangwa lein
  useEffect(() => {
    fetchSettings();
  }, [fetchSettings]);

  // Update tab title dynamically
  useEffect(() => {
    if (storeName) {
      document.title = storeName;
    }
  }, [storeName]);

  // Initialize OneSignal Push Notifications
  useEffect(() => {
    if (!onesignalAppId) return;

    // Only initialize OneSignal on the production domain to prevent localhost/development errors
    const isProdDomain = window.location.hostname.includes("underpure.com");
    if (!isProdDomain) {
      console.warn("OneSignal Web Push disabled on non-production domain:", window.location.hostname);
      return;
    }

    // Wait for the OneSignal SDK script to load before initializing
    const initOneSignal = async () => {
      try {
        // Ensure the global SDK object exists (loaded via <script> in index.html)
        if (!window.OneSignalDeferred) {
          window.OneSignalDeferred = window.OneSignalDeferred || [];
        }

        window.OneSignalDeferred.push(async function(OneSignal) {
          try {
            await OneSignal.init({
              appId: onesignalAppId,
              safari_web_id: "web.onesignal.auto.0c90051e-4735-447d-b203-75e3767d91b9",
              allowLocalhostAsSecureOrigin: true,
              notifyButton: {
                enable: false,
              },
              promptOptions: {
                slidedown: {
                  prompts: [
                    {
                      type: "push",
                      autoPrompt: true,
                      text: {
                        actionMessage: "We'd like to send you notifications for the latest updates and offers.",
                        acceptButton: "Allow",
                        cancelButton: "No thanks"
                      },
                      delay: {
                        pageViews: 1,
                        timeDelay: 3
                      }
                    }
                  ]
                }
              }
            });

            // Mark OneSignal as successfully initialized
            setOneSignalReady(true);

            // Programmatically trigger slidedown prompt if user hasn't opted in yet
            try {
              const isOptedIn = OneSignal.User?.PushSubscription?.optedIn;
              if (isOptedIn === false) {
                await OneSignal.Slidedown.promptPush();
              }
            } catch (promptErr) {
              console.warn("OneSignal prompt error:", promptErr);
            }
          } catch (initErr) {
            console.warn("OneSignal init error:", initErr);
          }
        });
      } catch (err) {
        console.warn("OneSignal setup error:", err);
      }
    };

    initOneSignal();
  }, [onesignalAppId]);

  // Link authenticated user to OneSignal external id
  useEffect(() => {
    if (!onesignalAppId || !oneSignalReady) return;

    // Only run OneSignal calls on the production domain
    const isProdDomain = window.location.hostname.includes("underpure.com");
    if (!isProdDomain) return;

    try {
      const OS = window.OneSignal;
      if (!OS || typeof OS.login !== "function") return;

      if (user && user.id) {
        OS.login(String(user.id)).catch((e) =>
          console.warn("OneSignal login error:", e)
        );
      } else {
        OS.logout().catch((e) =>
          console.warn("OneSignal logout error:", e)
        );
      }
    } catch (err) {
      console.warn("OneSignal user sync error:", err);
    }
  }, [user, onesignalAppId, oneSignalReady]);

  return <RouterProvider router={router} />;
}