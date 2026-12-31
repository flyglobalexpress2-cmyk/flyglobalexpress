import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { faq } from "./Public";
import { isAdminHost, type Row } from "./shared";

const SITE_URL = "https://flyglobalexpress.com";
const DEFAULT_IMAGE = `${SITE_URL}/images/air-cargo.jpg`;

const ADMIN_TAB_LABELS: Record<string, string> = {
  overview: "Overview",
  bookings: "Bookings",
  shipments: "Shipments",
  customers: "Customers",
  enquiries: "Enquiries",
  partners: "Courier Partners",
  coverage: "Serviceable ZIPs",
  settings: "Settings",
};

interface PageMeta {
  title: string;
  description: string;
  image?: string;
  label: string;
}

function getPageMeta(pathname: string, brand: string): PageMeta | null {
  switch (pathname) {
    case "/":
      return {
        label: "Home",
        title: `${brand} — Domestic & International Courier Services`,
        description: `Book domestic and international courier shipments, check serviceable ZIP/PIN codes, request shipping quotes, and track parcels online with ${brand}.`,
        image: `${SITE_URL}/images/air-cargo.jpg`,
      };
    case "/services":
      return {
        label: "Services",
        title: `Courier & Cargo Services | ${brand}`,
        description: `Compare domestic courier, international air shipping, express delivery, document delivery, and parcel cargo services offered by ${brand}.`,
        image: `${SITE_URL}/images/air-cargo.jpg`,
      };
    case "/quote":
      return {
        label: "Request a Quote",
        title: `Request a Shipping Quote | ${brand}`,
        description: `Submit your route, parcel weight, and box dimensions (with automatic volumetric weight calculation) to receive a shipping quote from ${brand}.`,
        image: `${SITE_URL}/images/air-cargo.jpg`,
      };
    case "/book":
      return {
        label: "Book a Shipment",
        title: `Book a Shipment Online | ${brand}`,
        description: `Schedule a domestic or international parcel booking online with ${brand}. Submit route, contact, and package details for fast counter verification.`,
        image: `${SITE_URL}/images/parcel-office.jpg`,
      };
    case "/track":
      return {
        label: "Track Shipment",
        title: `Track Your Shipment | ${brand}`,
        description: `Enter your ${brand} tracking number to view verified status updates, location checkpoints, estimated delivery, and partner AWB tracking links.`,
        image: `${SITE_URL}/images/parcel-service.jpg`,
      };
    case "/zipcode":
      return {
        label: "Check ZIP/PIN",
        title: `Check Serviceable ZIP & PIN Codes | ${brand}`,
        description: `Verify whether ${brand} supports courier delivery to your destination ZIP or PIN code for domestic and international shipments.`,
        image: `${SITE_URL}/images/parcel-office.jpg`,
      };
    case "/faq":
      return {
        label: "FAQ",
        title: `Frequently Asked Questions | ${brand}`,
        description: `Answers to common questions about tracking numbers, volumetric weight, booking, payment methods, restricted items, and international customs at ${brand}.`,
        image: `${SITE_URL}/images/document-express.jpg`,
      };
    case "/contact":
      return {
        label: "Contact",
        title: `Contact ${brand} Office`,
        description: `Get in touch with ${brand} for shipping quotes, international documentation, tracking help, or drop-off directions.`,
        image: `${SITE_URL}/images/parcel-office.jpg`,
      };
    case "/about":
      return {
        label: "About Us",
        title: `About ${brand} — Courier & Cargo Desk`,
        description: `Learn how ${brand} connects individuals and businesses to reliable domestic courier, international air shipping, and cargo partners.`,
        image: `${SITE_URL}/images/parcel-service.jpg`,
      };
    case "/shipping":
      return {
        label: "Shipping Policy",
        title: `Shipping & Weight Policy | ${brand}`,
        description: `Read ${brand} guidelines on volumetric weight calculation, packaging standards, transit times, customs clearance, and delivery tracking.`,
        image: `${SITE_URL}/images/document-express.jpg`,
      };
    case "/privacy":
      return {
        label: "Privacy Policy",
        title: `Privacy Policy | ${brand}`,
        description: `How ${brand} collects, uses, and protects sender, receiver, and shipment tracking information.`,
      };
    case "/terms":
      return {
        label: "Terms & Conditions",
        title: `Terms & Conditions | ${brand}`,
        description: `Terms of service for requesting quotes, booking parcels, restricted items, and dispatching shipments through ${brand}.`,
      };
    default:
      return null;
  }
}

function setMeta(
  selector: string,
  attrs: Record<string, string>,
  content: string,
) {
  let el = document.head.querySelector<HTMLMetaElement>(selector);
  if (!el) {
    el = document.createElement("meta");
    for (const [k, v] of Object.entries(attrs)) {
      el.setAttribute(k, v);
    }
    document.head.appendChild(el);
  }
  el.setAttribute("content", content);
}

function setCanonical(href: string | null) {
  let el = document.head.querySelector<HTMLLinkElement>(
    'link[rel="canonical"]',
  );
  if (!href) {
    el?.remove();
    return;
  }
  if (!el) {
    el = document.createElement("link");
    el.setAttribute("rel", "canonical");
    document.head.appendChild(el);
  }
  el.setAttribute("href", href);
}

function setJsonLd(data: unknown | null) {
  const id = "fge-jsonld";
  const existing = document.getElementById(id);
  if (!data) {
    existing?.remove();
    return;
  }
  const script =
    (existing as HTMLScriptElement | null) || document.createElement("script");
  script.id = id;
  script.type = "application/ld+json";
  script.textContent = JSON.stringify(data);
  if (!existing) document.head.appendChild(script);
}

