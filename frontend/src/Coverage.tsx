import { useState } from "react";
import { Link } from "react-router-dom";
import { MapPin, CheckCircle2, LoaderCircle, Search } from "lucide-react";
import {
  Field,
  Feedback,
  Loading,
  api,
  useLoad,
  useOffice,
  useAction,
  Row,
} from "./shared";
import { countries } from "./countries";
const outcomes: Record<string, string> = {
  AVAILABLE: "Delivery available",
  UNAVAILABLE: "Service unavailable",
  ENQUIRY_REQUIRED: "Office confirmation needed",
};
export function Coverage({ manage = false }: { manage?: boolean }) {
  const { catalog, notify } = useOffice(),
    [form, set] = useState({
      country: "",
      serviceId: "",
      postal: "",
      available: "yes",
    }),
    [result, show] = useState(""),
    [version, refresh] = useState(0),
    action = useAction();
  function change(name: string, value: string) {
    set({ ...form, [name]: value });
    show("");
  }
  const editor = (
    <form
      className="panel zip-form"
      onSubmit={(e) => {
        e.preventDefault();
        action.run(async () => {
          const values = { ...form, available: form.available === "yes" };
          if (manage) {
            await api("admin/coverage", "PUT", values);
            refresh((v) => v + 1);
            notify("Coverage saved");
          } else {
            show("");
            show((await api("serviceability", "POST", values)).status);
          }
        });
      }}
    >
      <h2>
        {manage ? "Set destination coverage" : "Check delivery availability"}
      </h2>
      <fieldset disabled={action.busy}>
        <Field
          name="country"
          label="Destination country"
          value={form.country}
          change={change}
          options={countries}
        />
        <Field
          name="serviceId"
          label="Courier service"
          value={form.serviceId}
          change={change}
          options={catalog.services.map((s: Row) => [s.id, s.name])}
        />
        <Field
          name="postal"
          label="ZIP or postal code"
          placeholder="Enter ZIP or PIN code"
          value={form.postal}
          change={change}
        />
        {manage && (
          <Field
            name="available"
            label="Availability"
            value={form.available}
            change={change}
            options={[
              ["yes", "Available"],
              ["no", "Unavailable"],
            ]}
          />
        )}
      </fieldset>
      <Feedback error={action.error} />
      <button disabled={action.busy}>
        {action.busy && !manage ? (
          <LoaderCircle size={18} className="zip-spinner" aria-hidden="true" />
        ) : (
          <Search size={18} aria-hidden="true" />
        )}
        {manage
          ? "Save coverage"
          : action.busy
            ? "Checking…"
            : "Check availability"}
      </button>
    </form>
  );
  if (manage)
    return (
      <>
        {editor}
        <Rules version={version} changed={() => refresh((v) => v + 1)} />
      </>
    );
  return (
    <>
      <div className="zip-banner">
        <h1>Serviceable ZIP codes</h1>
      </div>
      <section className="zip-grid">
        {editor}
        <div
          className="panel zip-result"
          role="status"
          aria-atomic="true"
          data-complete={Boolean(result)}
        >
          {result === "AVAILABLE" ? <CheckCircle2 /> : <MapPin />}
          <h2>
            {action.busy
              ? "Checking delivery coverage…"
              : outcomes[result] || "Delivery coverage"}
          </h2>
          <p>
            {result
              ? form.postal.toUpperCase() +
                " · " +
                catalog.services.find((s: Row) => s.id === form.serviceId)?.name
              : "Select your destination country and service, then enter the delivery postal code."}
          </p>
          {result === "ENQUIRY_REQUIRED" && (
            <p>The office has not verified coverage for this destination.</p>
          )}
          {result && (
            <Link
              className="button"
              to={result === "AVAILABLE" ? "/book" : "/contact"}
            >
              {result === "AVAILABLE"
                ? "Book a shipment"
                : "Contact the office"}
            </Link>
          )}
        </div>
      </section>
    </>
  );
}
function Rules({ version, changed }: { version: number; changed: () => void }) {
  const { data, error } = useLoad("admin/coverage", version),
    a = useAction();
  if (!data) return <Loading error={error} />;
  return (
    <section className="panel">
      <h2>Configured destinations</h2>
      <Feedback error={a.error} />
      {data.length ? (
        <div className="tablewrap coverage-table">
          <table>
            <thead>
              <tr>
                {["Country", "Postal code", "Service", "Availability", ""].map(
                  (h) => (
                    <th key={h}>{h}</th>
                  ),
                )}
              </tr>
            </thead>
            <tbody>
              {data.map((r: Row) => (
                <tr key={[r.country, r.postal, r.serviceId].join("-")}>
                  <td>{r.country}</td>
                  <td>{r.postal}</td>
                  <td>{r.service.name}</td>
                  <td>{r.available ? "Available" : "Unavailable"}</td>
                  <td>
                    <button
                      disabled={a.busy}
                      onClick={() =>
                        window.confirm("Remove this coverage rule?") &&
                        a.run(async () => {
                          await api("admin/coverage", "DELETE", r);
                          changed();
                        })
                      }
                    >
                      Remove
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p>
          No coverage rules yet. Unlisted destinations require office
          confirmation.
        </p>
      )}
    </section>
  );
}
