import React, { useState } from "react";
import { createRoot } from "react-dom/client";
import { motion } from "framer-motion";
import "../styles.css";
import logoUrl from "../assets/emfold-logo-handwritten.png";
import walletHeroUrl from "../assets/emfold-wallet-hero.png";

const fadeUp = {
  hidden: { opacity: 0, y: 28 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.75, ease: [0.22, 1, 0.36, 1] },
  },
};

const stagger = {
  hidden: {},
  visible: {
    transition: {
      staggerChildren: 0.12,
    },
  },
};

function Reveal({ children, className = "", ...props }) {
  return (
    <motion.div
      className={className}
      variants={fadeUp}
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, amount: 0.22 }}
      {...props}
    >
      {children}
    </motion.div>
  );
}

function Header() {
  return (
    <motion.header
      className="site-header"
      aria-label="Main navigation"
      initial={{ opacity: 0, y: -18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.7, ease: "easeOut" }}
    >
      <a className="brand" href="#top" aria-label="Emfold home">
        <img src={logoUrl} alt="Emfold" />
      </a>
      <nav className="nav-links" aria-label="Primary">
        <a href="#craft">Craft</a>
        <a href="#technology">Technology</a>
        <a href="#collection">Collection</a>
        <a href="#reserve">Reserve</a>
      </nav>
      <a className="header-cta" href="#reserve">Join waitlist</a>
    </motion.header>
  );
}

function Hero() {
  return (
    <section className="hero section-snap" aria-labelledby="hero-title">
      <Reveal className="hero-copy">
        <p className="eyebrow">Luxury carry, folded with intelligence</p>
        <motion.h1
          id="hero-title"
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.9, delay: 0.15, ease: [0.22, 1, 0.36, 1] }}
        >
          <img src={logoUrl} alt="emfold." />
        </motion.h1>
        <p className="hero-lede">
          A new generation of wallets for people who want heritage-grade
          materials, discreet security, and technology that disappears into the
          ritual of everyday carry.
        </p>
        <div className="hero-actions">
          <motion.a className="button button-primary" href="#reserve" whileHover={{ y: -2 }} whileTap={{ scale: 0.98 }}>
            Reserve first drop
          </motion.a>
          <motion.a className="button button-ghost" href="#technology" whileHover={{ y: -2 }} whileTap={{ scale: 0.98 }}>
            Explore tech
          </motion.a>
        </div>
      </Reveal>

      <Reveal className="hero-visual" aria-label="Emfold smart wallet product image">
        <motion.img
          src={walletHeroUrl}
          alt="A matte black luxury smart wallet with a metallic hinge on a dark studio surface"
          initial={{ scale: 1.08 }}
          animate={{ scale: 1 }}
          transition={{ duration: 1.4, ease: [0.22, 1, 0.36, 1] }}
        />
      </Reveal>

      <motion.div
        className="launch-strip"
        aria-label="Brand highlights"
        variants={stagger}
        initial="hidden"
        animate="visible"
      >
        {["01 / Smart access", "02 / Fine leather", "03 / Ultra slim", "04 / Limited first drop"].map((item) => (
          <motion.span key={item} variants={fadeUp}>{item}</motion.span>
        ))}
      </motion.div>
    </section>
  );
}

function Manifesto() {
  return (
    <section className="manifesto section-snap" aria-labelledby="manifesto-title">
      <div className="section-index">01</div>
      <Reveal className="manifesto-copy">
        <p className="eyebrow">Brand position</p>
        <h2 id="manifesto-title">Not a wallet with gadgets. A luxury object with judgment.</h2>
        <p>
          Emfold is designed around restraint: clean lines, tactile surfaces,
          fast access, and invisible protection. The technology serves the
          object, not the other way around.
        </p>
      </Reveal>
      <Reveal className="quote-panel">
        <p>"The best technology in a wallet should feel like confidence, not equipment."</p>
      </Reveal>
    </section>
  );
}

