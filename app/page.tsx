import Image from "next/image";
import Link from "next/link";
import { Ysabeau } from "next/font/google";
import "./home.css";
import { CATEGORIES } from "./categories";
import { PHOTOS, type PhotoKey } from "./photos";
import { LengthPicker } from "./components/length-picker";
import { Call, SkyFooter, SkyHeader, Whats } from "./components/sky-chrome";
import { FacebookGlyph, GoogleLogo, InstagramGlyph, RichText, TikTokGlyph } from "./components/ui";
import { JsonLd, pageJsonLd, pageMetadata } from "./seo";
import { Sky } from "./sky/sky";
import {
  ADDRESS, FACEBOOK_HANDLE, FACEBOOK_URL, FAQS, FOUNDED, HOME_DESCRIPTION, HOME_TITLE, HOURS, INSTAGRAM_HANDLE, INSTAGRAM_URL, MAPS_URL,
  PHONE_DISPLAY, PHONE_TEL, PROPRIETOR, TIKTOK_HANDLE, TIKTOK_URL, WHATSAPP_URL, YEARS, whatsappUrl,
} from "./site";

const ysabeau = Ysabeau({ subsets: ["latin"], variable: "--font-ysabeau", display: "swap" });

export const metadata = pageMetadata({
  title: HOME_TITLE,
  description: HOME_DESCRIPTION,
  path: "/",
  og: "home",
  ogAlt: "Shelves of suiting at Shahzad Cloth House, Sialkot",
});

const COUNT_WORDS: Record<number, string> = { 6: "Six", 7: "Seven", 8: "Eight", 9: "Nine", 10: "Ten", 11: "Eleven", 12: "Twelve" };
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const out = { target: "_blank", rel: "noopener noreferrer" } as const;

/** The cloth hung on the line for each collection, photographed in the shop and flattened by scripts/make-cloth.py. */
const CLOTH: Record<string, { file: string; alt: string }> = {
  "ladies-fabric": { file: "red", alt: "Red ladies suit piece with an embroidered neckline" },
  "gents-fabric": { file: "plain-grey", alt: "Grey gents suiting" },
  lawn: { file: "yellow", alt: "Yellow suit piece with embroidered flowers and borders" },
  "winter-collection": { file: "velvet", alt: "Dark velvet with silver embroidery" },
  "wedding-fabric": { file: "green", alt: "Green festive suit piece with white embroidery" },
  "uniform-fabric": { file: "plain-blue", alt: "Plain sky blue uniform cloth" },
  boski: { file: "plain-cream", alt: "Cream cloth" },
  latha: { file: "plain-white", alt: "White cotton cloth" },
  "raw-silk": { file: "jacquard", alt: "Purple jacquard with a woven gold pattern" },
};

const SEASONS = [
  { k: "Summer", v: "Lawn, cotton, linen and wash & wear", href: "/lawn" },
  { k: "Winter", v: "Karandi, wool blends, velvet and embroidered suits", href: "/winter-collection" },
  { k: "Eid & weddings", v: "Raw silk, jacquard, zari and embroidered panels", href: "/wedding-fabric" },
  { k: "Every day", v: "Gents wash & wear, latha, boski and suiting", href: "/gents-fabric" },
  { k: "Bulk", v: "School, office and hospital uniform fabric", href: "/uniform-fabric" },
];

/** Photo, and how fast it drifts against the page: larger is closer to the reader. */
const WALL: { k: PhotoKey; drift: number }[] = [
  { k: "thaan", drift: 40 }, { k: "velvet", drift: 110 }, { k: "ladies", drift: 60 }, { k: "suiting-close", drift: 130 },
  { k: "wedding-hero", drift: 30 }, { k: "gents-counter", drift: 90 }, { k: "lawn-wall", drift: 120 }, { k: "packing-urdu", drift: 50 },
];

const STEPS = [
  { t: "Send us what you need", d: "On WhatsApp, tell us the fabric, colour and length, or send a photo of what you have in mind." },
  { t: "We confirm price and delivery", d: "We check the shelves, send you photos, and agree the price and delivery with you before anything is cut." },
  { t: "Cut, packed and delivered", d: "We cut your fabric to length and send it anywhere in Pakistan, or keep it ready for you to collect in Sialkot." },
];

