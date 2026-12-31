import { lazy, Suspense, useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  BrowserRouter,
  Link,
  Route,
  Routes,
  useLocation,
} from "react-router-dom";
import {
  api,
  Ctx,
  Loading,
  loadSavedSession,
  Row,
  isAdminHost,
  isProductionPublicHost,
  saveSession,
} from "./shared";
import {
  Contact,
  Faq,
  FormPage,
  Home,
  Info,
  Layout,
  Services,
  Track,
} from "./Public";
const Admin = lazy(() => import("./Admin").then((m) => ({ default: m.Admin })));
import { Coverage } from "./Coverage";
import { Seo } from "./Seo";
import "./style.css";
function AdminRedirect() {
  useEffect(() => {
    window.location.replace(
      "https://admin.flyglobalexpress.com" +
        window.location.pathname.replace(/^\/admin/, "") +
        window.location.search,
    );
  }, []);
  return (
    <main className="wrap section">
      <Loading error="Redirecting to office portal…" />
    </main>
  );
}
function App() {
  const [catalogData, setCatalogData] = useState<Row | null>(null),
    [catalogError, setCatalogError] = useState(""),
    [session, sessionSet] = useState<Row | null>(() => loadSavedSession()),
    [message, notify] = useState(""),
    loc = useLocation();
  const loadCatalog = (silent = false) => {
    if (!silent) setCatalogError("");
    api("catalog")
      .then((d) => {
        setCatalogData(d);
        setCatalogError("");
      })
      .catch((e) => {
        if (!silent) setCatalogError((e as Error).message);
      });
  };
  function login(s: Row | null) {
    saveSession(s);
    sessionSet(s);
  }
  useEffect(() => {
    loadCatalog(false);
    const saved = loadSavedSession();
    if (saved?.token) {
      api("staff/me")
        .then((me) => {
          const refreshed = { ...saved, ...me };
          saveSession(refreshed);
          sessionSet(refreshed);
        })
        .catch(() => {
          // 401 is handled by the global `expired` listener; ignore transient network errors.
        });
    }
  }, []);
  useEffect(() => {
    if (loc.hash) {
      const target = document.getElementById(loc.hash.slice(1));
      if (target) {
        target.scrollIntoView({ behavior: "smooth", block: "center" });
      } else {
        setTimeout(() => {
          document
            .getElementById(loc.hash.slice(1))
            ?.scrollIntoView({ behavior: "smooth", block: "center" });
        }, 120);
      }
    } else {
      window.scrollTo(0, 0);
    }
    loadCatalog(true);
  }, [loc.pathname, loc.hash]);
  useEffect(() => {
    const expire = () => {
      login(null);
      notify("Session expired. Sign in again.");
    };
    window.addEventListener("expired", expire);
    return () => window.removeEventListener("expired", expire);
  }, []);
  useEffect(() => {
    const onFocus = () => loadCatalog(true);
    window.addEventListener("focus", onFocus);
    return () => window.removeEventListener("focus", onFocus);
  }, []);
  useEffect(() => {
    if (message) {
      const t = setTimeout(() => notify(""), 4500);
      return () => clearTimeout(t);
    }
  }, [message]);
  if (!catalogData)
    return (
      <>
        <Seo catalog={null} session={session} />
        <main className="wrap section">
          <Loading error={catalogError} />
          {catalogError && (
            <button onClick={() => loadCatalog(false)}>Retry connection</button>
          )}
        </main>
      </>
    );
  return (
    <Ctx.Provider
      value={{
        catalog: catalogData,
        session,
        login,
        notify,
        reload: () => loadCatalog(true),
      }}
    >
      <Seo catalog={catalogData} session={session} />
      <Routes>
        {isAdminHost ? (
          <>
            <Route
              path="/admin/:tab?"
              element={
                <Suspense fallback={<Loading />}>
                  <Admin />
                </Suspense>
              }
            />
            <Route
              path="/:tab?"
              element={
                <Suspense fallback={<Loading />}>
                  <Admin />
                </Suspense>
              }
            />
            <Route
              path="*"
              element={
                <Suspense fallback={<Loading />}>
                  <Admin />
                </Suspense>
              }
            />
          </>
        ) : (
          <>
            <Route element={<Layout />}>
              <Route index element={<Home />} />
              <Route path="zipcode" element={<Coverage />} />
              <Route path="services" element={<Services />} />
              <Route
                path="quote"
                element={<FormPage key="quote" mode="quote" />}
              />
              <Route
                path="book"
                element={<FormPage key="book" mode="book" />}
              />
              <Route path="track" element={<Track />} />
              <Route path="faq" element={<Faq />} />
              <Route path="contact" element={<Contact />} />
              {["about", "privacy", "terms", "shipping"].map((p) => (
                <Route key={p} path={p} element={<Info page={p} />} />
              ))}
              <Route
                path="*"
                element={
                  <section className="wrap section">
                    <h2>Page unavailable</h2>
                    <Link to="/">Go home</Link>
                  </section>
                }
              />
            </Route>
            <Route
              path="/admin/:tab?"
              element={
                isProductionPublicHost ? (
                  <AdminRedirect />
                ) : (
                  <Suspense fallback={<Loading />}>
                    <Admin />
                  </Suspense>
                )
              }
            />
          </>
        )}
      </Routes>
      {message && (
        <div className="toast" role="status">
          {message}
        </div>
      )}
    </Ctx.Provider>
  );
}
createRoot(document.getElementById("root")!).render(
  <BrowserRouter>
    <App />
  </BrowserRouter>,
);