function Craft() {
  const features = [
    ["01", "Full-grain leather", "Selected for tight grain, slow patina, and a firm fold that keeps a crisp silhouette."],
    ["02", "Metal spine", "A brushed titanium rail gives the wallet structure without turning it into hardware."],
    ["03", "Quiet profile", "Cards, cash, and access modules sit in a compact layout made for jacket or trouser carry."],
  ];

  return (
    <section className="craft section-snap" id="craft" aria-labelledby="craft-title">
      <div className="section-index">02</div>
      <Reveal className="section-heading">
        <p className="eyebrow">Craft language</p>
        <h2 id="craft-title">Built for the pocket, tuned for the hand.</h2>
      </Reveal>
      <motion.div className="craft-grid" variants={stagger} initial="hidden" whileInView="visible" viewport={{ once: true, amount: 0.2 }}>
        {features.map(([number, title, body]) => (
          <motion.article className="feature-card" variants={fadeUp} key={title}>
            <span className="card-number">{number}</span>
            <h3>{title}</h3>
            <p>{body}</p>
          </motion.article>
        ))}
      </motion.div>
    </section>
  );
}

function Technology() {
  const rows = [
    ["RFID shield layer", "Always on"],
    ["Proximity alert", "Optional"],
    ["Encrypted owner tag", "Private"],
    ["Magnetic quick access", "Precise"],
  ];

  return (
    <section className="technology section-snap" id="technology" aria-labelledby="technology-title">
      <div className="section-index">03</div>
      <Reveal className="tech-left">
        <p className="eyebrow">Embedded intelligence</p>
        <h2 id="technology-title">Security that stays out of sight.</h2>
        <p>
          The first Emfold concept pairs premium materials with discreet digital
          safeguards for modern ownership: card shielding, proximity awareness,
          and private recovery workflows.
        </p>
      </Reveal>
      <motion.div className="tech-stack" variants={stagger} initial="hidden" whileInView="visible" viewport={{ once: true, amount: 0.25 }}>
        {rows.map(([label, value]) => (
          <motion.div className="tech-row" variants={fadeUp} key={label}>
            <span>{label}</span>
            <strong>{value}</strong>
          </motion.div>
        ))}
      </motion.div>
    </section>
  );
}

function Collection() {
  const products = [
    ["obsidian", "Obsidian", "Black leather / graphite spine"],
    ["nickel", "Nickel", "Charcoal leather / satin metal"],
    ["verdant", "Verdant", "Deep green leather / dark titanium"],
  ];

  return (
    <section className="collection section-snap" id="collection" aria-labelledby="collection-title">
      <div className="section-index">04</div>
      <Reveal className="section-heading">
        <p className="eyebrow">First collection</p>
        <h2 id="collection-title">Three expressions. One fold language.</h2>
      </Reveal>
      <motion.div className="collection-grid" variants={stagger} initial="hidden" whileInView="visible" viewport={{ once: true, amount: 0.2 }}>
        {products.map(([swatch, name, detail]) => (
          <motion.article className="product-card" variants={fadeUp} key={name}>
            <div className={`product-swatch ${swatch}`}></div>
            <p>{name}</p>
            <h3>{detail}</h3>
          </motion.article>
        ))}
      </motion.div>
    </section>
  );
}

function Reserve() {
  const [note, setNote] = useState("");

  function handleSubmit(event) {
    event.preventDefault();
    setNote("You are on the Emfold first drop list.");
    event.currentTarget.reset();
  }

  return (
    <section className="reserve section-snap" id="reserve" aria-labelledby="reserve-title">
      <Reveal className="reserve-panel">
        <p className="eyebrow">First drop access</p>
        <h2 id="reserve-title">Enter the Emfold list.</h2>
        <p>
          Reserve your place for product updates, prototype previews, and the
          first limited production release.
        </p>
        <form className="waitlist-form" onSubmit={handleSubmit}>
          <label className="sr-only" htmlFor="email">Email address</label>
          <input id="email" name="email" type="email" placeholder="Email address" required />
          <motion.button className="button button-primary" type="submit" whileHover={{ y: -2 }} whileTap={{ scale: 0.98 }}>
            Request access
          </motion.button>
        </form>
        <p className="form-note" role="status" aria-live="polite">{note}</p>
      </Reveal>
    </section>
  );
}

function App() {
  return (
    <div className="page-shell">
      <Header />
      <main id="top">
        <Hero />
        <Manifesto />
        <Craft />
        <Technology />
        <Collection />
        <Reserve />
      </main>
    </div>
  );
}

createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