export function Seo({
  catalog,
  session,
}: {
  catalog: Row | null;
  session: Row | null;
}) {
  const { pathname } = useLocation();
  const b: Row = catalog?.business || {};
  const brand = b.name || "FlyGlobalExpress";
  const services: Row[] = catalog?.services || [];

  useEffect(() => {
    const cleanPath =
      pathname.length > 1 ? pathname.replace(/\/+$/, "") : "/";
    const isAdmin =
      isAdminHost || cleanPath === "/admin" || cleanPath.startsWith("/admin/");

    if (isAdmin) {
      const rawTab = cleanPath.startsWith("/admin/")
        ? cleanPath.slice("/admin/".length).split("/")[0]
        : cleanPath === "/admin" || cleanPath === "/"
          ? "overview"
          : cleanPath.slice(1).split("/")[0];
      const tabLabel = ADMIN_TAB_LABELS[rawTab];
      document.title = !session
        ? `Sign In | ${brand} Office Portal`
        : tabLabel
          ? `${tabLabel} | ${brand} Office Portal`
          : `Office Portal | ${brand}`;
      setCanonical(null);
      setMeta("meta[name='robots']", { name: "robots" }, "noindex, nofollow");
      setMeta(
        "meta[name='description']",
        { name: "description" },
        `${brand} back-office management portal.`,
      );
      setJsonLd(null);
      return;
    }

    const meta = getPageMeta(cleanPath, brand);
    if (!meta) {
      document.title = `Page Unavailable | ${brand}`;
      setCanonical(null);
      setMeta("meta[name='robots']", { name: "robots" }, "noindex, nofollow");
      setJsonLd(null);
      return;
    }

    const canonicalUrl = `${SITE_URL}${cleanPath}`;
    const image = meta.image || DEFAULT_IMAGE;

    document.title = meta.title;
    setCanonical(canonicalUrl);
    setMeta("meta[name='robots']", { name: "robots" }, "index, follow");
    setMeta("meta[name='description']", { name: "description" }, meta.description);

    // Open Graph
    setMeta("meta[property='og:site_name']", { property: "og:site_name" }, brand);
    setMeta("meta[property='og:title']", { property: "og:title" }, meta.title);
    setMeta(
      "meta[property='og:description']",
      { property: "og:description" },
      meta.description,
    );
    setMeta("meta[property='og:url']", { property: "og:url" }, canonicalUrl);
    setMeta("meta[property='og:image']", { property: "og:image" }, image);

    // Twitter Card
    setMeta("meta[name='twitter:title']", { name: "twitter:title" }, meta.title);
    setMeta(
      "meta[name='twitter:description']",
      { name: "twitter:description" },
      meta.description,
    );
    setMeta("meta[name='twitter:image']", { name: "twitter:image" }, image);

    // Structured data (JSON-LD) using only live business data
    const orgLogo =
      b.logo && /^https?:\/\//.test(b.logo)
        ? b.logo
        : b.logo && b.logo.startsWith("/")
          ? `${SITE_URL}${b.logo}`
          : `${SITE_URL}/images/logo.png`;

    const graph: Record<string, unknown>[] = [];

    if (cleanPath === "/") {
      const org: Record<string, unknown> = {
        "@type": "Organization",
        "@id": `${SITE_URL}/#organization`,
        name: brand,
        url: `${SITE_URL}/`,
        logo: orgLogo,
      };
      if (b.phone) org.telephone = b.phone;
      if (b.email) org.email = b.email;
      if (b.address) {
        org.address = {
          "@type": "PostalAddress",
          streetAddress: b.address,
        };
      }
      if (b.hours) {
        org.description = `Domestic and international courier and cargo services. Office hours: ${b.hours}.`;
      }
      graph.push(org, {
        "@type": "WebSite",
        "@id": `${SITE_URL}/#website`,
        name: brand,
        url: `${SITE_URL}/`,
        publisher: { "@id": `${SITE_URL}/#organization` },
      });
    } else {
      graph.push({
        "@type": "BreadcrumbList",
        itemListElement: [
          {
            "@type": "ListItem",
            position: 1,
            name: "Home",
            item: `${SITE_URL}/`,
          },
          {
            "@type": "ListItem",
            position: 2,
            name: meta.label,
            item: canonicalUrl,
          },
        ],
      });
    }

    if (cleanPath === "/faq") {
      graph.push({
        "@type": "FAQPage",
        mainEntity: faq.map(([question, answer]) => ({
          "@type": "Question",
          name: question,
          acceptedAnswer: {
            "@type": "Answer",
            text: answer,
          },
        })),
      });
    }

    if (cleanPath === "/services" && services.length) {
      graph.push({
        "@type": "ItemList",
        name: `${brand} Courier Services`,
        itemListElement: services.map((s, idx) => ({
          "@type": "ListItem",
          position: idx + 1,
          item: {
            "@type": "Service",
            name: s.name,
            description: s.description,
            provider: {
              "@type": "Organization",
              name: brand,
              url: `${SITE_URL}/`,
            },
          },
        })),
      });
    }

    setJsonLd({
      "@context": "https://schema.org",
      "@graph": graph,
    });
  }, [
    pathname,
    brand,
    session,
    b.address,
    b.email,
    b.hours,
    b.logo,
    b.phone,
    services,
  ]);

  return null;
}