/** Real longitudes and latitudes, so the threads run in the true directions. `end` puts the label on the left. */
const CITIES: { n: string; lng: number; lat: number; end?: boolean; up?: boolean }[] = [
  { n: "Karachi", lng: 67.01, lat: 24.86 }, { n: "Hyderabad", lng: 68.37, lat: 25.39 }, { n: "Sukkur", lng: 68.86, lat: 27.7, end: true },
  { n: "Quetta", lng: 66.99, lat: 30.18, up: true }, { n: "Multan", lng: 71.47, lat: 30.16, end: true }, { n: "Faisalabad", lng: 73.08, lat: 31.42, end: true },
  { n: "Lahore", lng: 74.34, lat: 31.55 }, { n: "Islamabad", lng: 73.05, lat: 33.68 }, { n: "Peshawar", lng: 71.52, lat: 34.02, end: true },
];
const at = (lng: number, lat: number) => [Math.round((lng - 66.4) * 86.6), Math.round((34.7 - lat) * 100)] as const;
const HOME_AT = at(74.53, 32.49);
const thread = (lng: number, lat: number) => {
  const [x, y] = at(lng, lat), [hx, hy] = HOME_AT, sag = 40 + Math.hypot(x - hx, y - hy) * 0.16;
  return `M${hx} ${hy}Q${Math.round((x + hx) / 2)} ${Math.round((y + hy) / 2 + sag)} ${x} ${y}`;
};

const PROMISES = [
  { t: "Hand-picked at the mill", d: "We source directly, bolt by bolt. Machines don't know a bad weave. We do, and we send it back." },
  { t: "One fair price, stated", d: "No inflated tags to discount from. The price we quote on WhatsApp is the price you pay." },
  { t: "A promise behind every cut", d: `If it doesn't hold its colour, its hand, or its word, bring it back. That's been the promise since ${FOUNDED}.` },
];

/** Where each embroidered flower sits on the velvet suit: centre and radius, in the 560 by 920 photo. They start out as stars. */
const MOTIFS = [
  [128, 128, 36], [362, 133, 43], [118, 238, 29], [342, 245, 34], [442, 368, 24], [118, 450, 25], [327, 468, 33], [434, 458, 38], [118, 533, 40], [212, 560, 31], [323, 563, 44], [432, 550, 32],
  [108, 627, 31], [207, 655, 42], [320, 665, 33], [434, 655, 42], [107, 722, 41], [207, 752, 32], [320, 765, 43], [425, 760, 31], [108, 808, 29], [202, 840, 40], [307, 854, 31], [417, 850, 38],
].map(([x, y, rad], i) => {
  const r = (n: number) => { const s = Math.sin((i + 1) * n) * 43758.5453; return s - Math.floor(s); };
  return { x, y, rad, dx: Math.round(r(12.9) * 88 - 18), dy: Math.round((r(78.2) - 0.5) * 84 + (460 - y) / 14), s: 0.07 + r(4.7) * 0.13, r: Math.round((r(9.1) - 0.5) * 320) };
});

