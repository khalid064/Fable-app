"use client";

import { useEffect } from "react";
import { Capacitor } from "@capacitor/core";
import { PushNotifications, type Token, type ActionPerformed } from "@capacitor/push-notifications";
import { LocalNotifications } from "@capacitor/local-notifications";
import { getSupabase } from "@/lib/supabase";

/** Registers Android devices for remote push notifications. No-op on the website. */
export default function PushNotificationManager() {
  useEffect(() => {
    if (!Capacitor.isNativePlatform() || Capacitor.getPlatform() !== "android") return;
    let active = true;
    let registered = false;
    let latestToken: Token | null = null;

    const saveToken = async (token: Token) => {
      if (!active) return;
      latestToken = token;
      const supabase = getSupabase();
      const { data: { user }, error } = await supabase.auth.getUser();
      if (error || !user || !active) return;
      const { error: saveError } = await supabase.from("push_devices").upsert({
        user_id: user.id, token: token.value, platform: "android",
        updated_at: new Date().toISOString(),
      }, { onConflict: "user_id,token" });
      if (saveError) console.error("FABLE push token save failed:", saveError.message);
    };

    const supabase = getSupabase();
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event) => {
      // Keep the FCM token if registration happens before sign-in, then save it
      // as soon as the user session becomes available.
      if ((event === "SIGNED_IN" || event === "INITIAL_SESSION") && latestToken) {
        const token = latestToken;
        queueMicrotask(() => { void saveToken(token); });
      }
    });

    const register = async () => {
      if (registered) return;
      registered = true;
      const current = await PushNotifications.checkPermissions();
      const permission = current.receive === "granted" ? current : await PushNotifications.requestPermissions();
      if (active && permission.receive === "granted") await PushNotifications.register();
    };

    const listeners = [
      PushNotifications.addListener("registration", saveToken),
      PushNotifications.addListener("registrationError", (error) => console.error("FABLE push registration failed:", error)),
      PushNotifications.addListener("pushNotificationReceived", async (notification) => {
        window.dispatchEvent(new CustomEvent("fable-push-received", { detail: notification }));
        try {
          const permission = await LocalNotifications.checkPermissions();
          const granted = permission.display === "granted" ||
            (await LocalNotifications.requestPermissions()).display === "granted";
          if (!active || !granted) return;
          await LocalNotifications.createChannel({
            id: "fable_push",
            name: "FABLE Notifications",
            description: "FABLE account alerts and reminders",
            importance: 5,
            visibility: 1,
            vibration: true,
          });
          await LocalNotifications.schedule({
            notifications: [{
              id: Math.floor(Date.now() % 2147483647),
              title: notification.title || "FABLE",
              body: notification.body || "You have a new notification.",
              channelId: "fable_push",
              schedule: { at: new Date(Date.now() + 500) },
              extra: notification.data || {},
            }],
          });
        } catch (error) {
          console.error("FABLE foreground notification display failed:", error);
        }
      }),
      PushNotifications.addListener("pushNotificationActionPerformed", (action: ActionPerformed) => {
        const target = action.notification.data?.url;
        if (typeof target === "string" && target.startsWith("/")) window.location.assign(target);
      }),
    ];

    void register().catch((error) => console.error("FABLE push setup failed:", error));
    return () => {
      active = false;
      subscription.unsubscribe();
      void Promise.all(listeners.map((listener) => listener.then((handle) => handle.remove())));
    };
  }, []);
  return null;
}
