import { Fragment, useState } from "react";
import { ArrowRight, CheckCircle2 } from "lucide-react";
import {
  api,
  Field,
  Feedback,
  Row,
  useAction,
  useOffice,
} from "./shared";
export const fields: Record<string, string> = {
  name: "Your name",
  contact: "Phone number or email",
  origin: "Origin city",
  originPostal: "Origin PIN code",
  destination: "Destination city",
  country: "Destination country code",
  postal: "Destination postal code",
  serviceId: "Courier service",
  sender: "Sender name",
  senderPhone: "Sender phone",
  senderAddress: "Pickup address",
  receiver: "Receiver name",
  receiverPhone: "Receiver phone",
  receiverAddress: "Delivery address",
  contents: "Package contents",
  weight: "Actual weight (kg)",
  length: "Length (cm)",
  width: "Width (cm)",
  height: "Height (cm)",
  instructions: "Special instructions",
};
export const VOLUMETRIC_DIVISOR = 5000;
export function calcVolumetric(
  length: unknown,
  width: unknown,
  height: unknown,
): number | null {
  const l = Number(length),
    w = Number(width),
    h = Number(height);
  if (!(l > 0 && w > 0 && h > 0) || !Number.isFinite(l * w * h)) return null;
  return (l * w * h) / VOLUMETRIC_DIVISOR;
}
export const formatKg = (n: number) => Number(n.toFixed(2)).toString();
const groups = [
  ["origin", "originPostal", "country", "destination", "postal"],
  [
    "sender",
    "senderPhone",
    "senderAddress",
    "receiver",
    "receiverPhone",
    "receiverAddress",
  ],
  [
    "contents",
    "weight",
    "length",
    "width",
    "height",
    "serviceId",
    "instructions",
  ],
];
export function Booking({
  mode = "book",
  initial = {},
  onSave,
}: {
  mode?: string;
  initial?: Row;
  onSave?: () => void;
}) {
  const { catalog, notify } = useOffice(),
    [v, set] = useState<Row>({ country: "IN", instructions: "", ...initial }),
    [step, go] = useState(0),
    [result, done] = useState<Row | null>(null),
    [key, rekey] = useState(() => crypto.randomUUID()),
    a = useAction();
  const isQuote = mode === "quote",
    edit = mode === "edit",
    staff = mode === "walk" || edit;
  const volumetric = calcVolumetric(v.length, v.width, v.height);
  const actual = Number(v.weight);
  const chargeable =
    volumetric !== null && actual > 0
      ? Math.max(actual, volumetric)
      : volumetric !== null
        ? volumetric
        : actual > 0
          ? actual
          : null;
  const names = isQuote
    ? [
        "name",
        "contact",
        "serviceId",
        "origin",
        "originPostal",
        "country",
        "destination",
        "postal",
        "weight",
        "length",
        "width",
        "height",
        "instructions",
      ]
    : groups[step] || [];
  const change = (n: string, s: string) => {
    set({ ...v, [n]: s });
    done(null);
  };
  if (result)
    return (
      <section className="panel">
        <CheckCircle2 />
        <h2>
          {isQuote
            ? "Quote request received"
            : edit
              ? "Changes saved"
              : "Request received"}
        </h2>
        <p>
          {isQuote
            ? `Reference ${result.id}. Our office will review your route and parcel details and get back to you with a shipping quote.`
            : `Reference ${result.id}. Staff will verify the parcel and confirm the shipping charge before issuing a tracking number.`}
        </p>
        {isQuote && (
          <button
            type="button"
            className="secondary"
            onClick={() => {
              set({ country: "IN", instructions: "", serviceId: v.serviceId });
              done(null);
            }}
          >
            Request another quote
          </button>
        )}
      </section>
    );
  return (
    <section className="panel">
      <div className="eyebrow">
        {isQuote
          ? "QUOTE REQUEST"
          : staff
            ? "COUNTER BOOKING"
            : "ONLINE BOOKING"}
      </div>
      <h2>
        {isQuote
          ? "Request a shipping quote"
          : edit
            ? "Edit pending request"
            : staff
              ? "Walk-in booking"
              : "Book a shipment"}
      </h2>
      {!isQuote && (
        <div className="steps">
          {["Route", "Contacts", "Package", "Review"].map((s, i) => (
            <span className={i === step ? "selected" : ""} key={s}>
              {i + 1}. {s}
            </span>
          ))}
        </div>
      )}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          a.run(async () => {
            if (isQuote) {
              const serviceName =
                catalog.services.find((s: Row) => s.id === v.serviceId)?.name ||
                "Not specified";
              const dims =
                v.length || v.width || v.height
                  ? `${v.length || "—"} × ${v.width || "—"} × ${v.height || "—"} cm`
                  : "Not provided";
              const message = [
                "QUOTE REQUEST",
                `Service: ${serviceName}`,
                `Route: ${v.origin} (${v.originPostal}) → ${v.destination} (${v.postal}, ${String(v.country || "").toUpperCase()})`,
                `Actual weight: ${v.weight} kg`,
                `Dimensions: ${dims}`,
                volumetric !== null
                  ? `Volumetric weight: ${formatKg(volumetric)} kg (L × W × H ÷ ${VOLUMETRIC_DIVISOR})`
                  : "",
                chargeable !== null
                  ? `Chargeable weight: ${formatKg(chargeable)} kg`
                  : "",
                v.instructions?.trim() ? `Notes: ${v.instructions.trim()}` : "",
              ]
                .filter(Boolean)
                .join("\n")
                .slice(0, 2000);
              const r = await api("enquiries", "POST", {
                name: String(v.name || "").trim(),
                contact: String(v.contact || "").trim(),
                message,
              });
              done(r);
              notify("Quote request sent");
              return;
            }
            if (step < 3) {
              go(step + 1);
              return;
            }
            const r = edit
              ? await api("staff/bookings/" + initial.id, "PUT", v)
              : await api(staff ? "staff/bookings" : "bookings", "POST", {
                  ...v,
                  key,
                });
            done(r);
            notify(edit ? "Booking updated" : "Request submitted");
            onSave?.();
            rekey(crypto.randomUUID());
          });
        }}
      >
        <div className="formgrid">
          {names.map((n) => (
            <Fragment key={n}>
              <Field
                name={n}
                label={
                  isQuote && n === "instructions"
                    ? "Contents / notes (optional)"
                    : isQuote && ["length", "width", "height"].includes(n)
                      ? `${fields[n]} (optional)`
                      : fields[n]
                }
                value={v[n]}
                change={change}
                required={
                  n !== "instructions" &&
                  !(isQuote && ["length", "width", "height"].includes(n))
                }
                type={
                  ["length", "width", "height", "weight"].includes(n)
                    ? "number"
                    : n.includes("Address") || n === "instructions"
                      ? "textarea"
                      : n.endsWith("Phone")
                        ? "tel"
                        : "text"
                }
                options={
                  n === "serviceId"
                    ? catalog.services.map((s: Row) => [s.id, s.name])
                    : undefined
                }
                placeholder={n === "country" ? "IN, US, GB…" : undefined}
              />
              {n === "height" && (
                <label>
                  Volumetric weight (kg) — L × W × H ÷ {VOLUMETRIC_DIVISOR}
                  <input
                    type="text"
                    readOnly
                    tabIndex={-1}
                    className="readonly-field"
                    value={
                      volumetric !== null ? `${formatKg(volumetric)} kg` : ""
                    }
                    placeholder="Auto-calculated from L × W × H"
                  />
                </label>
              )}
            </Fragment>
          ))}
        </div>
        {(isQuote || step === 2) && volumetric !== null && (
          <div className="estimate volumetric-note">
            <span>
              <strong>Volumetric:</strong> {formatKg(volumetric)} kg ({v.length}{" "}
              × {v.width} × {v.height} ÷ {VOLUMETRIC_DIVISOR})
            </span>
            {chargeable !== null && (
              <span>
                <strong>Chargeable weight:</strong> {formatKg(chargeable)} kg
              </span>
            )}
          </div>
        )}
        {!isQuote && step === 3 && (
          <dl>
            {Object.entries(fields)
              .filter(([n]) => n !== "name" && n !== "contact")
              .map(([n, label]) => (
                <div key={n}>
                  <dt>{label}</dt>
                  <dd>
                    {n === "serviceId"
                      ? catalog.services.find((s: Row) => s.id === v[n])?.name
                      : v[n] || "—"}
                  </dd>
                </div>
              ))}
            <div>
              <dt>Volumetric weight (L × W × H ÷ {VOLUMETRIC_DIVISOR})</dt>
              <dd>{volumetric !== null ? `${formatKg(volumetric)} kg` : "—"}</dd>
            </div>
            <div>
              <dt>Chargeable weight</dt>
              <dd>{chargeable !== null ? `${formatKg(chargeable)} kg` : "—"}</dd>
            </div>
          </dl>
        )}
        <Feedback error={a.error} />
        <div className="actions">
          {!isQuote && step > 0 && (
            <button
              type="button"
              className="secondary"
              onClick={() => go(step - 1)}
            >
              Back
            </button>
          )}
          <button disabled={a.busy}>
            {isQuote
              ? "Request quote"
              : step === 3
                ? edit
                  ? "Save changes"
                  : "Submit request"
                : "Continue"}{" "}
            <ArrowRight size={16} />
          </button>
        </div>
      </form>
    </section>
  );
}
