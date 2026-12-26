import { getSupabase } from "@/lib/supabase";

/** Sends a push alert to the signed-in user's registered devices. */
export async function sendFableNotification(title: string, body: string, path: string) {
  try {
    const { error } = await getSupabase().functions.invoke("send-push-notification", {
      body: { title, body, path },
    });
    if (error) console.error("FABLE notification could not be sent:", error.message);
  } catch (error) {
    console.error("FABLE notification could not be sent:", error);
  }
}
