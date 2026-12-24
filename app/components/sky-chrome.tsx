import Link from "next/link";
import { CATEGORIES } from "../categories";
import {
  ADDRESS, BUSINESS_NAME_URDU, FACEBOOK_URL, FOUNDED, INSTAGRAM_URL, MAPS_URL, PHONE_DISPLAY, PHONE_TEL, TIKTOK_URL, WHATSAPP_URL,
} from "../site";
import { CloseGlyph, MenuGlyph, PhoneGlyph, PinGlyph, WhatsAppGlyph } from "./ui";

const link = (c: (typeof CATEGORIES)[number]) => ({ href: `/${c.slug}`, label: c.navLabel });
const MAIN = CATEGORIES.filter((c) => !c.navMore).map(link);
const MORE = CATEGORIES.filter((c) => c.navMore).map(link);
const ORDER = { href: "/order-online", label: "Order online" };

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const out = { target: "_blank", rel: "noopener noreferrer" } as const;

/** The header floats on the sky. `current` is the path of the page being shown. */
export function SkyHeader({ current = "/" }: { current?: string }) {
  const here = (href: string) => (current === href ? "page" : undefined);
  return (
    <>
      <a href="#main" className="skip">Skip to content</a>
      <header className="bar">
        <div className="wrap bar-in">
          <Link href="/" className="mark">
            Shahzad Cloth House
          </Link>
          <nav aria-label="Main" className="bar-nav">
            {MAIN.map((n) => <Link key={n.href} href={n.href} aria-current={here(n.href)}>{n.label}</Link>)}
            {/* Opens on hover or keyboard focus, so it needs no JavaScript. */}
            <div className="more">
              <button type="button" aria-haspopup="true">More</button>
              <ul>{MORE.map((n) => <li key={n.href}><Link href={n.href} aria-current={here(n.href)}>{n.label}</Link></li>)}</ul>
            </div>
            <Link href={ORDER.href} aria-current={here(ORDER.href)}>{ORDER.label}</Link>
          </nav>
          <a href={`tel:${PHONE_TEL}`} className="bar-tel"><PhoneGlyph className="g" />{PHONE_DISPLAY}</a>
          {/* Mobile menu: a <details> element, so it opens without JavaScript */}
          <details className="menu">
            <summary><MenuGlyph className="menu-open g" /><CloseGlyph className="menu-close g" /><span className="sr-only">Menu</span></summary>
            <nav aria-label="Mobile">
              <ul>
                {[...MAIN, ...MORE, ORDER, { href: "/guides", label: "Fabric guides" }, { href: "/#visit", label: "Visit the shop" }].map((n) => (
                  <li key={n.href}><Link href={n.href} aria-current={here(n.href)}>{n.label}</Link></li>
                ))}
              </ul>
            </nav>
          </details>
        </div>
      </header>
    </>
  );
}

export function SkyFooter() {
  return (
    <>
      <footer className="foot" data-day="1" data-clouds="0.25">
        <div className="wrap">
          <section aria-labelledby="cta-title" className="foot-cta">
            <h2 id="cta-title" className="d2">Tell us what you need. We&apos;ll send photos.</h2>
            <div>
              <p>Send the fabric, colour and length on WhatsApp. We reply with photos from the shelf and confirm the price and delivery before anything is cut.</p>
              <div className="acts">
                <Whats />
                <Call />
              </div>
            </div>
          </section>

          <div className="foot-cols">
            <div>
              <p lang="ur" dir="rtl" className="urdu foot-ur">{BUSINESS_NAME_URDU}</p>
              <p>Unstitched fabric for ladies and gents at {ADDRESS.street}, {ADDRESS.city}. Family-run since {FOUNDED}, with delivery across Pakistan.</p>
            </div>
            <nav aria-label="Shop">
              <h2>Shop</h2>
              <ul className="two">
                {CATEGORIES.map((c) => <li key={c.slug}><Link href={`/${c.slug}`}>{cap(c.h1)}</Link></li>)}
                <li><Link href="/order-online">Order fabric online</Link></li>
                <li><Link href="/guides">Fabric guides</Link></li>
              </ul>
            </nav>
            <div>
              <h2>Visit</h2>
              <ul>
                <li>{ADDRESS.street}, {ADDRESS.city}, {ADDRESS.region}</li>
                <li>Sat to Thu, 10 am to 10 pm</li>
                <li>Friday after Jumu&apos;ah</li>
                <li><a href={`tel:${PHONE_TEL}`}>{PHONE_DISPLAY}</a></li>
                <li><a href={MAPS_URL} {...out}>Get directions</a></li>
              </ul>
            </div>
            <div>
              <h2>Follow</h2>
              <ul>
                <li><a href={INSTAGRAM_URL} {...out}>Instagram</a></li>
                <li><a href={FACEBOOK_URL} {...out}>Facebook</a></li>
                <li><a href={TIKTOK_URL} {...out}>TikTok</a></li>
                <li><a href={MAPS_URL} {...out}>Google reviews</a></li>
              </ul>
            </div>
          </div>
          <div className="foot-end">
            <p>© {FOUNDED} – {new Date().getFullYear()} Shahzad Cloth House, {ADDRESS.city} · <Link href="/privacy">Privacy</Link></p>
            <p>Crafted by <a href="https://hammadshahzad.com" {...out}>hammadshahzad.com</a></p>
          </div>
        </div>
      </footer>

      <a href={WHATSAPP_URL} {...out} className="float"><WhatsAppGlyph className="g" />Order on WhatsApp</a>
      <nav aria-label="Quick contact" className="dock">
        <a href={`tel:${PHONE_TEL}`}><PhoneGlyph className="g" />Call</a>
        <a href={WHATSAPP_URL} {...out} className="dock-wa"><WhatsAppGlyph className="g" />WhatsApp</a>
        <a href={MAPS_URL} {...out}><PinGlyph className="g" />Directions</a>
      </nav>
    </>
  );
}

/** The main call to action: a WhatsApp chat with a message already written. */
export function Whats({ href = WHATSAPP_URL, label = "Order on WhatsApp" }: { href?: string; label?: string }) {
  return <a href={href} {...out} className="btn btn-main"><WhatsAppGlyph className="g" />{label}</a>;
}

export function Call() {
  return <a href={`tel:${PHONE_TEL}`} className="btn"><PhoneGlyph className="g" />Call {PHONE_DISPLAY}</a>;
}
