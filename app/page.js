"use client";

import { useState } from "react";
import "./globals.css";

const NEEDS = [
  { key: "gaming", label: "Gaming" },
  { key: "kamera", label: "Kamera" },
  { key: "baterai", label: "Baterai awet" },
  { key: "layar", label: "Layar bagus" },
  { key: "ringan", label: "Ringan / tipis" },
  { key: "kerja", label: "Kerja / multitasking" },
];

const BRANDS = ["Bebas", "Samsung", "Xiaomi", "Oppo", "Vivo", "Realme", "iPhone", "Infinix"];

function formatRupiah(n) {
  return "Rp" + n.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}

export default function Home() {
  const [budget, setBudget] = useState(3000000);
  const [needs, setNeeds] = useState(["gaming", "kamera"]);
  const [brand, setBrand] = useState("Bebas");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);

  function toggleNeed(key) {
    setNeeds((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
    );
  }

  async function submit(e) {
    e.preventDefault();
    setLoading(true);
    setError("");
    setResult(null);
    try {
      const res = await fetch("/api/rekomendasi", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ budget, kebutuhan: needs, merek: brand }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Terjadi kesalahan. Coba lagi ya.");
      setResult(data);
    } catch (err) {
      setError(err.message || "Koneksi bermasalah. Coba lagi ya.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="wrap">
      <header className="hero">
        <p className="kicker">REKOMENDASI GADGET AI</p>
        <h1>
          HP apa yang
          <br />
          cocok buat kamu?
        </h1>
        <p className="sub">
          Atur budget, pilih kebutuhan, biar AI yang mikirin sisanya.
        </p>
      </header>

      <form className="panel" onSubmit={submit}>
        <label className="field-label" htmlFor="budget">
          Budget kamu
        </label>
        <div className="budget-value">{formatRupiah(budget)}</div>
        <input
          id="budget"
          type="range"
          min={1000000}
          max={20000000}
          step={250000}
          value={budget}
          onChange={(e) => setBudget(Number(e.target.value))}
        />
        <div className="range-hint">
          <span>Rp1 jt</span>
          <span>Rp20 jt</span>
        </div>

        <p className="field-label">Kebutuhan utama</p>
        <div className="chips">
          {NEEDS.map((n) => (
            <button
              type="button"
              key={n.key}
              className={`chip ${needs.includes(n.key) ? "chip-on" : ""}`}
              onClick={() => toggleNeed(n.key)}
              aria-pressed={needs.includes(n.key)}
            >
              {n.label}
            </button>
          ))}
        </div>

        <label className="field-label" htmlFor="brand">
          Merek favorit <span className="optional">(opsional)</span>
        </label>
        <select
          id="brand"
          value={brand}
          onChange={(e) => setBrand(e.target.value)}
        >
          {BRANDS.map((b) => (
            <option key={b} value={b}>
              {b}
            </option>
          ))}
        </select>

        <button className="cta" type="submit" disabled={loading}>
          {loading ? "Lagi mikir..." : "Cari Rekomendasi"}
        </button>
        {loading && (
          <p className="loading-note">Membandingkan gadget di kisaran budget kamu...</p>
        )}
      </form>

      {error && <div className="error-box">{error}</div>}

      {result && (
        <section className="results">
          <div className="results-head">
            <h2>3 pilihan buat kamu</h2>
            <span className={`badge ${result.sumber === "ai" ? "badge-ai" : ""}`}>
              {result.sumber === "ai" ? "AI DeepSeek" : "Mode demo"}
            </span>
          </div>
          {result.rekomendasi.map((item, i) => (
            <article className="card" key={`${item.nama}-${i}`}>
              <div className="card-top">
                <span className="rank">{i + 1}</span>
                <div>
                  <h3>{item.nama}</h3>
                  {item.merek && <p className="brand">{item.merek}</p>}
                </div>
              </div>
              <p className="price">
                {item.harga_perkiraan}{" "}
                <span className="price-note">harga perkiraan</span>
              </p>
              <p className="spec">{item.spesifikasi_ringkas}</p>
              <p className="reason">{item.alasan}</p>
            </article>
          ))}
          <p className="disclaimer">
            Harga bersifat perkiraan kasar dan bisa berbeda di tiap toko. Cek lagi
            sebelum membeli.
          </p>
        </section>
      )}

      <footer className="foot">
        Demo rekomendasi gadget — mode demo berjalan tanpa API key.
      </footer>
    </main>
  );
}
