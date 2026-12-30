"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { canOptimizeProductImage } from "@/lib/products/product-image";
import {
  CheckCircle2,
  Building2,
  QrCode,
  ShieldCheck,
  Copy,
  RefreshCw,
  XCircle,
  ChevronDown,
  ChevronRight,
  LoaderCircle,
} from "lucide-react";
import { useCart } from "@/context/CartContext";
import { formatRupiah } from "@/lib/utils";
import { useToast } from "@/components/ui/Toast";
import { MotionButton } from "@/components/ui/MotionButton";
import { useLanguage } from "@/components/language/LanguageProvider";

const DELIVERY_CITIES = [
  "Bandung",
  "Jakarta Pusat",
  "Jakarta Timur",
  "Jakarta Selatan",
  "Jakarta Barat",
  "Jakarta Utara",
  "Cibubur",
  "Cimahi",
  "Depok",
  "Bogor",
  "Bekasi",
  "Tangerang",
  "Tangerang Selatan",
  "Surabaya",
  "Yogyakarta",
  "Semarang",
  "Aceh Barat",
  "Aceh Besar",
  "Banda Aceh",
  "Langsa",
  "Lhokseumawe",
  "Medan",
  "Binjai",
  "Deli Serdang",
  "Padang",
  "Padang Panjang",
  "Bukittinggi",
  "Payakumbuh",
  "Pekanbaru",
  "Dumai",
  "Batam",
  "Tanjung Pinang",
  "Bengkulu",
  "Jambi",
  "Palembang",
  "Prabumulih",
  "Lubuklinggau",
  "Lampung Selatan",
  "Bandar Lampung",
  "Metro",
  "Serang",
  "Cilegon",
  "Kabupaten Bandung",
  "Kabupaten Bandung Barat",
  "Kabupaten Bogor",
  "Kabupaten Bekasi",
  "Kabupaten Tangerang",
  "Kabupaten Karawang",
  "Kabupaten Purwakarta",
  "Kabupaten Subang",
  "Kabupaten Cirebon",
  "Cirebon",
  "Sukabumi",
  "Kabupaten Sukabumi",
  "Tasikmalaya",
  "Kabupaten Tasikmalaya",
  "Ciamis",
  "Banjar",
  "Kuningan",
  "Majalengka",
  "Indramayu",
  "Garut",
  "Sumedang",
  "Pangandaran",
  "Purwokerto",
  "Kabupaten Banyumas",
  "Cilacap",
  "Purbalingga",
  "Brebes",
  "Tegal",
  "Pemalang",
  "Pekalongan",
  "Kabupaten Pekalongan",
  "Batang",
  "Kendal",
  "Demak",
  "Salatiga",
  "Solo",
  "Sukoharjo",
  "Klaten",
  "Boyolali",
  "Karanganyar",
  "Sragen",
  "Magelang",
  "Kabupaten Magelang",
  "Temanggung",
  "Wonosobo",
  "Banjarnegara",
  "Purworejo",
  "Kebumen",
  "Wonogiri",
  "Blora",
  "Rembang",
  "Pati",
  "Jepara",
  "Kudus",
  "Madiun",
  "Kabupaten Madiun",
  "Ngawi",
  "Magetan",
  "Ponorogo",
  "Pacitan",
  "Trenggalek",
  "Tulungagung",
  "Blitar",
  "Kabupaten Blitar",
  "Malang",
  "Kabupaten Malang",
  "Batu",
  "Pasuruan",
  "Kabupaten Pasuruan",
  "Probolinggo",
  "Kabupaten Probolinggo",
  "Lumajang",
  "Jember",
  "Bondowoso",
  "Situbondo",
  "Banyuwangi",
  "Sidoarjo",
  "Gresik",
  "Mojokerto",
  "Kabupaten Mojokerto",
  "Jombang",
  "Nganjuk",
  "Kediri",
  "Kabupaten Kediri",
  "Bojonegoro",
  "Tuban",
  "Lamongan",
  "Bangkalan",
  "Sampang",
  "Pamekasan",
  "Sumenep",
  "Denpasar",
  "Badung",
  "Gianyar",
  "Tabanan",
  "Buleleng",
  "Jembrana",
  "Karangasem",
  "Bangli",
  "Klungkung",
  "Mataram",
  "Lombok Barat",
  "Lombok Tengah",
  "Lombok Timur",
  "Bima",
  "Kupang",
  "Ende",
  "Maumere",
  "Makassar",
  "Maros",
  "Gowa",
  "Parepare",
  "Palopo",
  "Bulukumba",
  "Takalar",
  "Jeneponto",
  "Barru",
  "Pangkajene",
  "Palu",
  "Manado",
  "Bitung",
  "Tomohon",
  "Minahasa",
  "Gorontalo",
  "Kendari",
  "Baubau",
  "Kolaka",
  "Samarinda",
  "Balikpapan",
  "Bontang",
  "Kutai Kartanegara",
  "Kutai Timur",
  "Kutai Barat",
  "Berau",
  "Tarakan",
  "Nunukan",
  "Pontianak",
  "Sintang",
  "Singkawang",
  "Ketapang",
  "Sambas",
  "Banjarmasin",
  "Banjarbaru",
  "Martapura",
  "Palangka Raya",
  "Sampit",
  "Pangkalan Bun",
  "Jayapura",
  "Sentani",
  "Sorong",
  "Manokwari",
  "Timika",
  "Nabire",
  "Ambon",
  "Ternate",
  "Tidore",
];

const DELIVERY_REGENCIES = [
  {
    label: "Kabupaten Bandung",
    areas: ["Soreang", "Ciwidey", "Cileunyi", "Rancaekek", "Majalaya", "Banjaran", "Ciparay", "Katapang", "Baleendah", "Cicalengka", "Nagreg", "Pangalengan", "Pacet", "Cimaung", "Pasirjambu", "Arjasari", "Cilengkrang", "Cimenyan", "Kertasari", "Margahayu", "Margaasih", "Pameungpeuk", "Cikancung", "Ibun", "Solokan Jeruk", "Rancabali", "Dayeuhkolot"],
  },
  {
    label: "Kabupaten Bandung Barat",
    areas: ["Ngamprah", "Padalarang", "Cikalong Wetan", "Cipatat", "Cipeundeuy", "Lembang", "Parongpong", "Cisarua", "Cililin", "Cihampelas", "Rongga", "Saguling", "Sindangkerta", "Batujajar", "Gununghalu"],
  },
  {
    label: "Kabupaten Bogor",
    areas: ["Cibinong", "Cileungsi", "Gunung Putri", "Ciawi", "Parung", "Cibungbulang", "Ciampea", "Kemang", "Bojong Gede", "Rumpin", "Jasinga", "Leuwiliang", "Tajurhalang", "Sukaraja", "Babakan Madang", "Tenjo", "Jonggol", "Cariu", "Tanjungsari", "Pamijahan", "Ranca Bungur", "Megamendung", "Tamansari", "Klapanunggal", "Citeureup", "Dramaga", "Cigudeg", "Sukajaya", "Nanggung", "Cijeruk", "Ciseeng", "Gunung Sindur", "Parung Panjang", "Rancabungur", "Sukamakmur"],
  },
  {
    label: "Kabupaten Bekasi",
    areas: ["Cikarang Barat", "Cikarang Utara", "Cikarang Selatan", "Cikarang Pusat", "Cikarang Timur", "Tambun Selatan", "Tambun Utara", "Babelan", "Tarumajaya", "Kedung Waringin", "Pebayuran", "Sukakarya", "Sukawangi", "Cabangbungin", "Bojongmangu", "Serang Baru", "Setu"],
  },
  {
    label: "Kabupaten Tangerang",
    areas: ["Cikupa", "Balaraja", "Sepatan", "Sepatan Timur", "Curug", "Panongan", "Legok", "Pagedangan", "Kelapa Dua", "Cisauk", "Cisoka", "Jayanti", "Kresek", "Gunung Kaler", "Mauk", "Kemiri", "Sukadiri", "Rajeg", "Pakuhaji", "Teluknaga", "Kosambi", "Pasar Kemis", "Solear", "Sindang Jaya", "Tigaraksa"],
  },
  {
    label: "Kabupaten Karawang",
    areas: ["Karawang Barat", "Karawang Timur", "Telukjambe Barat", "Telukjambe Timur", "Rengasdengklok", "Cikampek", "Purwasari", "Klari", "Cilamaya Wetan", "Cilamaya Kulon", "Rawamerta", "Kutawaluya", "Tirtamulya", "Ciampel", "Majalaya", "Jatisari", "Kotabaru", "Pangkalan", "Tegalwaru", "Lemahabang", "Banyusari", "Pedes", "Pakisjaya", "Batujaya", "Jayakerta", "Tempuran", "Cibuaya", "Cilebar"],
  },
] as const;

