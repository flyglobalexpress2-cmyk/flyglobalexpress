import React, { createContext, useContext, useEffect, useState } from "react";
import { Eye, EyeOff } from "lucide-react";
export type Row = Record<string, any>;
export const isAdminHost =
  typeof window !== "undefined" &&
  window.location.hostname.startsWith("admin.");
export const isProductionPublicHost =
  typeof window !== "undefined" &&
  (window.location.hostname === "flyglobalexpress.com" ||
    window.location.hostname === "www.flyglobalexpress.com");
export const adminPath = (tab?: string) =>
  isAdminHost ? (tab ? "/" + tab : "/") : tab ? "/admin/" + tab : "/admin";
export const publicSiteUrl = isAdminHost
  ? `${window.location.protocol}//${window.location.hostname.replace(/^admin\./, "")}${window.location.port ? ":" + window.location.port : ""}/`
  : "/";
export const Ctx = createContext<{
  catalog: Row;
  session: Row | null;
  login: (s: Row | null) => void;
  notify: (s: string) => void;
  reload: () => void;
}>({} as any);
export const useOffice = () => useContext(Ctx);
const SESSION_KEY = "fge_office_session";
export function loadSavedSession(): Row | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed.token === "string" && parsed.token) {
      return parsed;
    }
  } catch {
    // Ignore storage errors (private browsing / blocked storage).
  }
  return null;
}
let token = loadSavedSession()?.token || "";
export function setToken(value: string) {
  token = value;
}
export function saveSession(s: Row | null) {
  token = s?.token || "";
  try {
    if (s?.token) {
      localStorage.setItem(SESSION_KEY, JSON.stringify(s));
    } else {
      localStorage.removeItem(SESSION_KEY);
    }
  } catch {
    // Ignore storage errors.
  }
}
const rawApiUrl = (import.meta.env.VITE_API_URL || "")
  .trim()
  .replace(/\/+$/, "");
export const API_URL = rawApiUrl
  ? rawApiUrl.endsWith("/api")
    ? rawApiUrl
    : rawApiUrl + "/api"
  : "/api";
export async function api(url: string, method = "GET", body?: unknown) {
  const r = await fetch(API_URL + "/" + url.replace(/^\/+/, ""), {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: "Bearer " + token } : {}),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (!r.ok) {
    if (r.status === 401 && token) window.dispatchEvent(new Event("expired"));
    throw Error(
      (await r.json().catch(() => ({}))).error || "The server is unavailable.",
    );
  }
  return r.headers.get("Content-Type")?.includes("pdf") ? r.blob() : r.json();
}
export function useLoad(url: string, version = 0) {
  const [data, set] = useState<any>(null),
    [error, fail] = useState("");
  useEffect(() => {
    let mounted = true;
    set(null);
    fail("");
    api(url)
      .then((x) => mounted && set(x))
      .catch((e) => mounted && fail(e.message));
    return () => {
      mounted = false;
    };
  }, [url, version]);
  return { data, error };
}
export const title = (s: string) =>
  s
    ?.replaceAll("_", " ")
    .toLowerCase()
    .replace(/\b\w/g, (c) => c.toUpperCase());
export const money = (s: unknown) =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" }).format(
    Number(s || 0),
  );
export const date = (s: string) =>
  new Date(s).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" });
export function Field({
  label,
  name,
  type = "text",
  value,
  change,
  required = true,
  options,
  placeholder,
}: {
  label: string;
  name: string;
  type?: string;
  value: any;
  change: (n: string, v: string) => void;
  required?: boolean;
  options?: [string, string][];
  placeholder?: string;
}) {
  const [showPassword, setShowPassword] = useState(false);
  const isPassword = type === "password";
  const props = {
    name,
    value: value ?? "",
    required,
    onChange: (
      e: React.ChangeEvent<
        HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement
      >,
    ) => change(name, e.target.value),
  };
  return (
    <label>
      {label}
      {options ? (
        <select {...props}>
          <option value="">Select…</option>
          {options.map(([v, t]) => (
            <option key={v} value={v}>
              {t}
            </option>
          ))}
        </select>
      ) : type === "textarea" ? (
        <textarea {...props} />
      ) : isPassword ? (
        <span className="password-field">
          <input
            {...props}
            type={showPassword ? "text" : "password"}
            placeholder={placeholder}
          />
          <button
            type="button"
            className="password-toggle"
            aria-label={showPassword ? "Hide password" : "Show password"}
            aria-pressed={showPassword}
            onClick={() => setShowPassword((v) => !v)}
          >
            {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
          </button>
        </span>
      ) : (
        <input
          {...props}
          type={type}
          step={type === "number" ? "any" : undefined}
          min={type === "number" ? 0 : undefined}
          placeholder={placeholder}
        />
      )}
    </label>
  );
}
export function Feedback({ error }: { error: string }) {
  return error ? (
    <p role="alert" className="error">
      {error}
    </p>
  ) : null;
}
export function Loading({ error = "" }: { error?: string }) {
  return (
    <p role="status" className="status">
      {error || "Loading…"}
    </p>
  );
}
export function useAction() {
  const [error, fail] = useState(""),
    [busy, set] = useState(false);
  const lock = React.useRef(false);
  return {
    error,
    busy,
    run: async (fn: () => Promise<void>) => {
      if (lock.current) return;
      lock.current = true;
      set(true);
      fail("");
      try {
        await fn();
      } catch (e) {
        fail((e as Error).message);
      } finally {
        lock.current = false;
        set(false);
      }
    },
  };
}
