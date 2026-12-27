import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  ResponsiveContainer,
  XAxis,
  YAxis,
  Tooltip,
} from "recharts";
import {
  Boxes,
  MapPin,
  Menu,
  X,
  ArrowLeft,
  ArrowUpRight,
  LayoutDashboard,
  Inbox,
  Truck,
  Users,
  Wallet,
  Sliders,
  Mail,
  LogOut,
  Handshake,
} from "lucide-react";
import {
  api,
  adminPath,
  date,
  Field,
  Feedback,
  isAdminHost,
  Loading,
  money,
  publicSiteUrl,
  Row,
  title,
  useAction,
  useLoad,
  useOffice,
} from "./shared";
import { Coverage } from "./Coverage";
import { Booking } from "./Booking";
type Spec = [string, string, string?, [string, string][]?];
function Form({
  spec,
  initial = {},
  save,
  button = "Save",
  children,
}: {
  spec: Spec[];
  initial?: Row;
  save: (p: Row) => Promise<void>;
  button?: string;
  children?: React.ReactNode;
}) {
  const [p, set] = useState<Row>(initial),
    a = useAction();
  return (
    <form
      className="editor"
      onSubmit={(e) => {
        e.preventDefault();
        a.run(() => save(p));
      }}
    >
      <div className="formgrid">
        {spec.map(([n, l, t, o]) => (
          <Field
            key={n}
            name={n}
            label={l}
            type={t === "optional" ? "text" : t}
            options={o}
            required={t !== "optional"}
            value={p[n]}
            change={(n, v) => set({ ...p, [n]: v })}
          />
        ))}
      </div>
      {children}
      <Feedback error={a.error} />
      <button disabled={a.busy}>{button}</button>
    </form>
  );
}
export function Admin() {
  const { session, login, catalog } = useOffice(),
    { tab = "overview" } = useParams(),
    [v, bump] = useState(0),
    [menuOpen, setMenuOpen] = useState(false);
  const refresh = () => bump((n) => n + 1);
  if (!session)
    return (
      <div className="wrap narrow section">
        <section className="panel">
          {catalog.business.logo ? (
            <img
              className="login-logo"
              src={catalog.business.logo}
              alt={catalog.business.name}
            />
          ) : (
            <Boxes />
          )}
          <h2>Office sign in</h2>
          <Form
            spec={[
              ["email", "Email", "email"],
              ["password", "Password", "password"],
            ]}
            button="Sign in"
            save={async (p) => login(await api("login", "POST", p))}
          />
          {isAdminHost ? (
            <a href={publicSiteUrl}>Return to website</a>
          ) : (
            <Link to="/">Return to website</Link>
          )}
        </section>
      </div>
    );
  const menu = [
    ["overview", "Overview", LayoutDashboard],
    ["bookings", "Bookings", Inbox],
    ["shipments", "Shipments", Truck],
    ["customers", "Customers", Users],
    ["enquiries", "Enquiries", Mail],
    ...(session.role === "ADMIN"
      ? [
          ["partners", "Courier partners", Handshake],
          ["rates", "Pricing", Wallet],
          ["coverage", "Serviceable ZIPs", MapPin],
          ["settings", "Settings", Sliders],
        ]
      : []),
  ] as const;
  return (
    <div className="office">
      <aside>
        {isAdminHost ? (
          <a
            className="brand"
            href={publicSiteUrl}
            aria-label={catalog.business.name}
          >
            {catalog.business.logo ? (
              <img src={catalog.business.logo} alt={catalog.business.name} />
            ) : (
              <>
                <Boxes /> {catalog.business.name}
              </>
            )}
          </a>
        ) : (
          <Link className="brand" to="/" aria-label={catalog.business.name}>
            {catalog.business.logo ? (
              <img src={catalog.business.logo} alt={catalog.business.name} />
            ) : (
              <>
                <Boxes /> {catalog.business.name}
              </>
            )}
          </Link>
        )}
        <button
          className="office-menu-toggle"
          aria-controls="office-navigation"
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen(!menuOpen)}
        >
          {menuOpen ? <X size={20} /> : <Menu size={20} />} Menu
        </button>
        <div
          id="office-navigation"
          className={menuOpen ? "office-links expanded" : "office-links"}
          role="navigation"
          aria-label="Office navigation"
        >
          <small>OFFICE WORKSPACE</small>
          {menu.map(([id, label, Icon]) => {
            const I = Icon as typeof Boxes;
            return (
              <Link
                className={id === tab ? "current" : ""}
                key={String(id)}
                aria-current={id === tab ? "page" : undefined}
                onClick={() => setMenuOpen(false)}
                to={adminPath(String(id))}
              >
                <I size={20} />
                {String(label)}
              </Link>
            );
          })}
          <button
            className="secondary"
            onClick={() => {
              setMenuOpen(false);
              login(null);
            }}
          >
            <LogOut size={16} /> Sign out
          </button>
        </div>
      </aside>
      <section className="desk">
        <header className="office-header">
          <small>
            {session.name} · {title(session.role)}
          </small>
          <h1>
            {String(menu.find((m) => m[0] === tab)?.[1] || "Page unavailable")}
          </h1>
        </header>
        <div key={tab}>
          {tab === "overview" ? (
            <Dashboard />
          ) : tab === "bookings" || tab === "shipments" ? (
            <Records shipments={tab === "shipments"} v={v} refresh={refresh} />
          ) : tab === "coverage" && session.role === "ADMIN" ? (
            <Coverage manage />
          ) : menu.some((m) => m[0] === tab) ? (
            <Manage tab={tab} v={v} refresh={refresh} />
          ) : (
            <Link to={adminPath()}>Overview</Link>
          )}
        </div>
      </section>
    </div>
  );
}
function Dashboard() {
  const { data: d, error } = useLoad("staff/dashboard");
  if (!d) return <Loading error={error} />;
  return (
    <>
      <div className="workspace-shortcut">
        <div>
          <MapPin size={24} />
          <h2>Parcel tracking</h2>
        </div>
        <Link className="button" to={adminPath("shipments")}>
          Manage shipments <ArrowUpRight size={18} />
        </Link>
      </div>
      <div className="metrics">
        {[
          ["Total bookings", d.total],
          ["Today’s bookings", d.today],
          ["Pending review", d.pending],
          ["In transit", d.transit],
          ["Delivered", d.delivered],
          ["Revenue collected", money(d.revenue)],
        ].map(([n, v]) => (
          <div key={n}>
            <small>{n}</small>
            <h2>{v}</h2>
          </div>
        ))}
      </div>
      <div className="split">
        {["bookings", "revenue"].map((k) => (
          <section key={k} className="panel">
            <h3>{title(k)} · 14 days</h3>
            <ResponsiveContainer width="100%" height={200}>
              {k === "bookings" ? (
                <BarChart data={d.series}>
                  <XAxis dataKey="day" tickFormatter={(s) => s.slice(5)} />
                  <YAxis />
                  <Tooltip />
                  <Bar dataKey={k} fill="var(--primary)" />
                </BarChart>
              ) : (
                <LineChart data={d.series}>
                  <XAxis dataKey="day" tickFormatter={(s) => s.slice(5)} />
                  <YAxis />
                  <Tooltip />
                  <Line dataKey={k} stroke="var(--primary)" strokeWidth={3} />
                </LineChart>
              )}
            </ResponsiveContainer>
          </section>
        ))}
      </div>
      <h3>Recent shipments</h3>
      {d.recent.length ? (
        d.recent.map((s: Row) => (
          <p key={s.id}>
            {s.tracking} · {title(s.status)}
          </p>
        ))
      ) : (
        <p>No confirmed shipments yet.</p>
      )}
    </>
  );
}
function Records({
  shipments,
  v,
  refresh,
}: {
  shipments: boolean;
  v: number;
  refresh: () => void;
}) {
  const { data, error } = useLoad("staff/bookings", v),
    [search, set] = useState(""),
    [filter, select] = useState(""),
    [id, open] = useState(""),
    [walk, toggle] = useState(false);
  if (!data) return <Loading error={error} />;
  const all: Row[] = data.filter(
      (s: Row) => !shipments || s.review === "APPROVED",
    ),
    rows = all.filter(
      (s) =>
        (!filter || s.review === filter || s.status === filter) &&
        [
          s.tracking,
          s.awb,
          s.details.sender,
          s.details.receiver,
          s.id,
          s.details.senderPhone,
        ]
          .join(" ")
          .toLowerCase()
          .includes(search.toLowerCase()),
    );
  const active = all.find((s) => s.id === id);
  if (active)
    return (
      <Detail
        key={id}
        s={active}
        refresh={refresh}
        close={() => {
          open("");
          window.scrollTo(0, 0);
        }}
      />
    );
  return (
    <>
      {!shipments && (
        <button onClick={() => toggle(!walk)}>
          {walk ? "Close form" : "New walk-in booking"}
        </button>
      )}
      {walk && (
        <Booking
          mode="walk"
          onSave={() => {
            toggle(false);
            refresh();
          }}
        />
      )}
      <div className="toolbar">
        <input
          aria-label="Search bookings"
          placeholder="Search name, tracking, AWB or reference"
          value={search}
          onChange={(e) => set(e.target.value)}
        />
        <select
          aria-label="Filter status"
          value={filter}
          onChange={(e) => select(e.target.value)}
        >
          <option value="">All statuses</option>
          {Array.from(
            new Set(all.flatMap((s) => [s.review, s.status]).filter(Boolean)),
          ).map((s) => (
            <option key={s} value={s}>
              {title(s)}
            </option>
          ))}
        </select>
      </div>
      <div className="tablewrap records-table">
        <table>
          <thead>
            <tr>
              <th>Customer</th>
              <th>Route</th>
              <th>Status</th>
              <th>Payment</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {rows.map((s) => (
              <tr key={s.id}>
                <td>
                  {s.details.sender}
                  <small>{title(s.source)}</small>
                </td>
                <td>
                  {s.details.origin} → {s.details.destination}
                </td>
                <td>
                  <span
                    className="status-pill"
                    data-status={s.status || s.review}
                  >
                    {title(s.status || s.review)}
                  </span>
                </td>
                <td>
                  {s.price === null
                    ? "Awaiting price"
                    : balance(s) <= 0
                      ? "Paid"
                      : "Due " + money(balance(s))}
                </td>
                <td>
                  <button
                    className={
                      transitions[s.status] ? "track-action" : "secondary"
                    }
                    onClick={() => {
                      open(s.id);
                      window.scrollTo(0, 0);
                    }}
                  >
                    {transitions[s.status] ? (
                      <>
                        <MapPin size={18} /> Update tracking
                      </>
                    ) : s.review === "PENDING" ? (
                      "Review booking"
                    ) : (
                      "View details"
                    )}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!rows.length && <p>No matching records.</p>}
      </div>
    </>
  );
}
const balance = (s: Row) =>
  Math.round(
    (Number(s.price) -
      s.payments.reduce((v: number, p: Row) => v + Number(p.amount), 0)) *
      100,
  ) / 100;
const methods = ["CASH", "UPI", "CARD", "BANK_TRANSFER"].map(
  (m) => [m, title(m)] as [string, string],
);
const transitions: Record<string, string[]> = {
  BOOKED: ["DISPATCHED", "CANCELLED"],
  DISPATCHED: ["IN_TRANSIT", "OUT_FOR_DELIVERY", "DELIVERED", "RETURNED"],
  IN_TRANSIT: ["OUT_FOR_DELIVERY", "DELIVERY_FAILED", "DELIVERED", "RETURNED"],
  OUT_FOR_DELIVERY: ["DELIVERED", "DELIVERY_FAILED"],
  DELIVERY_FAILED: ["IN_TRANSIT", "OUT_FOR_DELIVERY", "RETURNED"],
};
function Detail({
  s,
  refresh,
  close,
}: {
  s: Row;
  refresh: () => void;
  close: () => void;
}) {
  const [edit, set] = useState(false),
    [q, quoted] = useState<Row | null>(null),
    a = useAction(),
    { notify } = useOffice(),
    partners = useLoad("staff/partners"),
    customers = useLoad("staff/customers");
  const post = async (path: string, p: Row, method = "POST") => {
    await api("staff/bookings/" + s.id + "/" + path, method, p);
    notify(path === "events" ? "Tracking update published" : "Saved");
    refresh();
  };
  const p = s.details;
  return (
    <section className="panel detail">
      <button className="back-link" onClick={close}>
        <ArrowLeft size={18} /> Back to list
      </button>
      <div className="detail-heading">
        <h2>
          {p.origin} → {p.destination}
        </h2>
        <span className="status-pill" data-status={s.status || s.review}>
          {title(s.status || s.review)}
        </span>
      </div>
      <p>
        {p.sender} · {s.tracking || s.id}
      </p>
      {transitions[s.status] && (
        <section className="tracking-editor">
          <h3>
            <MapPin /> Update parcel tracking
          </h3>
          <p>
            Enter a verified city or hub. Customers can see the location and
            message on their tracking page.
          </p>
          <Form
            key={s.status}
            initial={{ status: s.status }}
            button="Publish tracking update"
            spec={[
              [
                "status",
                "Shipment status",
                "select",
                [s.status, ...transitions[s.status]].map((t) => [t, title(t)]),
              ],
              ["location", "Parcel location (city or hub)", "optional"],
              ["description", "Public update (optional)", "optional"],
            ]}
            save={(p) => post("events", { ...p, location: p.location || "" })}
          />
        </section>
      )}
      <h3>Booking details</h3>
      <dl>
        {Object.entries({
          Sender: p.sender + " · " + p.senderPhone,
          Pickup: p.senderAddress,
          Receiver: p.receiver + " · " + p.receiverPhone,
          Delivery: p.receiverAddress,
          Route:
            p.origin +
            " " +
            p.originPostal +
            " → " +
            p.destination +
            " " +
            p.postal +
            " " +
            p.country,
          Service: s.service.name,
          Parcel:
            p.contents +
            " · " +
            p.weight +
            " kg · " +
            [p.length, p.width, p.height].join(" × ") +
            " cm",
          Instructions: p.instructions || "—",
        }).map(([k, val]) => (
          <div key={k}>
            <dt>{k}</dt>
            <dd>{val}</dd>
          </div>
        ))}
      </dl>
      {s.review === "PENDING" && (
        <>
          <div className="actions">
            <button
              onClick={() => {
                set(!edit);
                quoted(null);
              }}
            >
              Edit details
            </button>
            <button
              disabled={a.busy}
              onClick={() =>
                a.run(async () => quoted(await api("quote", "POST", p)))
              }
            >
              Verify price
            </button>
            <button
              className="secondary"
              onClick={() =>
                window.confirm("Reject this request?") &&
                a.run(() => post("reject", {}))
              }
            >
              Reject
            </button>
          </div>
          {edit && (
            <Booking
              mode="edit"
              initial={{ ...p, id: s.id }}
              onSave={() => {
                set(false);
                refresh();
              }}
            />
          )}
          {q && (
            <>
              <h3>Confirm {money(q.total)}</h3>
              <p>
                Chargeable weight {q.chargeable} kg. Confirm after verifying the
                parcel.
              </p>
              <Form
                initial={{ amount: q.total, method: "CASH" }}
                spec={[
                  ["amount", "Payment now (zero for unpaid)", "number"],
                  ["method", "Payment method", "select", methods],
                  [
                    "customerId",
                    "Customer record (optional)",
                    "optional",
                    customers.data?.map((c: Row) => [
                      c.id,
                      c.name + " · " + c.phone,
                    ]) || [],
                  ],
                ]}
                button="Confirm booking"
                save={(p) =>
                  post("confirm", {
                    total: q.total,
                    customerId: p.customerId || undefined,
                    payment:
                      Number(p.amount) > 0
                        ? {
                            amount: String(p.amount),
                            method: p.method,
                            key: crypto.randomUUID(),
                          }
                        : undefined,
                  })
                }
              />
            </>
          )}
        </>
      )}
      {s.review === "APPROVED" && (
        <>
          <p>
            <b>{title(s.status)}</b> · {money(s.price)} confirmed ·{" "}
            {money(balance(s))} outstanding
          </p>
          <p>
            Partner {s.partner?.name || "unassigned"} · AWB {s.awb || "pending"}{" "}
            · Cost {s.cost === null ? "pending" : money(s.cost)} · Gross profit{" "}
            {s.cost === null
              ? "pending"
              : money(Number(s.price) - Number(s.cost))}
          </p>
          {s.status === "BOOKED" && (
            <details>
              <summary>Assign carrier and enter costs</summary>
              <Form
                initial={{
                  partnerId: s.partnerId,
                  awb: s.awb,
                  cost: s.cost || "0",
                  eta: s.eta?.slice(0, 10),
                }}
                spec={[
                  [
                    "partnerId",
                    "Courier partner",
                    "select",
                    (partners.data || [])
                      .filter(
                        (c: Row) =>
                          c.active &&
                          c.services.some((t: Row) => t.id === s.serviceId),
                      )
                      .map((c: Row) => [c.id, c.name]),
                  ],
                  ["awb", "Partner AWB"],
                  ["cost", "Carrier charge (INR)", "number"],
                  ["eta", "Estimated delivery (YYYY-MM-DD)", "optional"],
                ]}
                save={(p) =>
                  post(
                    "assignment",
                    { ...p, cost: String(p.cost), eta: p.eta || undefined },
                    "PUT",
                  )
                }
              />
            </details>
          )}
          {balance(s) > 0 && (
            <details>
              <summary>Record payment</summary>
              <Form
                initial={{ amount: String(balance(s)), method: "CASH" }}
                spec={[
                  ["amount", "Received (INR)", "number"],
                  ["method", "Method", "select", methods],
                ]}
                save={(p) =>
                  post("payments", {
                    ...p,
                    amount: String(p.amount),
                    key: crypto.randomUUID(),
                  })
                }
              />
            </details>
          )}
          <h3>Payment receipts</h3>
          {s.payments.length ? (
            s.payments.map((p: Row) => (
              <button
                className="secondary"
                key={p.id}
                onClick={() =>
                  a.run(async () => {
                    const url = URL.createObjectURL(
                      await api("staff/receipts/" + p.id),
                    );
                    const link = document.createElement("a");
                    link.href = url;
                    link.download = "receipt-" + p.id + ".pdf";
                    link.click();
                    setTimeout(() => URL.revokeObjectURL(url), 10000);
                  })
                }
              >
                {money(p.amount)} · Download PDF
              </button>
            ))
          ) : (
            <p>No payments recorded.</p>
          )}
          <h3>Tracking history</h3>
          {s.events.map((e: Row) => (
            <p key={e.id}>
              {date(e.createdAt)} · {title(e.status)} · {e.location}{" "}
              {e.description}
            </p>
          ))}
        </>
      )}
      <Feedback error={a.error} />
    </section>
  );
}
function Manage({
  tab,
  v,
  refresh,
}: {
  tab: string;
  v: number;
  refresh: () => void;
}) {
  const { catalog, reload, notify } = useOffice(),
    url =
      tab === "settings"
        ? "admin/users"
        : tab === "rates"
          ? "admin/rates"
          : "staff/" + tab,
    { data, error } = useLoad(url, v),
    [id, set] = useState(""),
    [search, find] = useState("");
  const changed = () => {
    refresh();
    reload();
    set("");
    notify("Saved");
  };
  if (!data) return <Loading error={error} />;
  const row = data.find((r: Row) => r.id === id) || {},
    services = catalog.services.map((s: Row) => [s.id, s.name]),
    base = tab === "customers" ? "staff/customers" : "admin/" + tab;
  const save = async (p: Row) => {
    await api(base + (row.id ? "/" + row.id : ""), row.id ? "PUT" : "POST", p);
    changed();
  };
  if (tab === "settings")
    return (
      <>
        <section className="panel">
          <h2>Business profile</h2>
          <Form
            initial={catalog.business}
            spec={[
              ["name", "Business name"],
              ["logo", "Logo URL (HTTPS or /images/...)", "optional"],
              ["phone", "Office phone", "optional"],
              ["email", "Contact email", "optional"],
              ["address", "Office address", "optional"],
              ["whatsapp", "WhatsApp number with country code", "optional"],
            ]}
            save={async (p) => {
              await api("admin/settings", "PUT", p);
              changed();
            }}
          />
        </section>
        <section className="panel">
          <h2>Staff accounts</h2>
          {data.map((r: Row) => (
            <div key={r.id}>
              {r.name} · {r.email} · {r.role}{" "}
              {r.role === "STAFF" && (
                <Form
                  spec={[]}
                  button={r.active ? "Deactivate" : "Activate"}
                  save={async () => {
                    await api("admin/users/" + r.id, "PUT", {
                      active: !r.active,
                    });
                    changed();
                  }}
                />
              )}
            </div>
          ))}
          <h3>Add staff</h3>
          <Form
            spec={[
              ["name", "Name"],
              ["email", "Email", "email"],
              ["password", "Initial password (8+ characters)", "password"],
            ]}
            save={async (p) => {
              await api("admin/users", "POST", p);
              changed();
            }}
          />
        </section>
      </>
    );
  if (tab === "enquiries")
    return (
      <>
        {data.length ? (
          data.map((r: Row) => (
            <article className="panel" key={r.id}>
              <h3>{r.name}</h3>
              <small>
                {r.contact} · {date(r.createdAt)}
              </small>
              <p>{r.message}</p>
            </article>
          ))
        ) : (
          <p>No enquiries yet.</p>
        )}
      </>
    );
  return (
    <>
      <div className="toolbar">
        <input
          aria-label="Search records"
          placeholder="Search records"
          value={search}
          onChange={(e) => find(e.target.value)}
        />
        {tab !== "customers" && (
          <button onClick={() => set("new")}>
            Add {tab === "partners" ? "partner" : "rate"}
          </button>
        )}
      </div>
      <div className="tablewrap">
        <table>
          <tbody>
            {data
              .filter((r: Row) =>
                [r.name, r.phone, r.country, r.service?.name, r.contact]
                  .join(" ")
                  .toLowerCase()
                  .includes(search.toLowerCase()),
              )
              .map((r: Row) => (
                <tr key={r.id}>
                  <td>{r.name || r.service.name}</td>
                  <td>
                    {r.phone ||
                      r.contact ||
                      [
                        r.country,
                        r.originPrefix || "*",
                        "→",
                        r.prefix || "*",
                        money(r.base),
                      ].join(" ")}
                  </td>
                  <td>
                    {r.active === undefined
                      ? r.shipments.length + " bookings"
                      : r.active
                        ? "Active"
                        : "Inactive"}
                  </td>
                  <td>
                    <button className="secondary" onClick={() => set(r.id)}>
                      Manage
                    </button>
                  </td>
                </tr>
              ))}
          </tbody>
        </table>
        {!data.length && <p>No records yet.</p>}
      </div>
      {id && (
        <section className="panel" key={id}>
          <h2>
            {row.id ? "Edit" : "Add"}{" "}
            {tab === "partners"
              ? "courier partner"
              : tab === "customers"
                ? "customer"
                : "rate card"}
          </h2>
          {tab === "customers" ? (
            <>
              <Form
                initial={row}
                spec={[
                  ["name", "Name"],
                  ["phone", "Phone"],
                  ["address", "Address"],
                ]}
                save={save}
              />
              <h3>Booking history</h3>
              {row.shipments.map((s: Row) => (
                <p key={s.id}>
                  {date(s.createdAt)} · {s.tracking} · {money(s.price)}
                </p>
              ))}
            </>
          ) : tab === "partners" ? (
            <PartnerForm row={row} save={save} />
          ) : (
            <Form
              initial={{
                country: "IN",
                originPrefix: "",
                prefix: "",
                divisor: 5000,
                step: 0.5,
                base: "0",
                extra: "0",
                fee: "0",
                ...row,
                active: String(row.active ?? true),
              }}
              spec={[
                ["serviceId", "Service", "select", services],
                ["country", "Destination country code"],
                ["originPrefix", "Origin PIN prefix (blank = all)", "optional"],
                [
                  "prefix",
                  "Destination postal prefix (blank = all)",
                  "optional",
                ],
                ["divisor", "Volumetric divisor", "number"],
                ["step", "Billing increment (kg)", "number"],
                ["base", "First increment charge", "number"],
                ["extra", "Each additional increment", "number"],
                ["fee", "Additional flat charge", "number"],
                [
                  "active",
                  "Status",
                  "select",
                  [
                    ["true", "Active"],
                    ["false", "Inactive"],
                  ],
                ],
              ]}
              save={(p) =>
                save({
                  ...p,
                  base: String(p.base),
                  extra: String(p.extra),
                  fee: String(p.fee),
                  active: p.active === "true",
                })
              }
            />
          )}
        </section>
      )}
    </>
  );
}
function PartnerForm({
  row,
  save,
}: {
  row: Row;
  save: (p: Row) => Promise<void>;
}) {
  const { catalog } = useOffice(),
    [ids, set] = useState<string[]>((row.services || []).map((s: Row) => s.id));
  return (
    <Form
      initial={{
        ...row,
        contact: row.contact || "",
        active: String(row.active ?? true),
      }}
      spec={[
        ["name", "Company name"],
        ["contact", "Contact details", "optional"],
        ["trackingUrl", "Official tracking website (HTTPS)", "url"],
        [
          "active",
          "Status",
          "select",
          [
            ["true", "Active"],
            ["false", "Inactive"],
          ],
        ],
      ]}
      save={(p) => save({ ...p, serviceIds: ids, active: p.active === "true" })}
    >
      <fieldset>
        <legend>Supported services</legend>
        {catalog.services.map((s: Row) => (
          <label className="check" key={s.id}>
            <input
              type="checkbox"
              checked={ids.includes(s.id)}
              onChange={() =>
                set(
                  ids.includes(s.id)
                    ? ids.filter((i) => i !== s.id)
                    : [...ids, s.id],
                )
              }
            />
            {s.name}
          </label>
        ))}
      </fieldset>
    </Form>
  );
}