const DELIVERY_CITY_LABELS: Record<string, string> = {
  Bandung: "Kota Bandung",
  Cimahi: "Kota Cimahi",
  Depok: "Kota Depok",
  Bogor: "Kota Bogor",
  Bekasi: "Kota Bekasi",
  Tangerang: "Kota Tangerang",
  "Tangerang Selatan": "Kota Tangerang Selatan",
  "Jakarta Pusat": "Kota Administrasi Jakarta Pusat",
  "Jakarta Timur": "Kota Administrasi Jakarta Timur",
  "Jakarta Selatan": "Kota Administrasi Jakarta Selatan",
  "Jakarta Barat": "Kota Administrasi Jakarta Barat",
  "Jakarta Utara": "Kota Administrasi Jakarta Utara",
  Cirebon: "Kota Cirebon",
  Sukabumi: "Kota Sukabumi",
  Tasikmalaya: "Kota Tasikmalaya",
  Banjar: "Kota Banjar",
  Surabaya: "Kota Surabaya",
  Yogyakarta: "Kota Yogyakarta",
  Semarang: "Kota Semarang",
  Solo: "Kota Surakarta",
  "Bandar Lampung": "Kota Bandar Lampung",
  Serang: "Kota Serang",
  Cilegon: "Kota Cilegon",
  Makassar: "Kota Makassar",
  Manado: "Kota Manado",
  Samarinda: "Kota Samarinda",
  Balikpapan: "Kota Balikpapan",
  Pontianak: "Kota Pontianak",
  Banjarmasin: "Kota Banjarmasin",
  "Palangka Raya": "Kota Palangka Raya",
  Jayapura: "Kota Jayapura",
  Sorong: "Kota Sorong",
  Ambon: "Kota Ambon",
  Ternate: "Kota Ternate",
  Tidore: "Kota Tidore",
  Mataram: "Kota Mataram",
  Kupang: "Kota Kupang",
  Palu: "Kota Palu",
  Kendari: "Kota Kendari",
  Gorontalo: "Kota Gorontalo",
  Denpasar: "Kota Denpasar",
  Batu: "Kota Batu",
  Malang: "Kota Malang",
  Blitar: "Kota Blitar",
  Pasuruan: "Kota Pasuruan",
  Probolinggo: "Kota Probolinggo",
  Madiun: "Kota Madiun",
  Kediri: "Kota Kediri",
  Salatiga: "Kota Salatiga",
  Magelang: "Kota Magelang",
  Tegal: "Kota Tegal",
  Pekalongan: "Kota Pekalongan",
  "Deli Serdang": "Kabupaten Deli Serdang",
  "Lampung Selatan": "Kabupaten Lampung Selatan",
  "Aceh Barat": "Kabupaten Aceh Barat",
  "Aceh Besar": "Kabupaten Aceh Besar",
  "Lombok Barat": "Kabupaten Lombok Barat",
  "Lombok Tengah": "Kabupaten Lombok Tengah",
  "Lombok Timur": "Kabupaten Lombok Timur",
};

const DELIVERY_CITY_LABELS_EN: Record<string, string> = {
  Bandung: "Bandung City",
  Cimahi: "Cimahi City",
  Depok: "Depok City",
  Bogor: "Bogor City",
  Bekasi: "Bekasi City",
  Tangerang: "Tangerang City",
  "Tangerang Selatan": "South Tangerang City",
  "Jakarta Pusat": "Central Jakarta Administrative City",
  "Jakarta Timur": "East Jakarta Administrative City",
  "Jakarta Selatan": "South Jakarta Administrative City",
  "Jakarta Barat": "West Jakarta Administrative City",
  "Jakarta Utara": "North Jakarta Administrative City",
  Cirebon: "Cirebon City",
  Sukabumi: "Sukabumi City",
  Tasikmalaya: "Tasikmalaya City",
  Banjar: "Banjar City",
  Surabaya: "Surabaya City",
  Yogyakarta: "Yogyakarta City",
  Semarang: "Semarang City",
  Solo: "Surakarta City",
  "Bandar Lampung": "Bandar Lampung City",
  Serang: "Serang City",
  Cilegon: "Cilegon City",
  Makassar: "Makassar City",
  Manado: "Manado City",
  Samarinda: "Samarinda City",
  Balikpapan: "Balikpapan City",
  Pontianak: "Pontianak City",
  Banjarmasin: "Banjarmasin City",
  "Palangka Raya": "Palangka Raya City",
  Jayapura: "Jayapura City",
  Sorong: "Sorong City",
  Ambon: "Ambon City",
  Ternate: "Ternate City",
  Tidore: "Tidore City",
  Mataram: "Mataram City",
  Kupang: "Kupang City",
  Palu: "Palu City",
  Kendari: "Kendari City",
  Gorontalo: "Gorontalo City",
  Denpasar: "Denpasar City",
  Batu: "Batu City",
  Malang: "Malang City",
  Blitar: "Blitar City",
  Pasuruan: "Pasuruan City",
  Probolinggo: "Probolinggo City",
  Madiun: "Madiun City",
  Kediri: "Kediri City",
  Salatiga: "Salatiga City",
  Magelang: "Magelang City",
  Tegal: "Tegal City",
  Pekalongan: "Pekalongan City",
  "Deli Serdang": "Deli Serdang Regency",
  "Lampung Selatan": "South Lampung Regency",
  "Aceh Barat": "West Aceh Regency",
  "Aceh Besar": "Greater Aceh Regency",
  "Lombok Barat": "West Lombok Regency",
  "Lombok Tengah": "Central Lombok Regency",
  "Lombok Timur": "East Lombok Regency",
};

const MAJOR_REGENCY_LABELS: Set<string> = new Set(DELIVERY_REGENCIES.map((regency) => regency.label));

declare global {
  interface Window {
    snap?: {
      pay: (
        token: string,
        callbacks?: {
          onSuccess?: () => void;
          onPending?: () => void;
          onError?: () => void;
          onClose?: () => void;
        }
      ) => void;
    };
  }
}

