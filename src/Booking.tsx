import { useState } from "react";
import { ArrowRight, CheckCircle2 } from "lucide-react";
import {
  api,
  Field,
  Feedback,
  money,
  Row,
  useAction,
  useOffice,
} from "./shared";
export const fields: Record<string, string> = {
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
  const calculator = mode === "quote",
    edit = mode === "edit",
    staff = mode === "walk" || edit;
  const names = calculator
    ? [...groups[0], "weight", "length", "width", "height", "serviceId"]
    : groups[step] || [];
  const change = (n: string, s: string) => {
    set({ ...v, [n]: s });
    done(null);
  };
  if (result && !calculator)
    return (
      <section className="panel">
        <CheckCircle2 />
        <h2>{edit ? "Changes saved" : "Request received"}</h2>
        <p>
          Reference {result.id}. Staff will verify the parcel and confirm the
          shipping charge before issuing a tracking number.
        </p>
      </section>
    );
  return (
    <section className="panel">
      <div className="eyebrow">
        {calculator
          ? "RATE CALCULATOR"
          : staff
            ? "COUNTER BOOKING"
            : "ONLINE BOOKING"}
      </div>
      <h2>
        {calculator
          ? "Estimate shipping charges"
          : edit
            ? "Edit pending request"
            : staff
              ? "Walk-in booking"
              : "Book a shipment"}
      </h2>
      {!calculator && (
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
            if (calculator) {
              done(await api("quote", "POST", v));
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
            <Field
              key={n}
              name={n}
              label={fields[n]}
              value={v[n]}
              change={change}
              required={n !== "instructions"}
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
          ))}
        </div>
        {step === 3 && (
          <dl>
            {Object.entries(fields).map(([n, label]) => (
              <div key={n}>
                <dt>{label}</dt>
                <dd>
                  {n === "serviceId"
                    ? catalog.services.find((s: Row) => s.id === v[n])?.name
                    : v[n] || "—"}
                </dd>
              </div>
            ))}
          </dl>
        )}
        <Feedback error={a.error} />
        <div className="actions">
          {step > 0 && (
            <button
              type="button"
              className="secondary"
              onClick={() => go(step - 1)}
            >
              Back
            </button>
          )}
          <button disabled={a.busy}>
            {calculator
              ? "Calculate estimate"
              : step === 3
                ? edit
                  ? "Save changes"
                  : "Submit request"
                : "Continue"}{" "}
            <ArrowRight size={16} />
          </button>
        </div>
      </form>
      {calculator && result && (
        <div className="estimate">
          <h3>{money(result.total)}</h3>
          <p>
            Volumetric {result.volumetric} kg · Chargeable {result.chargeable}{" "}
            kg
          </p>
          <p>
            Freight {money(result.freight)} + additional charges{" "}
            {money(result.additional)}
          </p>
          <small>
            Estimated price subject to physical package verification.
          </small>
        </div>
      )}
    </section>
  );
}
