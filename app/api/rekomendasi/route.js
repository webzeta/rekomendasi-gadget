import { NextResponse } from "next/server";
import { PHONES } from "../../../lib/phones";

const NEED_LABELS = {
  gaming: "gaming",
  kamera: "kamera",
  baterai: "baterai awet",
  layar: "layar bagus",
  ringan: "ringan/tipis",
  kerja: "kerja/multitasking",
};

function formatRupiah(n) {
  return "Rp" + Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}

function fallback(budget, kebutuhan, merek) {
  const needs = kebutuhan.length ? kebutuhan : ["gaming", "kamera", "baterai"];
  let pool = PHONES.filter((p) => p.harga >= budget * 0.8 && p.harga <= budget * 1.2);
  if (merek && merek !== "Bebas") {
    const byBrand = pool.filter((p) => p.merek === merek);
    if (byBrand.length) pool = byBrand;
  }
  if (pool.length < 3) {
    // Longgarkan: ambil yang paling dekat budgetnya (tetap hormati merek bila ada)
    let wider = [...PHONES];
    if (merek && merek !== "Bebas") {
      const byBrand = wider.filter((p) => p.merek === merek);
      if (byBrand.length >= 3) wider = byBrand;
    }
    pool = wider
      .sort((a, b) => Math.abs(a.harga - budget) - Math.abs(b.harga - budget))
      .slice(0, 8);
  }
  const scored = pool
    .map((p) => ({
      ...p,
      total: needs.reduce((sum, k) => sum + (p.skor[k] || 0), 0),
    }))
    .sort((a, b) => b.total - a.total || Math.abs(a.harga - budget) - Math.abs(b.harga - budget));

  return scored.slice(0, 3).map((p) => {
    const best = [...needs].sort((a, b) => (p.skor[b] || 0) - (p.skor[a] || 0))[0];
    const needText = needs.map((k) => NEED_LABELS[k]).join(", ");
    return {
      nama: p.nama,
      merek: p.merek,
      harga_perkiraan: formatRupiah(p.harga),
      spesifikasi_ringkas: p.spek,
      alasan: `Paling menonjol di ${NEED_LABELS[best]} (skor ${p.skor[best]}/10) dan seimbang untuk kebutuhan ${needText} di kisaran budget kamu.`,
    };
  });
}

function parseAiJson(text) {
  const cleaned = text.replace(/```(?:json)?/gi, "").trim();
  const start = cleaned.indexOf("[");
  const end = cleaned.lastIndexOf("]");
  if (start === -1 || end === -1) throw new Error("JSON tidak ditemukan");
  const data = JSON.parse(cleaned.slice(start, end + 1));
  if (!Array.isArray(data) || data.length === 0) throw new Error("JSON kosong");
  return data.slice(0, 3).map((item) => ({
    nama: String(item.nama || "Gadget"),
    merek: String(item.merek || ""),
    harga_perkiraan:
      typeof item.harga_perkiraan === "number"
        ? formatRupiah(item.harga_perkiraan)
        : String(item.harga_perkiraan || "-"),
    spesifikasi_ringkas: String(item.spesifikasi_ringkas || ""),
    alasan: String(item.alasan || ""),
  }));
}

async function askDeepSeek(budget, kebutuhan, merek) {
  const needText = kebutuhan.map((k) => NEED_LABELS[k] || k).join(", ") || "seimbang untuk pemakaian harian";
  const prompt = `Kamu adalah asisten rekomendasi gadget untuk pembeli di Indonesia.
Berikan tepat 3 rekomendasi smartphone dengan budget sekitar ${formatRupiah(budget)} (boleh meleset maksimal 20%).
Kebutuhan utama: ${needText}.
Merek favorit: ${merek && merek !== "Bebas" ? merek : "bebas, merek apa saja yang dijual resmi di Indonesia"}.
Balas HANYA dengan JSON array valid, tanpa teks lain, dengan format:
[{"nama":"...","merek":"...","harga_perkiraan":3000000,"spesifikasi_ringkas":"chipset, RAM, layar, baterai","alasan":"kenapa cocok, 1-2 kalimat bahasa Indonesia"}]
harga_perkiraan adalah angka Rupiah (perkiraan kasar, bukan harga live).`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 25000);
  try {
    const res = await fetch("https://api.deepseek.com/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${process.env.DEEPSEEK_API_KEY}`,
      },
      body: JSON.stringify({
        model: "deepseek-flash",
        messages: [{ role: "user", content: prompt }],
        temperature: 0.7,
      }),
      signal: controller.signal,
    });
    if (!res.ok) throw new Error(`DeepSeek HTTP ${res.status}`);
    const json = await res.json();
    const text = json?.choices?.[0]?.message?.content || "";
    return parseAiJson(text);
  } finally {
    clearTimeout(timer);
  }
}

export async function POST(request) {
  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Permintaan tidak valid." }, { status: 400 });
  }

  const budget = Number(body.budget);
  if (!Number.isFinite(budget) || budget < 500000 || budget > 50000000) {
    return NextResponse.json(
      { error: "Budget harus antara Rp500.000 dan Rp50.000.000." },
      { status: 400 }
    );
  }
  const kebutuhan = Array.isArray(body.kebutuhan)
    ? body.kebutuhan.filter((k) => k in NEED_LABELS)
    : [];
  const merek = typeof body.merek === "string" ? body.merek : "Bebas";

  if (process.env.DEEPSEEK_API_KEY) {
    try {
      const rekomendasi = await askDeepSeek(budget, kebutuhan, merek);
      return NextResponse.json({ sumber: "ai", rekomendasi });
    } catch {
      // AI gagal -> jatuh ke fallback lokal, jangan bikin user menunggu error
    }
  }

  return NextResponse.json({
    sumber: "fallback",
    rekomendasi: fallback(budget, kebutuhan, merek),
  });
}
