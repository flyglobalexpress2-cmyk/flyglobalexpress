import { useEffect, useState } from "react";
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
  Pencil,
  Eye,
  Download,
  ExternalLink,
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
            type={
              t === "optional"
                ? "text"
                : t === "optional-password"
                  ? "password"
                  : t
            }
            options={o}
            required={t !== "optional" && t !== "optional-password"}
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
          <small className="login-copy">
            © {new Date().getFullYear()} {catalog.business.name}. All rights
            reserved.
          </small>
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
  const all: Row[] = data.filter((s: Row) =>
      shipments ? s.review === "APPROVED" : s.review !== "APPROVED",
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
            new Set(
              all
                .flatMap((s) => (shipments ? [s.status] : [s.review]))
                .filter(Boolean),
            ),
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
    [preview, setPreview] = useState<{
      id: string;
      amount: unknown;
      url: string;
    } | null>(null),
    a = useAction(),
    { notify } = useOffice(),
    partners = useLoad("staff/partners"),
    customers = useLoad("staff/customers");
  const closePreview = () => {
    setPreview((prev) => {
      if (prev) URL.revokeObjectURL(prev.url);
      return null;
    });
  };
  useEffect(() => {
    return () => {
      if (preview) URL.revokeObjectURL(preview.url);
    };
  }, [preview]);
  useEffect(() => {
    if (!preview) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closePreview();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [preview]);
  const downloadBlobUrl = (url: string, paymentId: string) => {
    const link = document.createElement("a");
    link.href = url;
    link.download = "receipt-" + paymentId + ".pdf";
    link.click();
  };
  const openReceipt = (p: Row) =>
    a.run(async () => {
      const blob = await api("staff/receipts/" + p.id);
      const pdfBlob =
        blob.type === "application/pdf"
          ? blob
          : new Blob([blob], { type: "application/pdf" });
      const url = URL.createObjectURL(pdfBlob);
      setPreview((prev) => {
        if (prev) URL.revokeObjectURL(prev.url);
        return { id: p.id, amount: p.amount, url };
      });
    });
  const post = async (path: string, p: Row, method = "POST") => {
    await api("staff/bookings/" + s.id + "/" + path, method, p);
    notify(
      path === "events"
        ? "Tracking update published"
        : path === "confirm"
          ? "Booking confirmed — moved to Shipments"
          : "Saved",
    );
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
                initial={{ amount: q.total, method: "CASH", tracking: "" }}
                spec={[
                  [
                    "tracking",
                    "Tracking number (optional — leave blank to auto-generate)",
                    "optional",
                  ],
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
                    tracking: p.tracking?.trim() || undefined,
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
            Partner <b>{s.partner?.name || "unassigned"}</b> · AWB{" "}
            <b>{s.awb || "pending"}</b>
            {(s.trackingUrl || s.partner?.trackingUrl) && (
              <>
                {" "}
                ·{" "}
                <a
                  href={s.trackingUrl || s.partner.trackingUrl}
                  target="_blank"
                  rel="noreferrer"
                >
                  Tracking link ↗
                </a>
              </>
            )}
          </p>
          <details>
            <summary>
              {s.partner
                ? "Edit partner, AWB & tracking link"
                : "Assign partner, AWB & tracking link"}
            </summary>
            <Form
              key={[s.partnerId, s.awb, s.trackingUrl].join("|")}
              initial={{
                partnerId: s.partnerId || "",
                awb: s.awb || "",
                trackingUrl: s.trackingUrl || "",
              }}
              button="Save partner & tracking"
              spec={[
                [
                  "partnerId",
                  "Courier partner",
                  "select",
                  (partners.data || [])
                    .filter(
                      (c: Row) =>
                        (c.active &&
                          c.services.some((t: Row) => t.id === s.serviceId)) ||
                        c.id === s.partnerId,
                    )
                    .map((c: Row) => [c.id, c.name]),
                ],
                ["awb", "Partner AWB / tracking number"],
                [
                  "trackingUrl",
                  "Tracking link (optional HTTPS — blank uses partner default)",
                  "optional",
                ],
              ]}
              save={(p) =>
                post(
                  "assignment",
                  {
                    partnerId: p.partnerId,
                    awb: p.awb.trim(),
                    trackingUrl: p.trackingUrl?.trim() || "",
                  },
                  "PUT",
                )
              }
            />
          </details>
          <details>
            <summary>Update tracking number ({s.tracking || "not set"})</summary>
            <Form
              key={s.tracking || "empty"}
              initial={{ tracking: s.tracking || "" }}
              spec={[["tracking", "Internal tracking number"]]}
              button="Save tracking number"
              save={(p) =>
                post("tracking", { tracking: p.tracking.trim() }, "PUT")
              }
            />
          </details>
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
            <div className="receipt-list">
              {s.payments.map((p: Row) => (
                <div className="receipt-row" key={p.id}>
                  <span className="receipt-amount">
                    <strong>{money(p.amount)}</strong>
                    <small>{title(p.method)}</small>
                  </span>
                  <div className="receipt-actions">
                    <button
                      type="button"
                      disabled={a.busy}
                      onClick={() => openReceipt(p)}
                    >
                      <Eye size={16} /> View receipt
                    </button>
                    <button
                      type="button"
                      className="secondary"
                      disabled={a.busy}
                      onClick={() =>
                        a.run(async () => {
                          const url = URL.createObjectURL(
                            await api("staff/receipts/" + p.id),
                          );
                          downloadBlobUrl(url, p.id);
                          setTimeout(() => URL.revokeObjectURL(url), 10000);
                        })
                      }
                    >
                      <Download size={16} /> Download PDF
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p>No payments recorded.</p>
          )}
          {preview && (
            <div
              className="receipt-modal-backdrop"
              role="dialog"
              aria-modal="true"
              aria-label="Payment receipt preview"
              onClick={(e) => {
                if (e.target === e.currentTarget) closePreview();
              }}
            >
              <div className="receipt-modal">
                <div className="receipt-modal-head">
                  <div>
                    <strong>Payment receipt</strong>
                    <small>{money(preview.amount)}</small>
                  </div>
                  <div className="receipt-modal-actions">
                    <a
                      className="button secondary"
                      href={preview.url}
                      target="_blank"
                      rel="noreferrer"
                    >
                      <ExternalLink size={15} /> Open in tab
                    </a>
                    <button
                      type="button"
                      onClick={() => downloadBlobUrl(preview.url, preview.id)}
                    >
                      <Download size={15} /> Download PDF
                    </button>
                    <button
                      type="button"
                      className="secondary receipt-modal-close"
                      aria-label="Close receipt preview"
                      onClick={closePreview}
                    >
                      <X size={18} />
                    </button>
                  </div>
                </div>
                <iframe
                  className="receipt-modal-frame"
                  src={preview.url}
                  title="Payment receipt preview"
                />
              </div>
            </div>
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
  const { catalog, reload, notify, session, login } = useOffice(),
    url =
      tab === "settings"
        ? "admin/users"
        : tab === "rates"
          ? "admin/rates"
          : "staff/" + tab,
    { data, error } = useLoad(url, v),
    [id, set] = useState(""),
    [editingUserId, setEditingUserId] = useState(""),
    [editingBusiness, setEditingBusiness] = useState(false),
    [toggleBusyId, setToggleBusyId] = useState(""),
    [toggleError, setToggleError] = useState(""),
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
          <div className="panel-head-row">
            <div>
              <h2>Business profile</h2>
              <p className="panel-hint">
                Changes saved here automatically update the website top contact
                bar, Contact page, footer, and generated PDF receipts.
              </p>
            </div>
            <button
              type="button"
              className="secondary"
              onClick={() => setEditingBusiness((v) => !v)}
            >
              {editingBusiness ? (
                <>
                  <X size={16} /> Cancel
                </>
              ) : (
                <>
                  <Pencil size={16} /> Edit profile
                </>
              )}
            </button>
          </div>
          {editingBusiness ? (
            <Form
              key={JSON.stringify(catalog.business)}
              initial={catalog.business}
              button="Save changes"
              spec={[
                ["name", "Business name"],
                ["logo", "Logo URL (HTTPS or /images/...)", "optional"],
                ["phone", "Office phone", "optional"],
                ["email", "Contact email", "optional"],
                ["address", "Office address", "optional"],
                [
                  "whatsapp",
                  "WhatsApp number (digits only with country code, e.g. 919876543210)",
                  "optional",
                ],
                [
                  "hours",
                  "Office hours (e.g. Mon–Sat, 9:30 AM – 7:30 PM)",
                  "optional",
                ],
              ]}
              save={async (p) => {
                await api("admin/settings", "PUT", p);
                setEditingBusiness(false);
                changed();
              }}
            />
          ) : (
            <dl className="profile-summary">
              <div>
                <dt>Business name</dt>
                <dd>{catalog.business.name || "—"}</dd>
              </div>
              <div>
                <dt>Logo URL</dt>
                <dd>{catalog.business.logo || "—"}</dd>
              </div>
              <div>
                <dt>Office phone</dt>
                <dd>{catalog.business.phone || "—"}</dd>
              </div>
              <div>
                <dt>Contact email</dt>
                <dd>{catalog.business.email || "—"}</dd>
              </div>
              <div>
                <dt>Office address</dt>
                <dd>{catalog.business.address || "—"}</dd>
              </div>
              <div>
                <dt>WhatsApp number</dt>
                <dd>
                  {catalog.business.whatsapp
                    ? "+" + catalog.business.whatsapp
                    : "—"}
                </dd>
              </div>
              <div className="full-span">
                <dt>Office hours</dt>
                <dd>{catalog.business.hours || "—"}</dd>
              </div>
            </dl>
          )}
        </section>
        <section className="panel">
          <h2>Manage accounts & passwords</h2>
          <p className="panel-hint">
            Only administrators can edit profiles, change passwords, or
            activate/deactivate staff accounts.
          </p>
          <Feedback error={toggleError} />
          <div className="account-list">
            {data.map((r: Row) => {
              const isSelf = session?.id
                ? r.id === session.id
                : r.role === "ADMIN" && r.name === session?.name;
              const canManage = r.role === "STAFF" || isSelf;
              const isEditing = editingUserId === r.id;
              return (
                <article
                  className={
                    r.active ? "account-card" : "account-card inactive"
                  }
                  key={r.id}
                >
                  <div className="account-row">
                    <div className="account-meta">
                      <div className="account-title">
                        <strong>{r.name}</strong>
                        <span className="account-badge role">{r.role}</span>
                        <span
                          className={
                            r.active
                              ? "account-badge active"
                              : "account-badge off"
                          }
                        >
                          {r.active ? "Active" : "Deactivated"}
                        </span>
                        {isSelf && (
                          <span className="account-badge self">You</span>
                        )}
                      </div>
                      <small>{r.email}</small>
                    </div>
                    {canManage && (
                      <div className="account-actions">
                        <button
                          type="button"
                          className="secondary"
                          onClick={() => {
                            setToggleError("");
                            setEditingUserId(isEditing ? "" : r.id);
                          }}
                        >
                          {isEditing ? "Cancel" : "Edit profile / password"}
                        </button>
                        {r.role === "STAFF" && (
                          <>
                            <button
                              type="button"
                              className={
                                r.active ? "danger-outline" : "secondary"
                              }
                              disabled={toggleBusyId === r.id}
                              onClick={async () => {
                                const actionLabel = r.active
                                  ? "Deactivate"
                                  : "Activate";
                                const msg = r.active
                                  ? `${actionLabel} "${r.name}" (${r.email})?\n\nThey will no longer be able to sign in.`
                                  : `${actionLabel} "${r.name}" (${r.email})?\n\nThey will be able to sign in again.`;
                                if (!window.confirm(msg)) return;
                                setToggleError("");
                                setToggleBusyId(r.id);
                                try {
                                  await api("admin/users/" + r.id, "PUT", {
                                    active: !r.active,
                                  });
                                  notify(
                                    `${r.name} ${r.active ? "deactivated" : "activated"}`,
                                  );
                                  refresh();
                                } catch (e) {
                                  setToggleError((e as Error).message);
                                } finally {
                                  setToggleBusyId("");
                                }
                              }}
                            >
                              {toggleBusyId === r.id
                                ? "Saving…"
                                : r.active
                                  ? `Deactivate ${r.name}`
                                  : `Activate ${r.name}`}
                            </button>
                            <button
                              type="button"
                              className="danger-outline"
                              disabled={toggleBusyId === r.id}
                              onClick={async () => {
                                if (
                                  !window.confirm(
                                    `Permanently delete staff account "${r.name}" (${r.email})?\n\nThis cannot be undone. Accounts with shipment or payment history should be deactivated instead.`,
                                  )
                                )
                                  return;
                                setToggleError("");
                                setToggleBusyId(r.id);
                                try {
                                  await api("admin/users/" + r.id, "DELETE");
                                  if (editingUserId === r.id)
                                    setEditingUserId("");
                                  notify(`Deleted ${r.name}`);
                                  refresh();
                                } catch (e) {
                                  setToggleError((e as Error).message);
                                } finally {
                                  setToggleBusyId("");
                                }
                              }}
                            >
                              Delete
                            </button>
                          </>
                        )}
                      </div>
                    )}
                  </div>
                  {isEditing && (
                    <div className="account-editor">
                      <Form
                        key={r.id + "-" + r.name + "-" + r.email}
                        initial={{ name: r.name, email: r.email, password: "" }}
                        button="Save profile"
                        spec={[
                          ["name", "Full name"],
                          ["email", "Email address", "email"],
                          [
                            "password",
                            "New password (8+ characters — leave blank to keep current)",
                            "optional-password",
                          ],
                        ]}
                        save={async (p) => {
                          const payload: Row = {
                            name: p.name.trim(),
                            email: p.email.trim(),
                          };
                          if (p.password?.trim()) {
                            payload.password = p.password;
                          }
                          const updated = await api(
                            "admin/users/" + r.id,
                            "PUT",
                            payload,
                          );
                          if (isSelf && session) {
                            login({ ...session, name: updated.name });
                          }
                          setEditingUserId("");
                          notify(
                            payload.password
                              ? `Profile and password updated for ${updated.name}`
                              : `Profile updated for ${updated.name}`,
                          );
                          refresh();
                        }}
                      />
                    </div>
                  )}
                </article>
              );
            })}
          </div>
          <h3>Add staff account</h3>
          <Form
            spec={[
              ["name", "Name"],
              ["email", "Email", "email"],
              ["password", "Initial password (8+ characters)", "password"],
            ]}
            button="Create staff account"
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
