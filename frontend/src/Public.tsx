import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import {
  Link,
  NavLink,
  Outlet,
  useLocation,
  useNavigate,
  useSearchParams,
} from "react-router-dom";
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  ArrowUpRight,
  Clock3,
  MapPin,
  Phone,
  Mail,
  MessageCircle,
  ExternalLink,
  Box,
  Boxes,
  Globe2,
  Menu,
  PackageCheck,
  Search,
  ShieldCheck,
  Truck,
  X,
  Plane,
  Ship,
  Scale,
  FileText,
  AlertTriangle,
  CheckCircle2,
  Receipt,
  Headphones,
} from "lucide-react";
import {
  api,
  date,
  Field,
  Feedback,
  Row,
  title,
  useAction,
  useOffice,
} from "./shared";
import { Booking } from "./Booking";

export const faq: [string, string][] = [
  [
    "How do I get a tracking number?",
    "The office issues your internal tracking number after verifying and confirming your parcel at the counter. Your online booking request reference is separate.",
  ],
  [
    "How is chargeable weight calculated?",
    "We compare the parcel’s actual measured weight with its dimensional (volumetric) weight — length × width × height in centimetres divided by the tariff divisor (typically 5000) — then round up to the tariff’s billing increment.",
  ],
  [
    "Can I track the parcel directly with the carrier?",
    "Yes. Once the office assigns a courier partner and records the AWB number, your tracking page shows the official carrier tracking website link along with the AWB to enter there.",
  ],
  [
    "Can I book a shipment without creating an account?",
    "Yes. Customers can request a quote or submit a booking request online without signing up, or simply walk in to the office with the parcel.",
  ],
  [
    "What payment methods are accepted?",
    "We accept Cash, UPI, Card, and Bank Transfer at the office. Every recorded payment generates a printable PDF receipt with the remaining balance clearly shown.",
  ],
  [
    "What documents are needed for international parcels?",
    "International shipments usually require sender and receiver contact details, full destination postal code, an itemized contents declaration, and valid KYC or customs paperwork depending on the destination country and items.",
  ],
  [
    "Which items are restricted or need prior approval?",
    "Liquids, lithium batteries, electronics, medicines, perishable foods, high-value items, and hazardous goods have strict carrier and airline rules. Always check with our office before sealing or dropping off your parcel.",
  ],
  [
    "How should I pack fragile or heavy boxes?",
    "Use a sturdy double-walled cardboard box, wrap each item individually with bubble wrap or foam, fill empty spaces so nothing shifts, and seal all seams tightly with strong packing tape. Remove old shipping labels before drop-off.",
  ],
  [
    "Can I edit or cancel a booking after submitting online?",
    "Pending online requests can be updated or cancelled by contacting the office before dispatch. Once a parcel is verified and handed over to the courier partner, cancellation and return rules depend on the carrier’s status.",
  ],
  [
    "Are delivery dates guaranteed?",
    "Estimated delivery dates depend on the selected service, destination postal code, weather, and customs clearance for international routes. Check the tracking timeline for verified progress updates.",
  ],
];

function getServiceHint(name: string) {
  const n = name.toLowerCase();
  if (n.includes("domestic")) return "Pan-India city-to-city parcels";
  if (n.includes("international")) return "Worldwide air & door-to-door delivery";
  if (n.includes("document")) return "Passports, legal papers & correspondence";
  if (n.includes("express")) return "Priority dispatch for urgent shipments";
  if (n.includes("economy")) return "Budget-friendly option for flexible timelines";
  if (n.includes("parcel")) return "Measured boxes & commercial packages";
  return "Verified counter booking & tracking";
}

const pillars = [
  {
    icon: Truck,
    image: "/images/parcel-office.jpg",
    alt: "Organized domestic courier operations at a distribution facility",
    label: "DOMESTIC COURIER",
    title: "Across India, carefully handled",
    text: "Send documents, personal parcels, and business shipments between cities across India with counter verification, clear weight checks, and milestone tracking.",
    points: [
      "PIN code serviceability check before booking",
      "Standard & priority dispatch options",
      "PDF payment receipts & tracking updates",
    ],
    cta: "/quote",
    ctaLabel: "Estimate domestic rate",
  },
  {
    icon: Plane,
    image: "/images/air-cargo.jpg",
    alt: "International cargo aircraft being loaded with containers at sunset",
    label: "INTERNATIONAL COURIER",
    title: "Worldwide reach from our local desk",
    text: "Ship documents, gifts, and boxed goods overseas through contracted global courier partners with transparent paperwork guidance and partner AWB tracking.",
    points: [
      "Destination country & postal code rating",
      "Partner AWB linked to official carrier tracking",
      "Guidance on contents lists & customs prep",
    ],
    cta: "/book",
    ctaLabel: "Request international booking",
  },
  {
    icon: Ship,
    image: "/terminal.jpg",
    alt: "Shipping containers stacked at a freight cargo terminal",
    label: "CARGO SERVICES",
    title: "Heavy boxes & commercial freight",
    text: "Moving bulk cartons, multi-piece consignments, or flexible-timeline freight? Our office reviews dimensions, checks partner options, and prepares a tailored quote.",
    points: [
      "Actual vs. volumetric weight transparency",
      "Multi-box & commercial enquiry support",
      "Direct office coordination until delivery",
    ],
    cta: "/contact",
    ctaLabel: "Discuss cargo requirements",
  },
];

function Brand() {
  const { catalog } = useOffice();
  return (
    <Link className="brand" to="/" aria-label={catalog.business.name}>
      {catalog.business.logo ? (
        <img src={catalog.business.logo} alt={catalog.business.name} />
      ) : (
        <>
          <Boxes size={32} /> {catalog.business.name}
        </>
      )}
    </Link>
  );
}