function loadSnapScript(clientKey: string): Promise<void> {
  if (typeof window === "undefined") return Promise.reject(new Error("Browser required"));
  if (window.snap) return Promise.resolve();
  const existing = document.querySelector<HTMLScriptElement>('script[data-midtrans-snap="1"]');
  if (existing) {
    return new Promise((resolve, reject) => {
      existing.addEventListener("load", () => resolve(), { once: true });
      existing.addEventListener("error", () => reject(new Error("Gagal memuat Midtrans Snap")), { once: true });
    });
  }
  const isProd = process.env.NEXT_PUBLIC_MIDTRANS_IS_PRODUCTION === "true";
  const script = document.createElement("script");
  script.src = isProd ? "https://app.midtrans.com/snap/snap.js" : "https://app.sandbox.midtrans.com/snap/snap.js";
  script.setAttribute("data-client-key", clientKey);
  script.setAttribute("data-midtrans-snap", "1");
  return new Promise((resolve, reject) => {
    script.onload = () => resolve();
    script.onerror = () => reject(new Error("Gagal memuat Midtrans Snap"));
    document.body.appendChild(script);
  });
}

function PaymentExpiryNotice({ expiresAt, paid, failed }: { expiresAt: string | null; paid: boolean; failed: boolean }) {
  const [millisecondsLeft, setMillisecondsLeft] = useState<number | null>(null);

  useEffect(() => {
    if (!expiresAt) return;
    const update = () => setMillisecondsLeft(Math.max(0, new Date(expiresAt).getTime() - Date.now()));
    update();
    const id = setInterval(update, 1000);
    return () => clearInterval(id);
  }, [expiresAt]);

  if (!expiresAt) return null;
  const expiryDate = new Date(expiresAt);
  if (Number.isNaN(expiryDate.getTime())) return null;
  const totalSeconds = Math.floor((millisecondsLeft ?? 0) / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  const countdown = [hours, minutes, seconds].map((value) => String(value).padStart(2, "0")).join(":");

  return <div className="rounded-2xl border border-amber-300 bg-amber-50 px-4 py-4 text-left text-amber-950 sm:px-5">
    <p className="text-sm font-bold sm:text-base">Batas pembayaran</p>
    <p className="mt-1 text-xs font-medium sm:text-sm">{expiryDate.toLocaleString("id-ID", { timeZone: "Asia/Jakarta", dateStyle: "medium", timeStyle: "short" })} WIB</p>
    {!paid && !failed ? <div aria-live="polite" className="mt-3 border-t border-amber-200 pt-3"><p className="text-xs font-semibold text-amber-900 sm:text-sm">Sisa waktu</p><p className="mt-1 font-mono text-2xl font-bold tabular-nums tracking-wider sm:text-3xl">{millisecondsLeft === null ? "--:--:--" : millisecondsLeft === 0 ? "Waktu habis" : countdown}</p>{millisecondsLeft === 0 ? <p className="mt-1 text-xs">Menunggu konfirmasi status dari Midtrans.</p> : null}</div> : null}
  </div>;
}

export function CheckoutForm() {
  const { items, totalItems, subtotal, potonganDiskon, totalHarga, voucherCode, clearCart, isLoaded } =
    useCart();
  const { showToast } = useToast();
  const { language } = useLanguage();

  const [form, setForm] = useState({
    namaLengkap: "",
    nomorWhatsapp: "",
    email: "",
    alamatLengkap: "",
    kota: "",
    kabupaten: "",
    kodePos: "",
    metodePembayaran: "transfer_bank",
    catatanPesanan: "",
  });
  const [cityMenuOpen, setCityMenuOpen] = useState(false);
  const [expandedRegency, setExpandedRegency] = useState<string | null>(null);
  const [citySearch, setCitySearch] = useState("");
  const cityButtonRef = useRef<HTMLButtonElement>(null);
  const cityMenuRef = useRef<HTMLDivElement>(null);
  const citySearchRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!cityMenuOpen) return;
    const closeOnOutsideClick = (event: PointerEvent) => {
      const target = event.target as Node;
      if (!cityButtonRef.current?.contains(target) && !cityMenuRef.current?.contains(target)) {
        setCityMenuOpen(false);
        setCitySearch("");
      }
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setCityMenuOpen(false);
      setCitySearch("");
      cityButtonRef.current?.focus();
    };
    document.addEventListener("pointerdown", closeOnOutsideClick);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOnOutsideClick);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [cityMenuOpen]);

  useEffect(() => {
    if (cityMenuOpen) citySearchRef.current?.focus();
  }, [cityMenuOpen]);

  const cityLabel = (city: string) => {
    if (language === "en" && city.startsWith("Kabupaten ")) return regencyLabel(city);
    if (language === "en") return DELIVERY_CITY_LABELS_EN[city] ?? city;
    return DELIVERY_CITY_LABELS[city] ?? city;
  };
  const regencyLabel = (label: string) => language === "en"
    ? `${label.replace(/^Kabupaten /, "")} Regency`
    : label;
  const citySublabel = (city: string) => {
    if (language === "en") {
      if (city.startsWith("Jakarta ")) return "Administrative City";
      return DELIVERY_CITY_LABELS_EN[city] ? "City" : "City / Area";
    }
    if (city.startsWith("Jakarta ")) return "Kota Administrasi";
    return DELIVERY_CITY_LABELS[city] ? "Kota" : "Kota / Area";
  };
  const selectedCityLabel = form.kabupaten
    ? `${regencyLabel(form.kabupaten)}, ${form.kota}`
    : cityLabel(form.kota);
  const selectCity = (city: string, regency?: string) => {
    setForm((previous) => ({ ...previous, kota: city, kabupaten: regency ?? "" }));
    setFieldErrors((current) => ({ ...current, kota: "" }));
    cityButtonRef.current?.focus();
    setCityMenuOpen(false);
    setCitySearch("");
  };
  const toggleRegency = (label: string) => {
    setExpandedRegency((previous) => previous === label ? null : label);
  };
  const normalizedSearch = citySearch.trim().toLowerCase();
  const filteredRegencies = DELIVERY_REGENCIES.filter((regency) => {
    if (!normalizedSearch) return true;
    const regencyText = `${regency.label} ${regencyLabel(regency.label)}`.toLowerCase();
    return regencyText.includes(normalizedSearch)
      || regency.areas.some((area) => `${area} ${cityLabel(area)}`.toLowerCase().includes(normalizedSearch));
  });
  const filteredDirectCities = DELIVERY_CITIES.filter((city) => {
    if (city.startsWith("Kabupaten ") || MAJOR_REGENCY_LABELS.has(city)) return false;
    if (!normalizedSearch) return true;
    return `${city} ${cityLabel(city)}`.toLowerCase().includes(normalizedSearch);
  });

  const [bank, setBank] = useState<"bca" | "bni" | "bri" | "permata">("bca");
  const attemptId = useRef<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const submittingRef = useRef(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [checkoutError, setCheckoutError] = useState("");
  const [paymentError, setPaymentError] = useState("");
  const [isCheckingStatus, setIsCheckingStatus] = useState(false);
  const [orderComplete, setOrderComplete] = useState<{
    orderNumber: string;
    orderId: string;
    totalAmount: number;
    snapToken: string | null;
    vaNumber: string | null;
    vaBank: string | null;
    qrUrl: string | null;
    expiryAt: string | null;
    paid: boolean;
    failed: boolean;
    requiresReview?: boolean;
  } | null>(null);

  const checkPaymentStatus = async (orderNumber: string, orderId: string, silent = false) => {
    if (!silent) setIsCheckingStatus(true);
    try {
      const res = await fetch(`/api/midtrans/status?orderNumber=${encodeURIComponent(orderNumber)}`, { headers: { "x-order-token": orderId }, cache: "no-store" });
      if (!res.ok) return;
      const data = (await res.json()) as { paid?: boolean; failed?: boolean; requiresReview?: boolean };
      if (data.paid) {
        setOrderComplete((prev) => (prev ? { ...prev, paid: true, requiresReview: data.requiresReview } : prev));
        showToast(data.requiresReview ? "Pembayaran diterima dan perlu ditinjau tim." : "Pembayaran berhasil!", "success");
      } else if (data.failed) {
        setOrderComplete((prev) => (prev ? { ...prev, failed: true } : prev));
        showToast("Pembayaran gagal atau sudah kedaluwarsa.", "error");
      } else if (!silent) {
        showToast("Pembayaran belum diterima. Coba lagi setelah transfer/scan.", "info");
      }
    } catch {
      if (!silent) showToast("Status pembayaran belum dapat diperiksa. Coba lagi.", "error");
    } finally {
      if (!silent) setIsCheckingStatus(false);
    }
  };

  useEffect(() => {
    if (!orderComplete || orderComplete.paid || orderComplete.failed || (!orderComplete.vaNumber && !orderComplete.qrUrl && !orderComplete.snapToken)) return;
    let timer: ReturnType<typeof setTimeout>;
    let stopped = false;
    let delay = 15000;
    const schedule = () => {
      if (!stopped && !document.hidden) timer = setTimeout(poll, delay);
    };
    const poll = async () => {
      await checkPaymentStatus(orderComplete.orderNumber, orderComplete.orderId, true);
      delay = Math.min(delay * 2, 60000);
      schedule();
    };
    const visibility = () => {
      clearTimeout(timer);
      if (!document.hidden) { delay = 15000; schedule(); }
    };
    schedule();
    document.addEventListener("visibilitychange", visibility);
    return () => { stopped = true; clearTimeout(timer); document.removeEventListener("visibilitychange", visibility); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [orderComplete?.orderNumber, orderComplete?.paid, orderComplete?.failed, orderComplete?.vaNumber, orderComplete?.qrUrl, orderComplete?.snapToken]);

  if (!isLoaded) {
    return (
      <div className="text-center py-24 text-plum-700 font-semibold text-sm">
        Memuat halaman pesanan...
      </div>
    );
  }

  if (items.length === 0 && !orderComplete) {
    return (
      <div className="max-w-md mx-auto text-center bg-white p-10 rounded-3xl border border-plum-100 shadow-sm space-y-4 my-8">
        <div className="text-3xl">🌸</div>
        <h2 className="text-xl font-bold text-plum-900">
          Tidak ada pesanan untuk diproses
        </h2>
        <p className="text-xs text-plum-800/70">
          Silakan pilih buket cantik di katalog kami terlebih dahulu.
        </p>
        <Link
          href="/katalog"
          className="inline-block px-6 py-2.5 rounded-full bg-plum-600 text-white font-semibold text-xs"
        >
          Ke Katalog
        </Link>
      </div>
    );
  }

  // SUCCESS SCREEN
  if (orderComplete) {
    return (
      <div className="max-w-xl mx-auto bg-white p-8 sm:p-12 rounded-3xl border border-plum-100 shadow-md text-center space-y-6 my-6">
        <div className={`w-16 h-16 rounded-full flex items-center justify-center mx-auto ${orderComplete.failed ? "bg-red-100 text-red-700" : orderComplete.paid ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-800"}`}>
          {orderComplete.failed ? <XCircle className="w-10 h-10" /> : <CheckCircle2 className="w-10 h-10" />}
        </div>

        <div className="space-y-2">
          <span className="text-xs font-bold text-plum-600 uppercase tracking-widest">
            {orderComplete.paid
              ? "Pembayaran Berhasil"
              : orderComplete.failed
                ? "Pembayaran Gagal"
                : orderComplete.vaNumber || orderComplete.qrUrl || orderComplete.snapToken
                ? "Menunggu Pembayaran"
                : "Pesanan Tersimpan"}
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-plum-900">
            Terima Kasih, {form.namaLengkap}!
          </h1>
          <p className="text-xs sm:text-sm text-plum-800/80">
            Nomor Pesanan: <span className="font-mono font-bold text-plum-900">{orderComplete.orderNumber}</span>
          </p>
          <p className="text-xs text-plum-800/70 max-w-md mx-auto">
            {orderComplete.paid
              ? orderComplete.requiresReview ? "Pembayaran diterima setelah pembatalan. Tim Kembang Berseri akan meninjau pengembalian dana." : "Pembayaranmu telah diterima. Tim Kembang Berseri akan segera memproses pesananmu."
              : orderComplete.failed
                ? "Pembayaran ditolak atau melewati batas waktu. Pesanan dibatalkan dan stok telah dikembalikan."
                : orderComplete.vaNumber || orderComplete.qrUrl || orderComplete.snapToken
                ? "Selesaikan pembayaran di bawah ini. Status akan terbarui otomatis setelah pembayaran masuk."
                : "Pesanan tersimpan. Muat instruksi pembayaran atau periksa statusnya."}
          </p>
        </div>

        {!orderComplete.paid && !orderComplete.failed && orderComplete.vaNumber && (
          <div className="p-5 rounded-2xl bg-pastel-bg border border-plum-200 space-y-2.5 text-center">
            <p className="text-[11px] font-bold uppercase tracking-wider text-plum-700">
              Virtual Account {orderComplete.vaBank?.toUpperCase()}
            </p>
            <p className="text-lg font-extrabold text-plum-900">
              {formatRupiah(orderComplete.totalAmount)}
            </p>
            <div className="flex items-center justify-center gap-2">
              <span className="text-xl sm:text-2xl font-mono font-extrabold text-plum-900 tracking-wider">
                {orderComplete.vaNumber}
              </span>
              <MotionButton
                type="button"
                onClick={() => {
                  void navigator.clipboard.writeText(orderComplete.vaNumber!);
                  showToast("Nomor VA disalin.", "success");
                }}
                aria-label="Salin Nomor VA"
                className="p-2 rounded-lg bg-white border border-plum-200 text-plum-700 hover:bg-pastel-pink cursor-pointer"
              >
                <Copy className="w-4 h-4" />
              </MotionButton>
            </div>
            <PaymentExpiryNotice expiresAt={orderComplete.expiryAt} paid={orderComplete.paid} failed={orderComplete.failed} />
          </div>
        )}

        {!orderComplete.paid && !orderComplete.failed && orderComplete.qrUrl && (
          <div className="p-5 rounded-2xl bg-pastel-bg border border-plum-200 space-y-3 text-center">
            <p className="text-[11px] font-bold uppercase tracking-wider text-plum-700">
              Scan QRIS untuk Membayar
            </p>
            <p className="text-lg font-extrabold text-plum-900">
              {formatRupiah(orderComplete.totalAmount)}
            </p>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={orderComplete.qrUrl}
              alt="QRIS Pembayaran"
              className="w-48 h-48 mx-auto rounded-xl bg-white p-2 border border-plum-100"
            />
            <PaymentExpiryNotice expiresAt={orderComplete.expiryAt} paid={orderComplete.paid} failed={orderComplete.failed} />
          </div>
        )}

        <div className="p-4 rounded-2xl bg-pastel-pink/60 border border-plum-100 text-left text-xs space-y-2">
          <div className="flex justify-between">
            <span className="text-plum-800/70">Tujuan Pengiriman:</span>
            <span className="font-semibold text-plum-900">{form.alamatLengkap}, {form.kota}</span>
          </div>
          <div className="flex justify-between gap-3">
            <span className="text-plum-800/70">Estimasi persiapan:</span>
            <span className="text-right font-semibold text-plum-900">Pre-order 3–5 hari</span>
          </div>
          <div className="flex justify-between">
            <span className="text-plum-800/70">Total Tagihan:</span>
            <span className="font-bold text-plum-700">{formatRupiah(orderComplete.totalAmount)}</span>
          </div>
        </div>

        {!orderComplete.paid && !orderComplete.failed && !orderComplete.vaNumber && !orderComplete.qrUrl && !orderComplete.snapToken && (
          <div className="space-y-3 rounded-2xl border border-plum-200 p-4 text-sm">
            <p>Pesanan sudah tersimpan. Jika instruksi belum muncul, coba pembayaran lagi untuk pesanan ini.</p>
            {paymentError ? <p role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-xs font-semibold text-red-800">{paymentError}</p> : null}
            <button type="button" disabled={isSubmitting} onClick={async () => {
              setIsSubmitting(true);
              try { await preparePayment(orderComplete.orderNumber, orderComplete.orderId); }
              finally { setIsSubmitting(false); }
            }} className="inline-flex min-h-11 min-w-48 items-center justify-center rounded-xl bg-plum-600 px-4 py-3 font-semibold text-white disabled:opacity-60">
              {isSubmitting ? (
                <>
                  <LoaderCircle aria-hidden="true" className="h-5 w-5 animate-spin" />
                  <span className="sr-only">Memuat...</span>
                </>
              ) : "Muat instruksi pembayaran"}
            </button>
          </div>
        )}

        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
          {!orderComplete.paid && !orderComplete.failed && (
            <MotionButton
              type="button"
              disabled={isCheckingStatus}
              onClick={() => void checkPaymentStatus(orderComplete.orderNumber, orderComplete.orderId)}
              className="w-full sm:w-auto px-6 py-3 rounded-full bg-plum-600 hover:bg-plum-700 disabled:bg-plum-300 text-white font-semibold text-xs inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isCheckingStatus ? "animate-spin" : ""}`} />
              <span>{isCheckingStatus ? "Memeriksa..." : "Cek Status Pembayaran"}</span>
            </MotionButton>
          )}
          {!orderComplete.paid && !orderComplete.failed && orderComplete.snapToken && (
            <button
              type="button"
              onClick={() => void openSnap(orderComplete.snapToken!, orderComplete.orderNumber, orderComplete.orderId)}
              className="w-full sm:w-auto px-6 py-3 rounded-full bg-plum-600 hover:bg-plum-700 text-white font-semibold text-xs cursor-pointer"
            >
              Bayar Sekarang
            </button>
          )}
          <Link
            href="/"
            className="w-full sm:w-auto px-6 py-3 rounded-full bg-pastel-pink hover:bg-pastel-rose text-plum-900 font-semibold text-xs border border-plum-200"
          >
            Kembali ke Beranda
          </Link>
        </div>
      </div>
    );
  }

  const openSnap = async (token: string, orderNumber: string, orderId: string) => {
    const clientKey = process.env.NEXT_PUBLIC_MIDTRANS_CLIENT_KEY?.trim();
    if (!clientKey) return;
    await loadSnapScript(clientKey);
    window.snap?.pay(token, {
      onSuccess: () => {
        setOrderComplete((prev) => (prev ? { ...prev, paid: true } : prev));
        void checkPaymentStatus(orderNumber, orderId, true);
        showToast("Pembayaran berhasil!", "success");
      },
      onPending: () => showToast("Menunggu penyelesaian pembayaran.", "info"),
      onError: () => showToast("Pembayaran gagal. Silakan coba lagi.", "error"),
      onClose: () => showToast("Jendela pembayaran ditutup. Klik Bayar Sekarang untuk melanjutkan.", "info"),
    });
  };

  const preparePayment = async (orderNumber: string, orderId: string) => {
    setPaymentError("");
    try {
      const response = await fetch("/api/midtrans/charge", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderNumber, orderId, bank }),
      });
      const charge = await response.json() as {
        vaNumber?: string | null; bank?: string | null; qrUrl?: string | null;
        expiryAt?: string | null; error?: string;
      };
      if (!response.ok || (!charge.vaNumber && !charge.qrUrl)) {
        throw new Error(charge.error || "Instruksi pembayaran belum tersedia.");
      }
      setOrderComplete((previous) => previous ? {
        ...previous, vaNumber: charge.vaNumber ?? null, vaBank: charge.bank ?? null,
        qrUrl: charge.qrUrl ?? null, expiryAt: charge.expiryAt ?? null,
      } : previous);
      showToast("Instruksi pembayaran siap.", "success");
    } catch (error) {
      const message = error instanceof Error ? error.message : "Koneksi pembayaran gagal. Coba lagi.";
      setPaymentError(message);
      showToast(message, "error");
    }
  };

  const createOrder = async () => {
    attemptId.current ??= crypto.randomUUID();
    const response = await fetch("/api/orders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        attemptId: attemptId.current,
        channel: "checkout",
        form,
        discountCode: voucherCode,
        items: items.map((item) => ({
          productId: item.product.id, quantity: item.quantity,
          note: item.catatanKhusus, customizations: item.kustomisasiPilihan,
        })),
      }),
    });
    const result = await response.json();
    if (!response.ok) {
      if (response.status === 400) attemptId.current = null;
      throw new Error(result.error || "Pesanan gagal disimpan. Coba lagi.");
    }

    // Keep the order before contacting Midtrans so a failed charge can be retried.
    setOrderComplete({
      orderNumber: result.order_number, orderId: result.id, totalAmount: result.total_amount,
      snapToken: null, vaNumber: null, vaBank: null, qrUrl: null, expiryAt: null,
      paid: result.payment_status === "paid", failed: result.payment_status === "failed",
    });
    clearCart();
    if (result.payment_status === "unpaid") await preparePayment(result.order_number, result.id);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submittingRef.current) return;
    const errors: Record<string, string> = {};
    if (!form.namaLengkap.trim()) errors.namaLengkap = "Nama lengkap wajib diisi.";
    if (!form.nomorWhatsapp.trim() || form.nomorWhatsapp.replace(/\D/g, "").length < 8) errors.nomorWhatsapp = "Nomor WhatsApp minimal 8 digit.";
    if (!form.alamatLengkap.trim()) errors.alamatLengkap = "Alamat pengiriman wajib diisi.";
    if (!form.kota.trim()) errors.kota = language === "en" ? "City / Area is required." : "Kota / Area wajib dipilih.";
    if (form.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) errors.email = "Format email tidak valid.";
    if (form.kodePos && !/^\d{5}$/.test(form.kodePos)) errors.kodePos = "Kode pos harus 5 digit.";
    setFieldErrors(errors);
    const firstError = Object.keys(errors)[0];
    if (firstError) {
      const ids: Record<string, string> = { namaLengkap: "full-name", nomorWhatsapp: "phone-number", alamatLengkap: "delivery-address", kota: "delivery-city", email: "email", kodePos: "postal-code" };
      window.setTimeout(() => document.getElementById(ids[firstError])?.focus(), 0);
      return;
    }

    submittingRef.current = true;
    setCheckoutError("");
    setIsSubmitting(true);
    try {
      await createOrder();
    } catch (error) {
      const message = error instanceof Error ? error.message : "Pesanan gagal disimpan. Coba lagi.";
      if (/nama/i.test(message)) setFieldErrors((current) => ({ ...current, namaLengkap: "Nama lengkap perlu diperbaiki." }));
      if (/whatsapp|telepon|phone/i.test(message)) setFieldErrors((current) => ({ ...current, nomorWhatsapp: "Nomor WhatsApp perlu diperbaiki." }));
      if (/alamat pengiriman/i.test(message)) setFieldErrors((current) => ({ ...current, alamatLengkap: "Alamat pengiriman perlu diperbaiki." }));
      if (/email/i.test(message)) setFieldErrors((current) => ({ ...current, email: "Alamat email perlu diperbaiki." }));
      if (/kode pos/i.test(message)) setFieldErrors((current) => ({ ...current, kodePos: "Kode pos perlu diperbaiki." }));
      setCheckoutError(/stok/i.test(message)
        ? "Stok berubah saat pesanan dibuat. Periksa jumlah produk lalu coba lagi."
        : /alamat|nama|whatsapp|email/i.test(message)
          ? "Data pemesan atau alamat perlu diperbaiki."
          : /midtrans|pembayaran|koneksi/i.test(message)
            ? "Gateway pembayaran sementara tidak tersedia. Coba lagi."
            : "Pesanan gagal disimpan karena koneksi/database. Coba lagi.");
      showToast(message, "error");
    } finally {
      submittingRef.current = false;
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-6">
      <div className="space-y-2">
        <span className="text-xs font-bold uppercase tracking-wider text-plum-600">
          Checkout
        </span>
        <h1 className="text-3xl font-extrabold text-plum-900">Proses Pesanan</h1>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Form Input Section */}
        <div className="lg:col-span-8 space-y-4">
          {/* 1. Informasi Pemesan */}
          <div className="bg-white p-4 sm:p-5 rounded-3xl border border-plum-100 shadow-2xs space-y-3">
            <h2 className="text-base font-bold text-plum-900 flex items-center gap-2">
              <span>Informasi Pemesan</span>
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
              <div>
                <label htmlFor="full-name" className="block text-xs font-bold text-plum-900 mb-1">
                  Nama Lengkap *
                </label>
                <input
                  id="full-name"
                  type="text"
                  autoComplete="name"
                  placeholder="Masukkan nama lengkap"
                  value={form.namaLengkap}
                  aria-invalid={Boolean(fieldErrors.namaLengkap)}
                  aria-describedby={fieldErrors.namaLengkap ? "full-name-error" : undefined}
                  onChange={(e) => { setForm({ ...form, namaLengkap: e.target.value }); setFieldErrors((current) => ({ ...current, namaLengkap: "" })); }}
                  className={`w-full px-4 py-2.5 text-xs bg-pastel-bg border rounded-xl text-plum-900 focus:outline-hidden focus:ring-2 focus:ring-plum-500/30 focus:border-plum-600 ${fieldErrors.namaLengkap ? "border-red-400" : "border-plum-200"}`}
                />
                {fieldErrors.namaLengkap ? <p id="full-name-error" role="alert" className="mt-1 text-[10px] font-semibold text-red-700">{fieldErrors.namaLengkap}</p> : null}
              </div>

              <div>
                <label htmlFor="phone-number" className="block text-xs font-bold text-plum-900 mb-1">
                  Nomor HP / WhatsApp *
                </label>
                <input
                  id="phone-number"
                  type="tel"
                  autoComplete="tel"
                  placeholder="0812-xxxx-xxxx"
                  value={form.nomorWhatsapp}
                  aria-invalid={Boolean(fieldErrors.nomorWhatsapp)}
                  aria-describedby={fieldErrors.nomorWhatsapp ? "phone-number-error" : undefined}
                  onChange={(e) => { setForm({ ...form, nomorWhatsapp: e.target.value }); setFieldErrors((current) => ({ ...current, nomorWhatsapp: "" })); }}
                  className={`w-full px-4 py-2.5 text-xs bg-pastel-bg border rounded-xl text-plum-900 focus:outline-hidden focus:ring-2 focus:ring-plum-500/30 focus:border-plum-600 ${fieldErrors.nomorWhatsapp ? "border-red-400" : "border-plum-200"}`}
                />
                {fieldErrors.nomorWhatsapp ? <p id="phone-number-error" role="alert" className="mt-1 text-[10px] font-semibold text-red-700">{fieldErrors.nomorWhatsapp}</p> : null}
              </div>

              <div>
                <label htmlFor="email" className="block text-xs font-bold text-plum-900 mb-1">
                  Email (opsional)
                </label>
                <input
                  id="email"
                  type="email"
                  autoComplete="email"
                  placeholder="contoh@email.com"
                  value={form.email}
                  aria-invalid={Boolean(fieldErrors.email)}
                  aria-describedby={fieldErrors.email ? "email-error" : undefined}
                  onChange={(e) => { setForm({ ...form, email: e.target.value }); setFieldErrors((current) => ({ ...current, email: "" })); }}
                  className={`w-full px-4 py-2.5 text-xs bg-pastel-bg border rounded-xl text-plum-900 focus:outline-hidden focus:ring-2 focus:ring-plum-500/30 focus:border-plum-600 ${fieldErrors.email ? "border-red-400" : "border-plum-200"}`}
                />
                {fieldErrors.email ? <p id="email-error" role="alert" className="mt-1 text-[10px] font-semibold text-red-700">{fieldErrors.email}</p> : null}
              </div>
            </div>
          </div>

          {/* 2. Alamat Pengiriman */}
          <div className="bg-white p-4 sm:p-5 rounded-3xl border border-plum-100 shadow-2xs space-y-3">
            <h2 className="text-base font-bold text-plum-900 flex items-center gap-2">
              <span>Alamat Pengiriman</span>
            </h2>

            <div className="space-y-3">
              <div>
                <label htmlFor="delivery-address" className="block text-xs font-bold text-plum-900 mb-1">
                  Alamat Lengkap *
                </label>
                <textarea
                  id="delivery-address"
                  rows={2}
                  autoComplete="street-address"
                  placeholder="Nama jalan, nomor rumah, RT/RW, kelurahan..."
                  value={form.alamatLengkap}
                  aria-invalid={Boolean(fieldErrors.alamatLengkap)}
                  aria-describedby={fieldErrors.alamatLengkap ? "delivery-address-error" : undefined}
                  onChange={(e) => { setForm({ ...form, alamatLengkap: e.target.value }); setFieldErrors((current) => ({ ...current, alamatLengkap: "" })); }}
                  className={`w-full p-3 text-xs bg-pastel-bg border rounded-xl text-plum-900 focus:outline-hidden focus:ring-2 focus:ring-plum-500/30 focus:border-plum-600 ${fieldErrors.alamatLengkap ? "border-red-400" : "border-plum-200"}`}
                />
                {fieldErrors.alamatLengkap ? <p id="delivery-address-error" role="alert" className="mt-1 text-[10px] font-semibold text-red-700">{fieldErrors.alamatLengkap}</p> : null}
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="delivery-city" className="block text-xs font-bold text-plum-900 mb-1">
                    {language === "en" ? "City / Area *" : "Kota / Area *"}
                  </label>
                  <div className="relative">
                    <button
                      ref={cityButtonRef}
                      id="delivery-city"
                      type="button"
                      aria-haspopup="listbox"
                      aria-expanded={cityMenuOpen}
                      aria-controls="delivery-city-menu"
                      onClick={() => {
                        if (cityMenuOpen) {
                          setCityMenuOpen(false);
                          setCitySearch("");
                        } else {
                          setCityMenuOpen(true);
                        }
                      }}
                      onKeyDown={(event) => {
                        if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
                        event.preventDefault();
                        setCityMenuOpen(true);
                        window.setTimeout(() => citySearchRef.current?.focus());
                      }}
                      className={`w-full px-4 py-2.5 pr-10 text-left text-xs bg-pastel-bg border rounded-xl text-plum-900 focus:outline-hidden focus:border-plum-600 ${fieldErrors.kota ? "border-red-400" : "border-plum-200"}`}
                    >
                      {selectedCityLabel || (language === "en" ? "Select or click city/regency" : "Pilih atau klik kota/kabupaten")}
                    </button>
                    {fieldErrors.kota ? <p role="alert" className="mt-1 text-[10px] font-semibold text-red-700">{fieldErrors.kota}</p> : null}
                    <ChevronDown aria-hidden="true" className="pointer-events-none absolute right-4 top-1/2 h-4 w-4 -translate-y-1/2 text-plum-700" />
                    {cityMenuOpen ? (
                      <div
                        ref={cityMenuRef}
                        id="delivery-city-menu"
                        role="group"
                        aria-label={language === "en" ? "City or regency options" : "Pilihan kota atau kabupaten"}
                        className="city-dropdown-menu absolute z-30 mt-2 max-h-80 w-full overflow-y-auto rounded-xl border border-plum-200 bg-pastel-bg p-1.5 text-xs text-plum-900 shadow-xl"
                        onBlur={(event) => {
                          const next = event.relatedTarget as Node | null;
                          if (!next || (!event.currentTarget.contains(next) && !cityButtonRef.current?.contains(next))) {
                            setCityMenuOpen(false);
                            setCitySearch("");
                          }
                        }}
                        onKeyDown={(event) => {
                          if (!["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)) return;
                          event.preventDefault();
                          const options = Array.from(event.currentTarget.querySelectorAll<HTMLElement>('[role="option"]'));
                          if (!options.length) return;
                          const current = options.indexOf(document.activeElement as HTMLElement);
                          const next = event.key === "Home" ? 0
                            : event.key === "End" ? options.length - 1
                            : event.key === "ArrowDown" ? (current + 1) % options.length
                            : (current - 1 + options.length) % options.length;
                          options[next]?.focus();
                        }}
                      >
                        <div className="sticky top-0 z-10 bg-pastel-bg pb-1.5">
                          <input
                            ref={citySearchRef}
                            type="search"
                            value={citySearch}
                            onChange={(event) => setCitySearch(event.target.value)}
                            placeholder={language === "en" ? "Search city or regency..." : "Cari kota atau kabupaten..."}
                            aria-label={language === "en" ? "Search city or regency" : "Cari kota atau kabupaten"}
                            className="w-full rounded-lg border border-plum-200 bg-white px-3 py-2 text-xs text-plum-900 placeholder:text-plum-800/70 focus:border-plum-600 focus:outline-none"
                          />
                        </div>
                        {filteredRegencies.map((regency) => {
                          const regencyMatches = `${regency.label} ${regencyLabel(regency.label)}`.toLowerCase().includes(normalizedSearch);
                          const expanded = normalizedSearch ? true : expandedRegency === regency.label;
                          const areas = normalizedSearch && !regencyMatches
                            ? regency.areas.filter((area) => `${area} ${cityLabel(area)}`.toLowerCase().includes(normalizedSearch))
                            : regency.areas;
                          return <div key={regency.label}>
                            <button
                              type="button"
                              aria-label={language === "en"
                                ? `${regencyLabel(regency.label)}, ${expanded ? "close" : "open"} city or area list`
                                : `${regency.label}, ${expanded ? "tutup" : "buka"} daftar kota atau area`}
                              aria-expanded={expanded}
                              onClick={() => toggleRegency(regency.label)}
                              className="flex min-h-11 w-full items-center justify-between rounded-lg px-3 py-2 text-left font-semibold hover:bg-pastel-pink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-plum-600"
                            >
                              <span className="min-w-0">
                                <span className="block font-semibold">{regencyLabel(regency.label)}</span>
                                <span className="mt-0.5 block text-[10px] font-normal text-plum-800/70">
                                  {language === "en" ? "Open cities / areas" : "Buka kota / area"}
                                </span>
                              </span>
                              <ChevronRight aria-hidden="true" className={`h-4 w-4 transition-transform ${expanded ? "rotate-90" : ""}`} />
                            </button>
                            {expanded ? <div role="listbox" aria-label={`${regencyLabel(regency.label)} areas`} className="border-l border-plum-200 ml-3">
                              {areas.map((area) => <button
                                key={area}
                                type="button"
                                role="option"
                                aria-selected={form.kabupaten === regency.label && form.kota === area}
                                onClick={() => selectCity(area, regency.label)}
                                className={`min-h-10 w-full rounded-lg px-4 py-2 text-left hover:bg-pastel-pink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-plum-600 ${form.kabupaten === regency.label && form.kota === area ? "bg-pastel-pink font-semibold" : ""}`}
                              >
                                <span className="block font-semibold">{area}</span>
                                <span className="mt-0.5 block text-[10px] font-normal text-plum-800/70">
                                  {regencyLabel(regency.label)}
                                </span>
                              </button>)}
                            </div> : null}
                          </div>;
                        })}
                        <div role="listbox" aria-label={language === "en" ? "Direct city options" : "Pilihan kota langsung"}>
                          {filteredDirectCities.map((city) => <button
                            key={city}
                            type="button"
                            role="option"
                            aria-selected={!form.kabupaten && form.kota === city}
                            onClick={() => selectCity(city)}
                            className={`min-h-10 w-full rounded-lg px-3 py-2 text-left hover:bg-pastel-pink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-plum-600 ${!form.kabupaten && form.kota === city ? "bg-pastel-pink font-semibold" : ""}`}
                          >
                            <span className="block font-semibold">{cityLabel(city)}</span>
                            <span className="mt-0.5 block text-[10px] font-normal text-plum-800/70">
                              {citySublabel(city)}
                            </span>
                          </button>)}
                        </div>
                        {!filteredRegencies.length && !filteredDirectCities.length ? <p className="px-3 py-4 text-center text-plum-800/70">
                          {language === "en" ? "No city or regency found." : "Kota atau kabupaten tidak ditemukan."}
                        </p> : null}
                      </div>
                    ) : null}
                  </div>
                </div>

                <div>
                  <label htmlFor="postal-code" className="block text-xs font-bold text-plum-900 mb-1">
                    Kode Pos
                  </label>
                  <input
                    id="postal-code"
                    type="text"
                    inputMode="numeric"
                    autoComplete="postal-code"
                    maxLength={10}
                    placeholder="Masukkan kode pos"
                    value={form.kodePos}
                    aria-invalid={Boolean(fieldErrors.kodePos)}
                    aria-describedby={fieldErrors.kodePos ? "postal-code-error" : undefined}
                    onChange={(e) => { setForm({ ...form, kodePos: e.target.value }); setFieldErrors((current) => ({ ...current, kodePos: "" })); }}
                    className={`w-full px-4 py-2.5 text-xs bg-pastel-bg border rounded-xl text-plum-900 focus:outline-hidden focus:ring-2 focus:ring-plum-500/30 focus:border-plum-600 ${fieldErrors.kodePos ? "border-red-400" : "border-plum-200"}`}
                  />
                  {fieldErrors.kodePos ? <p id="postal-code-error" role="alert" className="mt-1 text-[10px] font-semibold text-red-700">{fieldErrors.kodePos}</p> : null}
                </div>
              </div>

              <div className="rounded-xl border border-plum-100 bg-pastel-bg px-3.5 py-3 text-xs text-plum-900">
                <p className="font-bold">Pesanan dibuat dengan sistem pre-order</p>
                <p className="mt-1 text-plum-800">Rangkaian disiapkan dalam 3–5 hari. Tim kami akan mengatur pengiriman setelah pesanan siap.</p>
              </div>
            </div>
          </div>

          {/* 3. Metode Pembayaran (Figma Page 13 & 14) */}
          <div className="bg-white p-4 sm:p-5 rounded-3xl border border-plum-100 shadow-2xs space-y-3">
            <h2 className="text-base font-bold text-plum-900 flex items-center gap-2">
              <span>Metode Pembayaran</span>
            </h2>

            <div role="radiogroup" aria-label="Metode pembayaran" className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {[
                {
                  id: "transfer_bank",
                  icon: Building2,
                  title: "Transfer Bank",
                  subtitle: "BCA, BNI, BRI, Permata",
                },
                {
                  id: "qris",
                  icon: QrCode,
                  title: "QRIS",
                  subtitle: "GoPay, OVO, Dana, ShopeePay",
                },
              ].map((m) => {
                const IconComp = m.icon;
                const isSelected = form.metodePembayaran === m.id;
                return (
                  <label
                    key={m.id}
                    className={`flex min-h-11 items-start gap-3 p-3 rounded-2xl border cursor-pointer transition-colors ${
                      isSelected
                        ? "bg-pastel-pink border-plum-600 shadow-2xs"
                        : "bg-pastel-bg border-plum-100 hover:border-plum-300"
                    }`}
                  >
                    <input
                      type="radio"
                      name="paymentMethod"
                      value={m.id}
                      checked={isSelected}
                      onChange={() => setForm({ ...form, metodePembayaran: m.id })}
                      className="mt-1 accent-plum-700"
                    />
                    <div>
                      <div className="flex items-center gap-1.5 font-bold text-xs text-plum-900">
                        <IconComp className="w-4 h-4 text-plum-700" />
                        <span>{m.title}</span>
                      </div>
                      <p className="text-[11px] text-plum-800/70 mt-0.5">
                        {m.subtitle}
                      </p>
                    </div>
                  </label>
                );
              })}
            </div>
            {form.metodePembayaran === "transfer_bank" && (
              <fieldset className="pt-1">
                <legend className="mb-2 text-xs font-bold text-plum-900">Pilih bank virtual account</legend>
                <div className="grid grid-cols-2 gap-2">
                  {([
                    { id: "bca", name: "BCA", detail: "Bank Central Asia", logo: "/banks/bca.png" },
                    { id: "bni", name: "BNI", detail: "Bank Negara Indonesia", logo: "/banks/bni.png" },
                    { id: "bri", name: "BRI", detail: "Bank Rakyat Indonesia", logo: "/banks/bri.png" },
                    { id: "permata", name: "Permata", detail: "PermataBank", logo: "/banks/permata.png" },
                  ] as const).map((option) => (
                    <label key={option.id} className={`flex min-h-11 min-w-0 cursor-pointer items-center gap-2 rounded-2xl border px-2.5 py-3 transition-colors ${bank === option.id ? "border-plum-600 bg-pastel-pink" : "border-plum-200 bg-white hover:border-plum-400"}`}>
                      <input type="radio" name="virtualAccountBank" value={option.id} checked={bank === option.id} onChange={() => setBank(option.id)} className="accent-plum-700" />
                      <span className="relative h-9 w-16 shrink-0 overflow-hidden rounded-lg bg-pastel-bg">
                        <Image src={option.logo} alt={`Logo ${option.name}`} fill sizes="64px" className="object-contain" />
                      </span>
                      <span className="min-w-0"><span className="block text-xs font-bold text-plum-950">{option.name}</span><span className="mt-0.5 block text-[9px] leading-tight text-plum-800/70">{option.detail}</span></span>
                    </label>
                  ))}
                </div>
              </fieldset>
            )}
          </div>

          {/* 4. Catatan Pesanan */}
          <div className="bg-white p-4 sm:p-5 rounded-3xl border border-plum-100 shadow-2xs space-y-3">
            <h2 className="text-base font-bold text-plum-900">Catatan Pesanan</h2>
            <textarea
              rows={2}
              placeholder="Contoh: 'Tolong tuliskan selamat ulang tahun di kartu untuk Mama', atau permintaan khusus lainnya..."
              value={form.catatanPesanan}
              onChange={(e) => setForm({ ...form, catatanPesanan: e.target.value })}
              className="w-full p-3 text-xs bg-pastel-bg border border-plum-200 rounded-xl text-plum-900 focus:outline-hidden focus:ring-2 focus:ring-plum-500/30 focus:border-plum-600"
            />
          </div>
        </div>

        {/* Sidebar Ringkasan (Figma Page 14) */}
        <div className="lg:col-span-4 bg-white p-5 rounded-3xl border border-plum-100 shadow-sm space-y-5">
          <h2 className="text-base font-bold text-plum-900 border-b border-plum-50 pb-3">
            Ringkasan ({totalItems} item)
          </h2>

          <div className="space-y-3 max-h-60 overflow-y-auto pr-1">
            {items.map((it) => (
              <div key={it.product.id} className="flex items-center justify-between gap-3 text-xs">
                <div className="flex items-center gap-2.5">
                  <div className="relative w-10 h-10 rounded-lg overflow-hidden shrink-0 bg-pastel-pink">
                    <Image
                      src={it.product.gambar}
                      alt={it.product.nama}
                      fill
                      unoptimized={!canOptimizeProductImage(it.product.gambar)}
                      sizes="40px"
                      className="object-cover"
                    />
                  </div>
                  <div>
                    <p className="font-bold text-plum-900 line-clamp-1">{it.product.nama}</p>
                    <p className="text-[10px] text-plum-800/70">Qty: {it.quantity}</p>
                  </div>
                </div>
                <span className="font-semibold text-plum-900 whitespace-nowrap">
                  {formatRupiah(it.product.harga * it.quantity)}
                </span>
              </div>
            ))}
          </div>

          <div className="space-y-2 pt-3 border-t border-plum-100 text-xs text-plum-800/80">
            <div className="flex justify-between">
              <span>Subtotal</span>
              <span className="font-semibold text-plum-900">{formatRupiah(subtotal)}</span>
            </div>
            <div className="flex justify-between text-emerald-700 font-semibold">
              <span>Ongkos kirim</span>
              <span>GRATIS</span>
            </div>
            {potonganDiskon > 0 && (
              <div className="flex justify-between text-rose-600 font-semibold">
                <span>Diskon Kupon</span>
                <span>-{formatRupiah(potonganDiskon)}</span>
              </div>
            )}
            <div className="pt-2 border-t border-plum-100 flex justify-between items-center text-sm font-extrabold text-plum-900">
              <span>Total Tagihan</span>
              <span className="text-base text-plum-700">{formatRupiah(totalHarga)}</span>
            </div>
          </div>

          <div className="pt-1">
            {checkoutError ? <p role="alert" className="mb-2 rounded-xl bg-red-50 px-3 py-2 text-xs font-semibold text-red-800">{checkoutError}</p> : null}
            <MotionButton
              type="submit"
              disabled={isSubmitting}
              className="w-full py-3.5 rounded-full bg-plum-600 hover:bg-plum-700 disabled:bg-plum-300 text-white font-bold text-xs shadow-md transition-all ui-press"
            >
              {isSubmitting ? "Memproses..." : "Buat Pesanan"}
            </MotionButton>

          </div>

          <div className="flex items-center justify-center gap-1.5 text-[11px] text-plum-800/70">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            <span>Transaksi aman & terjamin</span>
          </div>
        </div>
      </div>
    </form>
  );
}
