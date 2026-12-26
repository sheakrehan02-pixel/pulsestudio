// Things only the installed app can do: vibration and a daily reminder.
// In a browser every function here quietly does nothing.
import { Capacitor } from "@capacitor/core";
import { Haptics, ImpactStyle, NotificationType } from "@capacitor/haptics";
import { LocalNotifications } from "@capacitor/local-notifications";
import { SplashScreen } from "@capacitor/splash-screen";
import { APP_NAME } from "./brand";

export const isNative = () => Capacitor.isNativePlatform();

const FEEL_KEY = "pulsestudio-feel-beat";
const REMIND_KEY = "pulsestudio-reminder";
const REMINDER_ID = 1;

function read(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function write(key: string, value: string | null) {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
  } catch {
    // Storage can be full or blocked. The setting then lasts until the app closes.
  }
}

let feel: boolean | null = null;

export function feelBeat(): boolean {
  if (feel === null) feel = read(FEEL_KEY) !== "off";
  return feel;
}

export function setFeelBeat(on: boolean) {
  feel = on;
  write(FEEL_KEY, on ? null : "off");
  if (on) buzz("tap");
}

export function buzz(kind: "tap" | "beat" | "right" | "wrong") {
  if (typeof window === "undefined" || !isNative() || !feelBeat()) return;
  const job =
    kind === "right"
      ? Haptics.notification({ type: NotificationType.Success })
      : kind === "wrong"
        ? Haptics.notification({ type: NotificationType.Warning })
        : Haptics.impact({ style: kind === "beat" ? ImpactStyle.Medium : ImpactStyle.Light });
  job.catch(() => {});
}

/** The saved reminder time as "HH:MM", or null when it is off. */
export function reminderTime(): string | null {
  const saved = read(REMIND_KEY);
  return saved && parseTime(saved) ? saved : null;
}

export function parseTime(text: string): { hour: number; minute: number } | null {
  const m = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(text);
  return m ? { hour: Number(m[1]), minute: Number(m[2]) } : null;
}

/** Ask for permission only when someone turns the reminder on. Returns false if it was refused. */
export async function setReminder(time: string | null): Promise<boolean> {
  if (!isNative()) return false;
  if (time === null) {
    write(REMIND_KEY, null);
    await LocalNotifications.cancel({ notifications: [{ id: REMINDER_ID }] });
    return true;
  }
  const on = parseTime(time);
  if (!on) return false;
  const { display } = await LocalNotifications.requestPermissions();
  if (display !== "granted") return false;
  await LocalNotifications.cancel({ notifications: [{ id: REMINDER_ID }] });
  await LocalNotifications.schedule({
    notifications: [
      { id: REMINDER_ID, title: APP_NAME, body: "Ten minutes at the practice book?", schedule: { on, repeats: true } },
    ],
  });
  write(REMIND_KEY, time);
  return true;
}

/** Let sound play when the ring switch is on silent, and take down the launch picture. */
export function startNative() {
  const session = (navigator as Navigator & { audioSession?: { type: string } }).audioSession;
  if (session && isNative()) session.type = "playback";
  if (isNative()) void SplashScreen.hide().catch(() => {});
}
