"use client";

import { useEffect } from "react";
import { Capacitor } from "@capacitor/core";
import { PushNotifications, type Token, type ActionPerformed } from "@capacitor/push-notifications";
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
      PushNotifications.addListener("pushNotificationReceived", (notification) => {
        window.dispatchEvent(new CustomEvent("fable-push-received", { detail: notification }));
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