export default function Home() {
  return (
    <div className={`sky ${ysabeau.variable}`}>
      <Sky />
      {/* Without JavaScript the header can't change colour over the night, so it stays at the top of the page. */}
      <noscript><style>{".bar{position:absolute}"}</style></noscript>
      <SkyHeader current="/" />

      <main id="main">
        {/* 10 am. The camera starts below the clouds, then flies through them. */}
        <section aria-labelledby="hero-title" className="hero" data-scene="hero" data-day="0" data-clouds="1">
          <div className="stage">
            <div className="puffs" aria-hidden><i className="puff p1" /><i className="puff p2" /><i className="puff p3" /></div>
            <div className="wrap hero-a">
              <h1 id="hero-title">
                <span className="hero-name">Shahzad Cloth House, {ADDRESS.city}</span>
                <span className="d1">Unstitched fabric, cut to your length.</span>
              </h1>
              <p className="lead">
                Lawn, wash &amp; wear, karandi, silk, wedding and uniform fabric for ladies and gents. Chosen bolt by bolt since {FOUNDED},
                ordered on WhatsApp and delivered across Pakistan.
              </p>
              <div className="acts"><Whats /><Call /></div>
            </div>
            <div className="wrap hero-b">
              <p className="d1">Same family, same counter, since {FOUNDED}.</p>
              <ul>
                <li><b>Cut to any length</b>No minimum length</li>
                <li><b>Price on WhatsApp</b>Confirmed before we cut</li>
                <li><b>Delivered across Pakistan</b>Or collect in Sialkot</li>
              </ul>
            </div>
          </div>
        </section>

        {/* Late morning: real cloth from the shop, pegged on a line in the wind. */}
        <section id="collections" aria-labelledby="collections-title" className="line" data-scene="line" data-day="0.16" data-clouds="0.62">
          <div className="stage line-stage">
            <div className="wrap line-head">
              <h2 id="collections-title" className="d2">{COUNT_WORDS[CATEGORIES.length] ?? CATEGORIES.length} collections, one counter</h2>
              <p>
                Every bolt is sourced from the mills and cut to the length you need. Pick a collection to see what we keep in stock, or read{" "}
                <Link href="/order-online">how ordering online works</Link>.
              </p>
            </div>
            <div className="line-rope" aria-hidden />
            <ul className="line-track">
              {CATEGORIES.map((c) => (
                <li key={c.slug}>
                  <Link href={`/${c.slug}`}>
                    <span className="line-cloth">
                      <Image src={`/photos/cloth/${CLOTH[c.slug]?.file ?? "plain-white"}.jpg`} alt={CLOTH[c.slug]?.alt ?? ""} width={560} height={700} sizes="(min-width: 900px) 360px, 62vw" />
                    </span>
                    <h3>{cap(c.h1)}</h3>
                    <span className="line-sub">{c.fabrics.slice(0, 3).map((f) => f.name).join(", ")}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* Noon: a thaan rolls out to the length you pick. */}
        <section id="length" aria-labelledby="length-title" className="measure" data-scene="measure" data-day="0.36" data-clouds="0.45">
          <div className="stage bolt-stage">
            <div className="wrap">
              <h2 id="length-title" className="d2">How much cloth do you need?</h2>
              <LengthPicker wa={whatsappUrl()}>
                <Link href="/guides/how-much-cloth-for-shalwar-kameez">What changes the length</Link>
              </LengthPicker>
            </div>
          </div>
        </section>

        {/* Golden hour */}
        <section id="story" aria-labelledby="story-title" className="story" data-scene="story" data-day="0.5" data-clouds="0.3">
          <div className="wrap">
            <figure>
              <Image src="/father.jpg" alt={`${PROPRIETOR}, proprietor of Shahzad Cloth House, at the shop counter in ${ADDRESS.city}`} width={1080} height={1080} sizes="(min-width: 1000px) 460px, 86vw" />
              <figcaption><b>{PROPRIETOR}</b>Proprietor since {FOUNDED}</figcaption>
            </figure>
            <div>
              <h2 id="story-title" className="d2">{YEARS} years of cloth, kept honestly</h2>
              <p>
                Shahzad Cloth House opened its shutters in {FOUNDED}: a narrow door on a narrow lane at {ADDRESS.street}, {ADDRESS.city}. My
                father, <strong>{PROPRIETOR}</strong>, measured his first thaan that summer. {YEARS} years on, the measuring tape is the same, the
                eye is sharper, and the faces at the counter (aunts, nieces, grandsons) keep returning.
              </p>
              <p>
                We buy direct, we keep lean, and we refuse what we wouldn&apos;t hand to family. If a bolt has a slub we don&apos;t like, it goes
                back. If a print misregisters by a hair, it goes back.
              </p>
              <blockquote>The cloth that stays on our shelves has earned the shelf.</blockquote>
            </div>
          </div>
        </section>

        <section id="inside" aria-labelledby="inside-title" className="wall" data-day="0.55" data-clouds="0.4">
          <div className="wrap">
            <div className="wall-head">
              <h2 id="inside-title" className="d2">A look around the shop</h2>
              <p>Real photos from our counter at {ADDRESS.street}, {ADDRESS.city}. What you see here is what we keep on the shelves.</p>
            </div>
            <ul>
              {WALL.map(({ k, drift }) => (
                <li key={k} style={{ "--drift": `${drift}px` } as React.CSSProperties}>
                  <figure>
                    <Image src={PHOTOS[k].src} alt={PHOTOS[k].alt} fill sizes="(min-width: 1480px) 760px, (min-width: 900px) 50vw, 92vw" style={PHOTOS[k].pos ? { objectPosition: PHOTOS[k].pos } : undefined} />
                  </figure>
                  <p>{PHOTOS[k].caption}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section aria-labelledby="guide-title" className="seasons" data-day="0.59" data-clouds="0.16">
          <div className="wrap">
            <div>
              <h2 id="guide-title" className="d2">Fabric for every season</h2>
              <p><RichText text={`Shahzad Cloth House is a family cloth shop at ${ADDRESS.street}, ${ADDRESS.city}. We sell unstitched fabric for [ladies](/ladies-fabric) and [gents](/gents-fabric): printed and embroidered [lawn](/lawn) for summer, wash & wear and cotton for every day, [karandi and winter suiting](/winter-collection) for the cold months, and [bridal and groom fabric](/wedding-fabric) for weddings.`} /></p>
              <p><RichText text={`Customers outside Sialkot [order online](/order-online) on WhatsApp. Tell us the fabric, colour and length, we send photos and confirm the price, and we deliver anywhere in Pakistan. Schools and offices order [uniform fabric](/uniform-fabric) in bulk the same way.`} /></p>
            </div>
            <ul>
              {SEASONS.map((s) => <li key={s.k}><Link href={s.href}><b>{s.k}</b><span>{s.v}</span></Link></li>)}
            </ul>
          </div>
        </section>

        {/* The sun goes down */}
        <div className="dusk" data-day="0.635" data-clouds="1" aria-hidden><i className="puff p4" /><i className="puff p5" /></div>

        <section aria-labelledby="order-title" className="send night" data-day="0.81" data-clouds="0.14">
          <div className="wrap">
            <div>
              <h2 id="order-title" className="d2">Delivered across Pakistan</h2>
              <p className="lead">You don&apos;t have to be in Sialkot to shop with us. Three steps, all on WhatsApp.</p>
              <ol>{STEPS.map((s) => <li key={s.t}><h3>{s.t}</h3><p>{s.d}</p></li>)}</ol>
              <Whats href={whatsappUrl("ordering fabric for delivery.")} label="Start an order on WhatsApp" />
            </div>
            <svg viewBox="-60 -20 900 1050" role="img" aria-label={`Threads running from Sialkot to ${CITIES.map((c) => c.n).join(", ")}`}>
              {CITIES.map((c, i) => {
                const [x, y] = at(c.lng, c.lat), d = thread(c.lng, c.lat);
                return (
                  <g key={c.n} style={{ "--i": i } as React.CSSProperties}>
                    <path d={d} pathLength={1} className="th" />
                    <path d={d} pathLength={1} className="glint" />
                    <g className="city"><circle cx={x} cy={y} r="6" /><text x={c.up ? x : c.end ? x - 16 : x + 16} y={c.up ? y - 20 : y + 9} textAnchor={c.up ? "middle" : c.end ? "end" : "start"}>{c.n}</text></g>
                  </g>
                );
              })}
              <circle cx={HOME_AT[0]} cy={HOME_AT[1]} r="11" className="from" />
              <text x={HOME_AT[0] + 24} y={HOME_AT[1] + 6} className="from-t">Sialkot</text>
            </svg>
          </div>
        </section>

        {/* Night: the stars come down and turn out to be embroidery. */}
        <section aria-labelledby="promise-title" className="velvet night" data-day="0.89" data-clouds="0">
          <div className="stage">
            <div className="wrap">
              <div className="suit" aria-hidden>
                <Image src="/photos/cloth/velvet-suit.webp" alt="" width={560} height={920} sizes="(min-width: 900px) 480px, 60vw" className="suit-cloth" />
                <div className="suit-thread" />
                {MOTIFS.map((m) => (
                  <i key={`${m.x}-${m.y}`} style={{ "--x": m.x, "--y": m.y, "--q": `${m.rad}`, "--dx": m.dx, "--dy": m.dy, "--s": m.s.toFixed(2), "--r": `${m.r}deg` } as React.CSSProperties} />
                ))}
              </div>
              <div className="vows">
                <h2 id="promise-title" className="d2">What a good thaan feels like</h2>
                <p className="lead">Three principles we refuse to bend on. They&apos;re why the shop is still here {YEARS} years later.</p>
                {PROMISES.map((v) => <div key={v.t} className="vow"><h3>{v.t}</h3><p>{v.d}</p></div>)}
              </div>
            </div>
          </div>
        </section>

        <section id="reviews" aria-labelledby="reviews-title" className="say night" data-day="0.93" data-clouds="0.15">
          <div className="wrap">
            <div>
              <h2 id="reviews-title" className="d2">What our customers say</h2>
              <p>Read reviews from our customers on Google, or leave one of your own after your visit or delivery.</p>
              <div className="acts">
                <a href={MAPS_URL} {...out} className="btn btn-google"><GoogleLogo className="h-5" />Read reviews</a>
                <a href={MAPS_URL} {...out} className="btn">Leave a review</a>
              </div>
            </div>
            <div>
              <h2 className="d3">Follow the shop</h2>
              <p>Fresh arrivals, offers and life at the counter.</p>
              <ul>
                <li><a href={TIKTOK_URL} {...out}><TikTokGlyph className="g" /><b>TikTok</b>@{TIKTOK_HANDLE}</a></li>
                <li><a href={INSTAGRAM_URL} {...out}><InstagramGlyph className="g" /><b>Instagram</b>@{INSTAGRAM_HANDLE}</a></li>
                <li><a href={FACEBOOK_URL} {...out}><FacebookGlyph className="g" /><b>Facebook</b>@{FACEBOOK_HANDLE}</a></li>
              </ul>
            </div>
          </div>
        </section>

        <section id="faq" aria-labelledby="faq-title" className="faq night" data-day="0.96" data-clouds="0.08">
          <div className="wrap">
            <div>
              <h2 id="faq-title" className="d2">Questions, answered</h2>
              <p>Still unsure? <a href={`tel:${PHONE_TEL}`}>Call</a> or <a href={WHATSAPP_URL} {...out}>WhatsApp us</a>. We are happy to help before you visit or order.</p>
            </div>
            <div>
              {/* Native <details>, so every answer is in the HTML for search engines. */}
              {FAQS.map((f, i) => (
                <details key={f.q} name="faq" open={i === 0}>
                  <summary><h3>{f.q}</h3></summary>
                  <p>{f.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* Closing time */}
        <section id="visit" aria-labelledby="visit-title" className="visit night" data-scene="visit" data-day="1" data-clouds="0.55">
          <div className="wrap">
            <div>
              <h2 id="visit-title" className="d1">Come feel the cloth.</h2>
              <p className="lead">Fabric belongs in the hand. Unroll a thaan, hold it to the light, and take a cup of tea.</p>
            </div>
            <figure><Image src={PHOTOS.shopfront.src} alt={PHOTOS.shopfront.alt} fill sizes="(min-width: 1000px) 60vw, 100vw" /></figure>
            <address>
              <p><b>Shahzad Cloth House</b>{ADDRESS.street}, {ADDRESS.city}, {ADDRESS.region}</p>
              <p><b>Open</b>{HOURS.map((h) => <span key={h.days}>{h.days}: {h.time}</span>)}</p>
              <p><b>Phone and WhatsApp</b><a href={`tel:${PHONE_TEL}`}>{PHONE_DISPLAY}</a></p>
              <a href={MAPS_URL} {...out} className="btn btn-main">Get directions on Google Maps</a>
            </address>
          </div>
        </section>
      </main>

      <SkyFooter />

      <JsonLd data={pageJsonLd({ path: "/", name: HOME_TITLE, description: HOME_DESCRIPTION, photo: "hero-shop", crumbs: [], faqs: FAQS })} />
    </div>
  );
}