export function Layout() {
  const [open, set] = useState(false),
    {
      catalog: { business: b },
    } = useOffice();
  const hasTopbar = Boolean(b.phone || b.email || b.address || b.whatsapp);
  useEffect(() => {
    if (!open) return;
    const prevBody = document.body.style.overflow;
    const prevHtml = document.documentElement.style.overflow;
    document.body.style.overflow = "hidden";
    document.documentElement.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") set(false);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevBody;
      document.documentElement.style.overflow = prevHtml;
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);
  return (
    <div className={hasTopbar ? "public-site has-topbar" : "public-site"}>
      <header className="public-header">
        {hasTopbar && (
          <div className="top-contact-bar">
            <div className="top-contact-inner">
              <div className="top-contact-links">
                {b.phone && (
                  <a href={"tel:" + b.phone}>
                    <Phone size={13} /> {b.phone}
                  </a>
                )}
                {b.email && (
                  <a href={"mailto:" + b.email}>
                    <Mail size={13} /> {b.email}
                  </a>
                )}
              </div>
              <div className="top-contact-right">
                {b.address && (
                  <Link
                    className="top-contact-office"
                    to="/contact#office"
                    title={b.address}
                  >
                    <MapPin size={13} /> <span>Office</span>
                  </Link>
                )}
                {b.whatsapp && (
                  <a
                    className="top-contact-wa"
                    href={"https://wa.me/" + b.whatsapp}
                    target="_blank"
                    rel="noreferrer"
                  >
                    <MessageCircle size={13} /> WhatsApp
                  </a>
                )}
              </div>
            </div>
          </div>
        )}
        <div className="wrap nav">
          <Brand />
          <button
            type="button"
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
            aria-controls="public-navigation"
            className="mobile"
            onClick={() => set(!open)}
          >
            {open ? <X size={22} /> : <Menu size={22} />}
          </button>
          {open && (
            <div
              className="public-menu-backdrop"
              aria-hidden="true"
              onClick={() => set(false)}
            />
          )}
          <nav
            id="public-navigation"
            className={open ? "open" : ""}
            onClick={(e) => {
              if ((e.target as HTMLElement).closest("a")) set(false);
            }}
          >
            <div className="public-drawer-head">
              <Brand />
              <button
                type="button"
                className="public-drawer-close"
                aria-label="Close menu"
                onClick={() => set(false)}
              >
                <X size={22} />
              </button>
            </div>
            {[
              ["Services", "services"],
              ["Check ZIP/PIN", "zipcode"],
              ["Track shipment", "track"],
              ["About us", "about"],
              ["Contact", "contact"],
            ].map(([n, p]) => (
              <NavLink key={p} to={"/" + p}>
                {n}
              </NavLink>
            ))}
            <NavLink className="navbutton" to="/book">
              Book shipment <ArrowUpRight size={16} />
            </NavLink>
          </nav>
        </div>
      </header>
      <main>
        <Outlet />
      </main>
      <footer className="site-footer">
        <div className="footer-layout">
          <div className="footer-office">
            <Brand />
            <p className="footer-tagline">
              Domestic courier, international shipping, and cargo bookings
              handled with care.
            </p>
            {(b.phone || b.email || b.whatsapp) && (
              <div className="footer-contact-list">
                {b.phone && (
                  <a className="footer-contact-link" href={"tel:" + b.phone}>
                    <Phone size={15} /> <span>{b.phone}</span>
                  </a>
                )}
                {b.email && (
                  <a className="footer-contact-link" href={"mailto:" + b.email}>
                    <Mail size={15} /> <span>{b.email}</span>
                  </a>
                )}
                {b.whatsapp && (
                  <a
                    className="footer-contact-link"
                    href={"https://wa.me/" + b.whatsapp}
                    target="_blank"
                    rel="noreferrer"
                  >
                    <MessageCircle size={15} />{" "}
                    <span>WhatsApp: +{b.whatsapp}</span>
                  </a>
                )}
              </div>
            )}
          </div>
          <div className="footer-right">
            <div className="footer-columns">
              {Object.entries({
                "Shipping tools": [
                  ["Track a parcel", "track"],
                  ["Get a shipping quote", "quote"],
                  ["Check ZIP/PIN coverage", "zipcode"],
                  ["Book a shipment", "book"],
                ],
                "Our office": [
                  ["Courier services", "services"],
                  ["About us", "about"],
                  ["Contact the office", "contact"],
                  ["Common questions", "faq"],
                ],
                Policies: [
                  ["Shipping policy", "shipping"],
                  ["Privacy policy", "privacy"],
                  ["Terms and conditions", "terms"],
                ],
              }).map(([group, links]) => (
                <section key={group}>
                  <h2>{group}</h2>
                  <ul>
                    {links.map(([label, path]) => (
                      <li key={path}>
                        <Link to={"/" + path}>{label}</Link>
                      </li>
                    ))}
                  </ul>
                </section>
              ))}
            </div>
            {(b.address || b.hours) && (
              <div className="footer-info-strip">
                {b.address && (
                  <a
                    className="footer-info-item"
                    href={
                      "https://www.google.com/maps/search/?api=1&query=" +
                      encodeURIComponent(b.address)
                    }
                    target="_blank"
                    rel="noreferrer"
                  >
                    <MapPin size={15} />
                    <div>
                      <small>OFFICE</small>
                      <span>{b.address}</span>
                    </div>
                  </a>
                )}
                {b.hours && (
                  <div className="footer-info-item">
                    <Clock3 size={15} />
                    <div>
                      <small>HOURS</small>
                      <span>{b.hours}</span>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
        <div className="footer-base">
          <span>© {new Date().getFullYear()} {b.name}. All rights reserved.</span>
          <div className="footer-actions">
            <button
              onClick={() => {
                document
                  .querySelector<HTMLAnchorElement>(".public-header .brand")
                  ?.focus({ preventScroll: true });
                window.scrollTo({
                  top: 0,
                  behavior: matchMedia("(prefers-reduced-motion: reduce)")
                    .matches
                    ? "instant"
                    : "smooth",
                });
              }}
            >
              Back to top ↑
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}

function TrackInput() {
  const [v, set] = useState(""),
    nav = useNavigate();
  return (
    <form
      className="trackbox"
      onSubmit={(e) => {
        e.preventDefault();
        nav("/track?n=" + encodeURIComponent(v.trim()));
      }}
    >
      <Search />
      <input
        required
        aria-label="Tracking number"
        placeholder="Enter tracking number"
        value={v}
        onChange={(e) => set(e.target.value)}
      />
      <button>
        Track parcel <ArrowRight size={16} />
      </button>
    </form>
  );
}

function PageBanner({
  eyebrow,
  heading,
  subtitle,
  image,
  children,
}: {
  eyebrow: string;
  heading: string;
  subtitle?: string;
  image: string;
  children?: ReactNode;
}) {
  return (
    <section
      className="page-banner"
      style={{
        backgroundImage: `linear-gradient(95deg, rgba(16, 33, 62, 0.94) 0%, rgba(16, 33, 62, 0.80) 58%, rgba(16, 33, 62, 0.56) 100%), url(${image})`,
      }}
    >
      <div className="page-banner-inner">
        <div className="eyebrow">
          <span className="dot" /> {eyebrow}
        </div>
        <h1>{heading}</h1>
        {subtitle && <p>{subtitle}</p>}
        {children}
      </div>
    </section>
  );
}

function CardRail({
  heading,
  children,
}: {
  heading: string;
  children: ReactNode;
}) {
  const id = useId(),
    rail = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({ start: true, end: false });
  useEffect(() => {
    const el = rail.current;
    if (!el) return;
    function sync() {
      if (el)
        setEdges({
          start: el.scrollLeft < 2,
          end: el.scrollLeft + el.clientWidth >= el.scrollWidth - 2,
        });
    }
    const observer = new ResizeObserver(sync);
    observer.observe(el);
    el.addEventListener("scroll", sync, { passive: true });
    sync();
    return () => {
      observer.disconnect();
      el.removeEventListener("scroll", sync);
    };
  }, [children]);
  function move(direction: number) {
    const el = rail.current,
      card = el?.firstElementChild;
    if (el && card)
      el.scrollBy({
        left:
          direction *
          (card.getBoundingClientRect().width +
            parseFloat(getComputedStyle(el).columnGap)),
        behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
          ? "instant"
          : "smooth",
      });
  }
  return (
    <>
      <div className="rail-heading">
        <h2 id={id}>{heading}</h2>
        <div className="rail-controls">
          <button
            aria-label={"Previous: " + heading}
            aria-controls={id + "-cards"}
            disabled={edges.start}
            onClick={() => move(-1)}
          >
            <ChevronLeft />
          </button>
          <button
            aria-label={"Next: " + heading}
            aria-controls={id + "-cards"}
            disabled={edges.end}
            onClick={() => move(1)}
          >
            <ChevronRight />
          </button>
        </div>
      </div>
      <div
        id={id + "-cards"}
        ref={rail}
        className="cards card-rail"
        role="region"
        aria-labelledby={id}
        tabIndex={0}
      >
        {children}
      </div>
    </>
  );
}

function DivisionsGrid({
  cargoImage,
}: {
  cargoImage?: string;
} = {}) {
  return (
    <section className="divisions-section">
      <div className="wrap">
        <div className="eyebrow">WHAT WE MOVE</div>
        <h2 className="section-heading">
          Domestic courier, international shipping & cargo services.
        </h2>
        <p className="section-lead">
          Whether it is an urgent envelope across town, a family parcel going
          overseas, or boxed commercial cargo, our office matches your shipment
          with the right route and partner.
        </p>
        <div className="division-grid">
          {pillars.map((item, i) => {
            const Icon = item.icon;
            const img = i === 2 && cargoImage ? cargoImage : item.image;
            const alt =
              i === 2 && cargoImage
                ? "Courier crew loading boxed cargo shipments into a delivery van"
                : item.alt;
            return (
              <article className="division-card" key={item.title}>
                <div className="division-photo">
                  <img
                    src={img}
                    alt={alt}
                    loading="lazy"
                    width="960"
                    height="540"
                  />
                  <span>
                    <Icon size={16} /> {item.label}
                  </span>
                </div>
                <div className="division-body">
                  <h3>{item.title}</h3>
                  <p>{item.text}</p>
                  <ul>
                    {item.points.map((pt) => (
                      <li key={pt}>
                        <CheckCircle2 size={16} /> {pt}
                      </li>
                    ))}
                  </ul>
                  <Link className="division-link" to={item.cta}>
                    {item.ctaLabel} <ArrowRight size={16} />
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}

function WeightExplainer() {
  return (
    <section className="weight-band">
      <div className="wrap weight-grid">
        <div>
          <div className="eyebrow">TRANSPARENT PRICING</div>
          <h2>How we calculate chargeable weight</h2>
          <p>
            Courier partners price shipments using whichever is higher: the
            parcel’s actual scale weight or the space it occupies in transit
            (dimensional weight). Our quote calculator applies this rule
            automatically before you book.
          </p>
          <div className="actions">
            <Link className="button" to="/quote">
              Try the quote calculator <ArrowUpRight size={18} />
            </Link>
            <Link className="button secondary" to="/zipcode">
              Check destination ZIP/PIN
            </Link>
          </div>
        </div>
        <div className="formula-card">
          <div className="formula-row">
            <Scale size={22} />
            <div>
              <strong>Actual weight</strong>
              <span>Weighed on a digital scale after packing (in kg)</span>
            </div>
          </div>
          <div className="formula-divider">vs.</div>
          <div className="formula-row">
            <Box size={22} />
            <div>
              <strong>Dimensional weight</strong>
              <span>Length × Width × Height (cm) ÷ tariff divisor (e.g. 5000)</span>
            </div>
          </div>
          <div className="formula-result">
            <strong>Chargeable weight = higher value</strong>
            <span>Rounded up to the selected tariff’s billing increment.</span>
          </div>
        </div>
      </div>
    </section>
  );
}

function CtaBand({
  heading = "Ready to send your next parcel?",
  text = "Request a shipping quote online or submit a booking request and drop off your parcel at our counter.",
}: {
  heading?: string;
  text?: string;
}) {
  return (
    <section className="cta-band">
      <div className="wrap cta-band-inner">
        <div>
          <h2>{heading}</h2>
          <p>{text}</p>
        </div>
        <div className="actions">
          <Link className="button" to="/book">
            Book a shipment <ArrowUpRight size={18} />
          </Link>
          <Link className="button secondary" to="/contact">
            Contact our office
          </Link>
        </div>
      </div>
    </section>
  );
}

export function Services({ standalone = true }: { standalone?: boolean }) {
  const { catalog } = useOffice();
  if (!standalone) {
    return (
      <section className="wrap section">
        <div className="eyebrow">SHIPPING SERVICES</div>
        <CardRail heading="Choose your delivery service.">
          {catalog.services.map((s: Row, i: number) => {
            const Icon = [Truck, Box, PackageCheck, Globe2, Boxes, MapPin][
              i % 6
            ];
            return (
              <Link
                to={"/quote?service=" + s.id}
                className="service-tile clean rail-clean"
                key={s.id}
              >
                <div className="service-tile-top">
                  <span className="service-tile-badge">
                    <Icon size={20} />
                  </span>
                  <span className="service-tile-index">0{i + 1}</span>
                </div>
                <small>{getServiceHint(s.name)}</small>
                <h3>{s.name}</h3>
                <p>{s.description}</p>
                <span className="service-tile-link cta-inline">
                  Get a quote <ArrowUpRight size={15} />
                </span>
              </Link>
            );
          })}
        </CardRail>
      </section>
    );
  }
  return (
    <>
      <PageBanner
        eyebrow="COURIER & CARGO SERVICES"
        heading="Shipping options built around every parcel."
        subtitle="From urgent documents and domestic deliveries to international air courier and boxed cargo, compare available services and request a quote from our desk."
        image="/images/air-cargo.jpg"
      >
        <div className="actions banner-actions">
          <Link className="button" to="/quote">
            Request a quote <ArrowUpRight size={18} />
          </Link>
          <Link className="button secondary" to="/book">
            Book shipment <ArrowRight size={17} />
          </Link>
        </div>
      </PageBanner>
      <section className="wrap section">
        <div className="track-section-head">
          <div className="eyebrow">ALL AVAILABLE SERVICES</div>
          <h2>Choose the right service for your route</h2>
          <p className="section-lead">
            Select a service below to request a shipping quote or send a booking
            request to our office desk.
          </p>
        </div>
        <div className="service-grid">
          {catalog.services.map((s: Row, i: number) => {
            const Icon = [Truck, Box, PackageCheck, Globe2, Boxes, MapPin][
              i % 6
            ];
            return (
              <article className="service-tile clean" key={s.id}>
                <div className="service-tile-top">
                  <span className="service-tile-badge">
                    <Icon size={20} />
                  </span>
                  <span className="service-tile-index">0{i + 1}</span>
                </div>
                <small>{getServiceHint(s.name)}</small>
                <h3>{s.name}</h3>
                <p>{s.description}</p>
                <div className="service-tile-actions">
                  <Link className="button" to={"/quote?service=" + s.id}>
                    Get a quote <ArrowUpRight size={16} />
                  </Link>
                  <Link
                    className="service-tile-link"
                    to={"/book?service=" + s.id}
                  >
                    Book now <ArrowRight size={15} />
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      </section>
      <section className="divisions-section">
        <div className="wrap">
          <div className="track-section-head">
            <div className="eyebrow">CORE DIVISIONS</div>
            <h2>Domestic, international & cargo expertise</h2>
            <p className="section-lead">
              Every shipment is matched with the right handling, packaging
              advice, and contracted carrier network before dispatch.
            </p>
          </div>
          <div className="track-features service-features">
            {pillars.map((item, i) => {
              const Icon = item.icon;
              const img =
                i === 1
                  ? "/images/document-express.jpg"
                  : i === 2
                    ? "/terminal.jpg"
                    : "/images/parcel-office.jpg";
              return (
                <article
                  className={i % 2 === 1 ? "track-feature reverse" : "track-feature"}
                  key={item.title}
                >
                  <div className="track-feature-media">
                    <img src={img} alt={item.alt} loading="lazy" />
                  </div>
                  <div className="track-feature-copy">
                    <div className="eyebrow">
                      <Icon size={14} /> {item.label}
                    </div>
                    <h3>{item.title}</h3>
                    <p>{item.text}</p>
                    <ul className="feature-points">
                      {item.points.map((pt) => (
                        <li key={pt}>
                          <CheckCircle2 size={17} />
                          <span>{pt}</span>
                        </li>
                      ))}
                    </ul>
                    <div className="actions">
                      <Link className="button" to={item.cta}>
                        {item.ctaLabel} <ArrowRight size={16} />
                      </Link>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>
      <WeightExplainer />
      <CtaBand />
    </>
  );
}

export function Faq({ embedded = false }: { embedded?: boolean }) {
  const items = embedded ? faq.slice(0, 6) : faq;
  const list = (
    <section className="wrap section">
      <div className="faq-header">
        <div>
          <div className="eyebrow">HELP & ANSWERS</div>
          <h2>Frequently asked questions</h2>
          <p className="section-lead">
            Clear answers about quotes, weight calculation, tracking numbers,
            documentation, and drop-off preparation.
          </p>
        </div>
        {embedded && (
          <Link className="button secondary" to="/faq">
            View all FAQs <ArrowRight size={16} />
          </Link>
        )}
      </div>
      <div className="faq-list">
        {items.map(([q, a]) => (
          <details key={q}>
            <summary>{q}</summary>
            <p>{a}</p>
          </details>
        ))}
      </div>
    </section>
  );
  if (embedded) return list;
  return (
    <>
      <PageBanner
        eyebrow="SUPPORT CENTER"
        heading="Answers before you ship."
        subtitle="Everything you need to know about booking, packaging, customs preparation, payment receipts, and live shipment tracking."
        image="/images/parcel-service.jpg"
      />
      {list}
      <CtaBand
        heading="Still have a question about your parcel?"
        text="Share your destination, box dimensions, and contents — our office team will guide you on the right option."
      />
    </>
  );
}

export function Home() {
  const { catalog } = useOffice();
  return (
    <>
      <section className="herobg">
        <div className="hero wrap">
          <div>
            <div className="eyebrow">
              <span className="dot" /> DOMESTIC · INTERNATIONAL · CARGO
            </div>
            <h1>
              Local care.
              <br />
              <em>Global reach.</em>
            </h1>
            <p>
              From urgent documents and everyday parcels to international air
              shipments and cargo, book with {catalog.business.name} and follow
              every milestone from counter drop-off to delivery.
            </p>
            <div className="actions">
              <Link className="button" to="/quote">
                Get a quote <ArrowUpRight size={18} />
              </Link>
              <Link className="button secondary" to="/book">
                Book shipment <ArrowRight size={17} />
              </Link>
            </div>
          </div>
          <figure>
            <img
              width="1400"
              height="933"
              fetchPriority="high"
              src="/terminal.jpg"
              alt="Shipping containers at a freight terminal"
            />
            <figcaption>
              <Globe2 size={19} /> WORLDWIDE COURIER & CARGO
            </figcaption>
          </figure>
        </div>
      </section>
      <div className="wrap trackstrip">
        <div>
          <span className="eyebrow">SHIPMENT TRACKING</span>
          <h2>Where’s my parcel?</h2>
        </div>
        <TrackInput />
      </div>
      <section className="trust-strip">
        <div className="wrap trust-grid">
          {[
            [
              Globe2,
              "Domestic & global routes",
              "Cities across India and major international destinations",
            ],
            [
              Scale,
              "Counter-verified pricing",
              "Clear actual vs. volumetric weight breakdown before dispatch",
            ],
            [
              ShieldCheck,
              "Partner AWB tracking",
              "Internal updates plus direct links to official carrier portals",
            ],
            [
              Receipt,
              "Instant PDF receipts",
              "Cash, UPI, Card & bank transfer with balance records",
            ],
          ].map(([IconComp, heading, desc]) => {
            const I = IconComp as typeof Globe2;
            return (
              <div className="trust-item" key={String(heading)}>
                <span className="trust-icon">
                  <I size={20} />
                </span>
                <div>
                  <strong>{String(heading)}</strong>
                  <span>{String(desc)}</span>
                </div>
              </div>
            );
          })}
        </div>
      </section>
      <Services standalone={false} />
      <DivisionsGrid cargoImage="/images/parcel-service.jpg" />
      <section className="tint">
        <div className="wrap section">
          <div className="track-section-head">
            <div className="eyebrow">SIMPLE PROCESS</div>
            <h2>How it works</h2>
            <p className="section-lead">
              From online quote to final handover, every step is clear and
              verified by our local counter team.
            </p>
          </div>
          <ol className="journey-timeline three-step">
            {[
              [
                FileText,
                "Request a booking",
                "Check ZIP/PIN coverage, estimate the rate with our calculator, and submit your details online or walk in.",
              ],
              [
                Scale,
                "Verify at the counter",
                "Our team checks the contents, measures and weighs the packed parcel, confirms the price, and issues a PDF receipt.",
              ],
              [
                Globe2,
                "Follow your shipment",
                "Track verified office updates using your internal tracking number, plus open the carrier portal once the AWB is assigned.",
              ],
            ].map(([IconComp, h, p], i) => {
              const I = IconComp as typeof FileText;
              return (
                <li className="journey-step" key={String(h)}>
                  <div className="journey-node">
                    <span>0{i + 1}</span>
                  </div>
                  <div className="journey-card">
                    <span className="journey-icon">
                      <I size={19} />
                    </span>
                    <h3>{String(h)}</h3>
                    <p>{String(p)}</p>
                  </div>
                </li>
              );
            })}
          </ol>
        </div>
      </section>
      <section className="wrap section">
        <article className="track-feature">
          <div className="track-feature-media">
            <img
              src="/images/document-express.jpg"
              alt="Sealed express boxes and document envelopes ready for dispatch"
              loading="lazy"
            />
          </div>
          <div className="track-feature-copy">
            <div className="eyebrow">WHY {catalog.business.name.toUpperCase()}</div>
            <h3>Personal counter care backed by trusted partners</h3>
            <p>
              Transparent estimates, careful counter verification, reliable
              carrier handover, and a responsive local team you can talk to at
              every step of the journey.
            </p>
            <div className="home-partner-row">
              <span className="partner-label">
                <Globe2 size={15} /> Courier partners
              </span>
              <p>
                {catalog.partners.map((p: Row) => p.name).join(" · ") ||
                  "Contact the office to check available partners for your route."}
              </p>
            </div>
            <div className="actions">
              <Link className="button" to="/about">
                Learn more about us <ArrowRight size={16} />
              </Link>
              <Link className="button secondary" to="/contact">
                Talk to our office
              </Link>
            </div>
          </div>
        </article>
      </section>
      <section className="shipping-guide">
        <div className="guide-intro">
          <h2>Before you bring your parcel</h2>
          <p>
            A few simple details help our counter team check the route, confirm
            acceptance, and dispatch your shipment faster.
          </p>
          <Link to="/zipcode">
            Check your destination <ArrowRight size={17} />
          </Link>
        </div>
        <div className="guide-list">
          <article>
            <Box />
            <div>
              <h3>Measure the packed box</h3>
              <p>
                Measure the outside length, width and height in centimetres.
                Weigh the parcel with its packaging, then enter all four
                measurements in the <Link to="/quote">quote request form</Link>
                .
              </p>
            </div>
          </article>
          <article>
            <MapPin />
            <div>
              <h3>Bring both addresses</h3>
              <p>
                Include the sender’s and recipient’s phone numbers, postal codes
                and any flat or unit numbers. For international delivery,
                include the destination country.
              </p>
            </div>
          </article>
          <article>
            <Globe2 />
            <div>
              <h3>Check the contents before sealing</h3>
              <p>
                List what is inside. For international parcels or items with
                batteries or liquids, <Link to="/contact">ask the office</Link>{" "}
                about acceptance and paperwork before packing.
              </p>
            </div>
          </article>
        </div>
      </section>
      <section className="wrap section">
        <div className="prep-grid">
          <article className="prep-card good">
            <div className="prep-title">
              <CheckCircle2 size={22} />
              <h3>Tips for safe packing</h3>
            </div>
            <ul>
              <li>Choose a sturdy corrugated box with minimal empty space.</li>
              <li>Wrap fragile items individually with bubble wrap or foam.</li>
              <li>Tape all seams in an H-pattern and remove old labels.</li>
              <li>Keep a copy of the receiver address inside the box.</li>
            </ul>
          </article>
          <article className="prep-card warn">
            <div className="prep-title">
              <AlertTriangle size={22} />
              <h3>Items requiring prior approval</h3>
            </div>
            <ul>
              <li>Liquids, creams, oils, and fragile glass containers.</li>
              <li>Electronics containing lithium batteries or magnets.</li>
              <li>Medicines, supplements, and perishable food items.</li>
              <li>High-value items, jewellery, or restricted documents.</li>
            </ul>
          </article>
        </div>
      </section>
      <Faq embedded />
      <Contact />
    </>
  );
}

export function Track() {
  const [params] = useSearchParams();
  const lookup = useLocation();
  return (
    <>
      <PageBanner
        eyebrow="SHIPMENT TRACKING"
        heading="Track your parcel."
        subtitle="Enter the internal tracking number issued at booking confirmation to view verified route checkpoints and official carrier AWB details."
        image="/images/document-express.jpg"
      >
        <div className="banner-track">
          <TrackInput />
        </div>
      </PageBanner>
      <div className="wrap section">
        {params.get("n") && <Result key={lookup.key} n={params.get("n")!} />}
        <div className="track-stages">
          <div className="track-section-head">
            <div className="eyebrow">MILESTONE GUIDE</div>
            <h2>How your shipment travels</h2>
            <p className="section-lead">
              Every confirmed parcel moves through five clear stages — check
              your tracking timeline above for the latest verified update.
            </p>
          </div>
          <ol className="journey-timeline">
            {[
              [Box, "Booked", "Parcel verified & tracking number issued"],
              [PackageCheck, "Dispatched", "Handed over to the courier partner"],
              [Plane, "In transit", "Moving across hub, road, or air network"],
              [Truck, "Out for delivery", "With the local delivery agent"],
              [CheckCircle2, "Delivered", "Handed over at destination address"],
            ].map(([IconComp, label, desc], i) => {
              const I = IconComp as typeof Box;
              return (
                <li className="journey-step" key={String(label)}>
                  <div className="journey-node">
                    <span>0{i + 1}</span>
                  </div>
                  <div className="journey-card">
                    <span className="journey-icon">
                      <I size={19} />
                    </span>
                    <h3>{String(label)}</h3>
                    <p>{String(desc)}</p>
                  </div>
                </li>
              );
            })}
          </ol>
        </div>
        <div className="track-features">
          <article className="track-feature">
            <div className="track-feature-media">
              <img
                src="/images/air-cargo.jpg"
                alt="International cargo plane loading freight shipments at sunset"
                loading="lazy"
              />
            </div>
            <div className="track-feature-copy">
              <div className="eyebrow">DUAL TRACKING</div>
              <h3>Tracking number vs. partner AWB</h3>
              <p>
                Follow every milestone on one page from our counter to final
                handover, with direct access to the carrier portal once
                dispatched.
              </p>
              <ul className="feature-points">
                <li>
                  <CheckCircle2 size={17} />
                  <span>
                    <strong>Internal tracking number:</strong> Issued when our
                    office confirms your parcel. Use it right here for verified
                    office updates.
                  </span>
                </li>
                <li>
                  <CheckCircle2 size={17} />
                  <span>
                    <strong>Partner AWB number:</strong> Added after dispatch
                    with an official link to track live scans on the carrier’s
                    website.
                  </span>
                </li>
              </ul>
            </div>
          </article>
          <article className="track-feature reverse">
            <div className="track-feature-media">
              <img
                src="/images/parcel-service.jpg"
                alt="Courier delivery staff unloading parcel boxes from a delivery van"
                loading="lazy"
              />
            </div>
            <div className="track-feature-copy">
              <div className="eyebrow">LOCAL SUPPORT</div>
              <h3>Need help with a shipment?</h3>
              <p>
                If your tracking number isn’t found yet or a delivery looks
                delayed, our local office desk can check directly with the
                courier partner for you.
              </p>
              <ul className="feature-points">
                <li>
                  <FileText size={17} />
                  <span>Keep your PDF receipt or request reference ready.</span>
                </li>
                <li>
                  <Headphones size={17} />
                  <span>
                    We verify scan history and coordinate re-delivery attempts.
                  </span>
                </li>
              </ul>
              <div className="actions">
                <Link className="button" to="/contact">
                  Contact the office <ArrowRight size={17} />
                </Link>
                <Link className="button secondary" to="/faq">
                  Read tracking FAQs
                </Link>
              </div>
            </div>
          </article>
        </div>
      </div>
      <CtaBand
        heading="Ready to send another parcel?"
        text="Get an instant shipping estimate or submit a booking request online — we will verify and dispatch from our office."
      />
    </>
  );
}

function Result({ n }: { n: string }) {
  const [s, set] = useState<Row | null>(null),
    [err, fail] = useState("");
  useEffect(() => {
    let live = true;
    api("track", "POST", { tracking: n })
      .then((r) => live && set(r))
      .catch((e) => live && fail(e.message));
    return () => {
      live = false;
    };
  }, [n]);
  const lastLocation = s?.events.findLast((event: Row) => event.location);
  return err ? (
    <Feedback error={err} />
  ) : !s ? (
    <p>Looking up shipment…</p>
  ) : (
    <section className="panel track-result-panel">
      <small>{s.tracking}</small>
      <h2>{title(s.status)}</h2>
      {lastLocation && (
        <div className="estimate">
          <h3>Last reported location</h3>
          <strong>{lastLocation.location}</strong>
          <p>Reported {date(lastLocation.createdAt)}</p>
        </div>
      )}
      <p>
        {s.origin} → {s.destination} · {s.service}
      </p>
      <p>
        Booked {date(s.bookingDate)} · Estimated delivery{" "}
        {s.eta ? date(s.eta) : "pending"}
      </p>
      {s.partner && (
        <p>
          {s.partner} · AWB {s.awb} ·{" "}
          <a href={s.trackingUrl} target="_blank" rel="noreferrer">
            Official tracking ↗
          </a>
        </p>
      )}
      <h3>Tracking timeline</h3>
      {s.events.map((e: Row, i: number) => (
        <details key={i} open={i === s.events.length - 1}>
          <summary>
            {title(e.status)} · {date(e.createdAt)}
          </summary>
          <p>{e.location || "Location unavailable"}</p>
          {e.description && <p>{e.description}</p>}
        </details>
      ))}
    </section>
  );
}

export function Contact() {
  const {
      catalog: { business: b },
      notify,
    } = useOffice(),
    [p, set] = useState<Row>({}),
    a = useAction();
  const hasDirectContact = Boolean(
    b.phone || b.email || b.address || b.whatsapp,
  );
  return (
    <section className="contact-section">
      <div className="contact-layout">
        <div className="contact-copy">
          <div className="eyebrow">
            <span className="dot" /> HERE WHEN YOU NEED US
          </div>
          <h2>
            Let’s get your
            <br />
            <em>parcel moving.</em>
          </h2>
          <p>
            Questions about a delivery, a bulk quote, international paperwork,
            or what you can send? Talk to our local team.
          </p>
          <div className="contact-details">
            {b.phone && (
              <a className="contact-detail" href={"tel:" + b.phone}>
                <span className="contact-icon">
                  <Phone />
                </span>
                <span>
                  <small>CALL OUR OFFICE</small>
                  <strong>{b.phone}</strong>
                </span>
                <ExternalLink />
              </a>
            )}
            {b.email && (
              <a className="contact-detail" href={"mailto:" + b.email}>
                <span className="contact-icon">
                  <Mail />
                </span>
                <span>
                  <small>EMAIL US</small>
                  <strong>{b.email}</strong>
                </span>
                <ExternalLink />
              </a>
            )}
            {b.address && (
              <a
                id="office"
                className="contact-detail"
                href={
                  "https://www.google.com/maps/search/?api=1&query=" +
                  encodeURIComponent(b.address)
                }
                target="_blank"
                rel="noreferrer"
              >
                <span className="contact-icon">
                  <MapPin />
                </span>
                <span>
                  <small>FIND OUR OFFICE</small>
                  <strong>{b.address}</strong>
                </span>
                <ExternalLink />
              </a>
            )}
            {!hasDirectContact && (
              <div className="contact-detail">
                <span className="contact-icon">
                  <MessageCircle />
                </span>
                <span>
                  <small>ENQUIRY DESK</small>
                  <strong>
                    Use the form beside this message for fast callbacks and
                    route quotes
                  </strong>
                </span>
              </div>
            )}
            <div className="contact-detail">
              <span className="contact-icon">
                <Clock3 />
              </span>
              <span>
                <small>OFFICE HOURS</small>
                <strong>
                  {b.hours || "Contact us for today’s opening hours"}
                </strong>
              </span>
            </div>
          </div>
          {b.whatsapp && (
            <a
              className="contact-whatsapp"
              href={"https://wa.me/" + b.whatsapp}
              target="_blank"
              rel="noreferrer"
            >
              <MessageCircle /> Chat with us on WhatsApp <ArrowUpRight />
            </a>
          )}
        </div>
        <form
          className="contact-form"
          onSubmit={(e) => {
            e.preventDefault();
            a.run(async () => {
              await api("enquiries", "POST", p);
              set({});
              notify("Enquiry received");
            });
          }}
        >
          <span className="eyebrow">SEND A MESSAGE</span>
          <h3>How can we help?</h3>
          <p>
            Share your route, parcel weight, or tracking question and our team
            will get back to you.
          </p>
          <div className="contact-fields">
            {[
              ["name", "Your name", "text"],
              ["contact", "Phone or email", "text"],
              ["message", "Tell us about your enquiry", "textarea"],
            ].map(([n, l, type]) => (
              <Field
                key={n}
                name={n}
                label={l}
                type={type}
                value={p[n]}
                change={(n, v) => set({ ...p, [n]: v })}
              />
            ))}
          </div>
          <Feedback error={a.error} />
          <button className="contact-submit" disabled={a.busy}>
            {a.busy ? "Sending…" : "Send enquiry"} <ArrowRight />
          </button>
          <small className="privacy-note">
            <ShieldCheck size={15} />
            <span>Your message is sent securely to our office team.</span>
          </small>
        </form>
      </div>
    </section>
  );
}

export function FormPage({ mode }: { mode: string }) {
  const [p] = useSearchParams();
  const isQuote = mode === "quote";
  return (
    <>
      <PageBanner
        eyebrow={isQuote ? "QUOTE REQUEST" : "ONLINE BOOKING REQUEST"}
        heading={
          isQuote ? "Request a shipping quote." : "Book a shipment."
        }
        subtitle={
          isQuote
            ? "Tell us your route, parcel weight, and box dimensions. Our office team will review the details and reply with a tailored shipping rate."
            : "Submit your route, contact details, and parcel measurements online. Our counter team will verify the box, confirm the price, and issue your tracking number."
        }
        image={isQuote ? "/images/air-cargo.jpg" : "/images/parcel-office.jpg"}
      />
      <section className="wrap section form-page-layout">
        <div className="form-page-main">
          <Booking mode={mode} initial={{ serviceId: p.get("service") || "" }} />
          <div className="aside-card form-helpful-bar">
            <h4>Helpful links before you send</h4>
            <div className="helpful-bar-links">
              <Link to="/zipcode">
                <MapPin size={16} /> Check ZIP/PIN availability <ArrowRight size={15} />
              </Link>
              <Link to="/shipping">
                <FileText size={16} /> Weight & shipping policy <ArrowRight size={15} />
              </Link>
              <Link to="/contact">
                <Headphones size={16} /> Contact the office <ArrowRight size={15} />
              </Link>
            </div>
          </div>
        </div>
        <aside className="form-page-aside">
          <div className="aside-card aside-card-fill">
            <div className="aside-photo">
              <img
                src="/images/document-express.jpg"
                alt="Packed courier boxes and envelopes ready for dispatch"
                loading="lazy"
              />
            </div>
            <div className="aside-body">
              <div className="eyebrow">
                {isQuote ? "HOW QUOTING WORKS" : "WHAT HAPPENS NEXT"}
              </div>
              <h3>
                {isQuote
                  ? "Tailored to your route & parcel"
                  : "Three quick steps to dispatch"}
              </h3>
              <ul className="feature-points">
                {(isQuote
                  ? [
                      "Our team checks actual vs. dimensional weight (L × W × H cm).",
                      "We compare available courier partners for your destination.",
                      "You receive a clear rate directly from our office before dispatch.",
                    ]
                  : [
                      "Your request receives a reference number for office review.",
                      "Our staff weigh and check the parcel, confirm charges, and issue a PDF receipt.",
                      "Track every milestone online using your internal tracking ID and partner AWB.",
                    ]
                ).map((text) => (
                  <li key={text}>
                    <CheckCircle2 size={16} />
                    <span>{text}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </aside>
      </section>
      <CtaBand
        heading="Prefer to drop off in person?"
        text="Bring your unsealed parcel and both addresses to our office — our team will help pack, weigh, and dispatch it."
      />
    </>
  );
}

export function Info({ page }: { page: string }) {
  const { catalog } = useOffice();
  const b = catalog.business;

  if (page === "about") {
    return (
      <>
        <PageBanner
          eyebrow="ABOUT FLYGLOBALEXPRESS"
          heading="Personal counter service backed by global reach."
          subtitle={
            b.name +
            " connects individuals and businesses to dependable domestic courier, international air shipping, and cargo services with clear pricing and honest updates."
          }
          image="/images/parcel-service.jpg"
        />
        <section className="wrap section about-intro">
          <div>
            <div className="eyebrow">OUR STORY & APPROACH</div>
            <h2 className="section-heading">
              Straightforward shipping, handled by people who check every box.
            </h2>
            <p>
              Shipping a parcel shouldn’t mean guessing rates or chasing silent
              tracking links. At {b.name}, every walk-in parcel and online
              booking request is reviewed directly by our office staff before
              dispatch.
            </p>
            <p>
              We verify weight and dimensions accurately, advise on packing and
              international acceptance rules, match the route to a contracted
              courier partner, and stay reachable until your parcel arrives.
            </p>
            <div className="actions about-actions">
              <Link className="button" to="/services">
                Explore services <ArrowRight size={17} />
              </Link>
              <Link className="button secondary" to="/contact">
                Talk to our office
              </Link>
            </div>
          </div>
          <figure className="about-photo">
            <img
              src="/images/document-express.jpg"
              alt="Neatly packed express parcels and document envelopes"
              loading="lazy"
            />
          </figure>
        </section>
        <DivisionsGrid />
        <section className="tint">
          <div className="wrap section">
            <div className="eyebrow">HOW WE WORK</div>
            <h2 className="section-heading">
              Four commitments on every shipment
            </h2>
            <div className="commitment-grid">
              {[
                [
                  Scale,
                  "Honest weighing & pricing",
                  "Actual and dimensional weight are checked transparently so your confirmed charge matches your receipt.",
                ],
                [
                  ShieldCheck,
                  "Partner network flexibility",
                  "We assign each shipment to a contracted courier partner suited to the destination, speed, and parcel type.",
                ],
                [
                  Receipt,
                  "Clear billing & snapshots",
                  "Every payment produces a printable PDF receipt showing total price, amount paid, and any remaining balance.",
                ],
                [
                  Headphones,
                  "Local accountability",
                  "Speak directly with our desk for quote clarifications, customs prep, tracking checkpoints, or delivery follow-ups.",
                ],
              ].map(([IconComp, heading, desc]) => {
                const I = IconComp as typeof Scale;
                return (
                  <article key={String(heading)}>
                    <I size={22} />
                    <h3>{String(heading)}</h3>
                    <p>{String(desc)}</p>
                  </article>
                );
              })}
            </div>
          </div>
        </section>
        <section className="wrap section">
          <div className="partners-showcase">
            <div className="partners-copy">
              <div className="eyebrow">DELIVERY NETWORK</div>
              <h2>Contracted courier partners</h2>
              <p>
                Once your shipment is dispatched from our office, we share the
                assigned partner name, AWB number, and official carrier tracking
                portal directly on your tracking page.
              </p>
              <Link className="story-link" to="/zipcode">
                Check destination ZIP/PIN coverage <ArrowRight size={16} />
              </Link>
            </div>
            <div className="partners-grid">
              {catalog.partners.length ? (
                catalog.partners.map((p: Row) => (
                  <article className="partner-card" key={p.id}>
                    <span className="partner-card-icon">
                      <Globe2 size={20} />
                    </span>
                    <div>
                      <strong>{p.name}</strong>
                      <span>
                        Official AWB & tracking link provided after dispatch
                      </span>
                    </div>
                  </article>
                ))
              ) : (
                <article className="partner-card">
                  <span className="partner-card-icon">
                    <Globe2 size={20} />
                  </span>
                  <div>
                    <strong>Route-matched carriers</strong>
                    <span>
                      Contact the office for active partners on your route
                    </span>
                  </div>
                </article>
              )}
              <div className="partner-badges">
                <span>
                  <Truck size={14} /> Domestic network
                </span>
                <span>
                  <Plane size={14} /> International air routes
                </span>
                <span>
                  <ShieldCheck size={14} /> Verified handover
                </span>
              </div>
            </div>
          </div>
        </section>
        <CtaBand />
      </>
    );
  }

  const meta: Record<
    string,
    {
      title: string;
      eyebrow: string;
      subtitle: string;
      image: string;
      sections: [string, string][];
    }
  > = {
    privacy: {
      title: "Privacy policy",
      eyebrow: "DATA & PRIVACY",
      subtitle:
        "How " +
        b.name +
        " handles booking records, contact details, and public shipment tracking visibility.",
      image: "/images/parcel-office.jpg",
      sections: [
        [
          "1. Information we collect",
          "When you request a quote, submit a booking, or send an enquiry, we collect sender and receiver names, phone numbers, delivery addresses, postal codes, parcel measurements, and contents descriptions.",
        ],
        [
          "2. How we use booking information",
          "Our office uses this information to prepare shipping quotes, verify parcel acceptance, issue payment receipts, record delivery updates, and respond to your enquiries.",
        ],
        [
          "3. Sharing with courier partners",
          "Relevant recipient, address, phone, and customs declaration details are shared strictly with the assigned courier partner needed to transport and deliver your shipment.",
        ],
        [
          "4. Public tracking page visibility",
          "Anyone with your internal tracking number can view the route cities, service type, booking date, estimated delivery date, approved public location checkpoints, and assigned carrier AWB reference. Full street addresses and phone numbers are not displayed publicly.",
        ],
        [
          "5. Records & corrections",
          "Booking details and issued payment receipts are preserved for accounting and delivery history. Contact our office if you need to update contact details or review information submitted with your booking.",
        ],
      ],
    },
    terms: {
      title: "Terms and conditions",
      eyebrow: "SERVICE TERMS",
      subtitle:
        "Key responsibilities for customers and the office when requesting quotes, booking parcels, and dispatching shipments.",
      image: "/images/parcel-service.jpg",
      sections: [
        [
          "1. Booking review & acceptance",
          "Submitting an online booking request begins a review process and does not guarantee immediate dispatch. Acceptance is confirmed once the office verifies the contents, packed dimensions, weight, destination serviceability, and applicable charge.",
        ],
        [
          "2. Accurate declarations & addresses",
          "Customers are responsible for providing complete, accurate sender and recipient addresses, active phone numbers, postal codes, and truthful contents declarations. Incorrect information may cause delays, return charges, or customs holds.",
        ],
        [
          "3. Restricted & prohibited items",
          "Hazardous materials, illegal items, undeclared batteries, flammable liquids, and prohibited goods are not accepted. Ask the office about carrier restrictions and documentation before packing or sealing your shipment.",
        ],
        [
          "4. Packaging responsibility",
          "Items must be securely packed to withstand standard automated sorting and multi-leg transport. Fragile, liquid, or high-value shipments should be disclosed to the counter team before dispatch.",
        ],
        [
          "5. Payments, cancellations & returns",
          "Confirmed charges must be paid via accepted office methods (Cash, UPI, Card, or Bank Transfer). Any partial payment leaves a recorded balance. Cancellations, returns, and any applicable reimbursements are handled directly through the office according to carrier dispatch status.",
        ],
      ],
    },
    shipping: {
      title: "Shipping policy",
      eyebrow: "DISPATCH & DELIVERY",
      subtitle:
        "Clear guidelines on quotes, volumetric weight, transit times, customs clearance, and delivery tracking.",
      image: "/images/air-cargo.jpg",
      sections: [
        [
          "1. Online estimates vs. confirmed charges",
          "Quotes generated on the website are estimates based on the details entered. Once the parcel is packed, weighed, and measured at our office, the verified weight and dimensions determine the final confirmed price.",
        ],
        [
          "2. Chargeable weight calculation",
          "We compare actual scale weight with dimensional weight (Length × Width × Height in cm divided by the tariff divisor, typically 5000). The higher value is rounded up to the tariff’s billing increment.",
        ],
        [
          "3. Transit times & estimated delivery",
          "Estimated delivery dates shown on tracking pages are indicative and depend on destination postal codes, carrier network routing, weather, public holidays, and customs clearance for international parcels.",
        ],
        [
          "4. International customs & duties",
          "Cross-border shipments may require KYC documents, commercial invoices, or contents lists and may be inspected by destination customs authorities. Import duties, taxes, or clearance fees, where applicable, are governed by the destination country and carrier terms.",
        ],
        [
          "5. Tracking & delivery issues",
          "Track your parcel using the internal tracking number issued at confirmation. Once dispatched, use the partner AWB link for carrier scans. Please contact our office promptly if a delivery attempt fails or a parcel appears delayed.",
        ],
      ],
    },
  };

  const doc = meta[page];
  return (
    <>
      <PageBanner
        eyebrow={doc.eyebrow}
        heading={doc.title}
        subtitle={doc.subtitle}
        image={doc.image}
      />
      <article className="wrap narrow section policy-article">
        {doc.sections.map(([h, p]) => (
          <section className="policy-card" key={h}>
            <h3>{h}</h3>
            <p>{p}</p>
          </section>
        ))}
        <div className="policy-footer">
          <p>
            Questions about this policy or a specific shipment? Our office team
            is happy to clarify before you ship.
          </p>
          <Link className="button" to="/contact">
            Contact the office <ArrowRight size={17} />
          </Link>
        </div>
      </article>
    </>
  );
}
