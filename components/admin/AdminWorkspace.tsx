"use client";

import { useCallback, useEffect, useRef, useState, type ChangeEvent, type FormEvent, type KeyboardEvent, type PointerEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { Check, ChevronDown, ClipboardList, Edit3, Eye, Loader2, Package, Plus, Search, ShoppingBag, SlidersHorizontal, Trash2, TrendingUp, UsersRound, X } from "lucide-react";
import { motion, MotionConfig } from "motion/react";
import { useToast } from "@/components/ui/Toast";
import { formatRupiah } from "@/lib/utils";
import type { ProductCategory } from "@/types";
import {
  saveProduct,
  setProductActive,
  deleteProduct,
  updateOrderStatus,
  updatePaymentStatus,
  deleteCustomerAccount,
  setCustomerAdminRole,
  loadAdminCustomerCRMDetail,
  type ProductInput,
} from "@/app/admin/actions";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { useLanguage } from "@/components/language/LanguageProvider";
import { isAllowedProductImageUrl, maxProductImageSize, productImageBucket } from "@/lib/products/product-image";
import { CopyButton } from "@/components/ui/CopyButton";
import { MotionButton } from "@/components/ui/MotionButton";

export type AdminProduct = ProductInput & { isActive: boolean };
export type AdminOrder = {
  id: string;
  orderNumber: string;
  status: string;
  paymentStatus: "unpaid" | "paid" | "refunded" | "failed";
  paymentMethod: string;
  total: number;
  createdAt: string;
  deliveryAddress: string | null;
  deliveryCity: string | null;
  deliveryPostalCode: string | null;
  deliveryDate: string | null;
  deliveryTime: string | null;
  notes: string | null;
  customerName: string;
  customerEmail: string | null;
  customerPhone: string;
  items: { name: string; quantity: number; lineTotal: number }[];
};
export type AdminCustomer = {
  id: string;
  customerRecordId: string | null;
  authUserId: string | null;
  guestPhone: string | null;
  guestKey: string | null;
  accountType: "registered" | "guest";
  name: string;
  email: string | null;
  phone: string;
  createdAt: string;
  orderCount: number;
  totalSpent: number;
  lastOrderAt: string | null;
  isAdmin: boolean;
  isPrimaryAdmin: boolean;
};

const categories: ProductCategory[] = ["Anniversary", "Ulang Tahun", "Wisuda", "Pernikahan", "Bela Sungkawa", "Ucapan"];
const blankProduct: ProductInput = {
  slug: "", nama: "", kategori: [], harga: 0, hargaAsli: null, label: null,
  gambar: "", deskripsi: "", maknaBunga: "", isiPaket: [], pilihanKustomisasi: [], stockQuantity: 0, stockTracked: true,
};
const orderStatusLabel: Record<string, string> = {
  pending_confirmation: "Menunggu konfirmasi",
  confirmed: "Dikonfirmasi",
  preparing: "Disiapkan",
  completed: "Selesai",
  cancelled: "Dibatalkan",
  failed: "Gagal",
};
const orderStatusTone: Record<string, { text: string; badge: string }> = {
  pending_confirmation: { text: "text-amber-800", badge: "bg-amber-100 text-amber-900" },
  confirmed: { text: "text-emerald-800", badge: "bg-emerald-100 text-emerald-900" },
  preparing: { text: "text-sky-800", badge: "bg-sky-100 text-sky-900" },
  completed: { text: "text-emerald-800", badge: "bg-emerald-100 text-emerald-900" },
  cancelled: { text: "text-red-800", badge: "bg-red-100 text-red-900" },
  failed: { text: "text-red-800", badge: "bg-red-100 text-red-900" },
};
const paymentStatusLabel: Record<AdminOrder["paymentStatus"], string> = {
  unpaid: "Belum dibayar",
  paid: "Dibayar",
  refunded: "Dikembalikan",
  failed: "Gagal",
};
const paymentStatusTone: Record<AdminOrder["paymentStatus"], string> = {
  unpaid: "bg-amber-100 text-amber-900",
  paid: "bg-emerald-100 text-emerald-900",
  refunded: "bg-slate-100 text-slate-800",
  failed: "bg-red-100 text-red-900",
};
const nextOrderStatuses: Record<string, string[]> = {
  pending_confirmation: ["confirmed", "cancelled"],
  confirmed: ["preparing", "cancelled"],
  preparing: ["completed", "cancelled"],
  completed: [],
  cancelled: [],
};
const orderStatusActionLabel: Record<string, string> = {
  confirmed: "Konfirmasi pesanan",
  preparing: "Mulai siapkan",
  completed: "Tandai selesai",
  cancelled: "Batalkan pesanan",
};
const orderActionClass = "inline-flex min-h-11 items-center justify-center gap-1.5 rounded-lg px-3 text-[11px] font-semibold transition-all active:scale-[0.98] pointer-fine:min-h-8 focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-60";

type AdminView = "overview" | "orders" | "products" | "customers";
type AdminOverview = {
  orderCount: number;
  activeProductCount: number;
  customerCount: number;
  pendingOrderCount: number;
  activeCustomerCount: number;
  repeatCustomerCount: number;
  newCustomerCount: number;
  recentCustomers: { name: string; email: string | null; phone: string; createdAt: string }[];
  charts: Record<"daily" | "weekly" | "monthly", { label: string; detail: string; count: number; productCount: number; stockReducedCount: number }[]>;
};

export function AdminWorkspace({ view, products = [], orders = [], customers = [], overview, orderPage, orderQuery = "", orderStatus = "all", orderPayment = "all", canManageRoles = false, canDemotePrimary = false }: {
  view: AdminView;
  products?: AdminProduct[];
  orders?: AdminOrder[];
  customers?: AdminCustomer[];
  canManageRoles?: boolean;
  canDemotePrimary?: boolean;
  overview?: AdminOverview;
  orderPage?: { orders: AdminOrder[]; count: number; page: number; pageSize: number };
  orderQuery?: string;
  orderStatus?: string;
  orderPayment?: string;
}) {
  const router = useRouter();
  const { language } = useLanguage();
  const dateLocale = language === "en" ? "en-US" : "id-ID";
  const { showToast } = useToast();
  const [productDraft, setProductDraft] = useState<ProductInput | null>(null);
  const [productImageLoadError, setProductImageLoadError] = useState(false);
  const [stagedImagePath, setStagedImagePath] = useState<string | null>(null);
  const [stagedImageUrl, setStagedImageUrl] = useState<string | null>(null);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [orderOverrides, setOrderOverrides] = useState<Record<string, Partial<AdminOrder>>>({});
  const [productOverrides, setProductOverrides] = useState<Record<string, Partial<AdminProduct>>>({});
  const [deletedProductIds, setDeletedProductIds] = useState<Set<string>>(new Set());
  const [pendingProduct, setPendingProduct] = useState<AdminProduct | null>(null);
  const [dialogError, setDialogError] = useState("");
  const [productFormError, setProductFormError] = useState("");
  const [saving, setSaving] = useState(false);
  const [orderSearch, setOrderSearch] = useState(orderQuery);
  const [orderStatusFilter, setOrderStatusFilter] = useState(orderStatus);
  const [orderPaymentFilter, setOrderPaymentFilter] = useState(orderPayment);
  const [liveOrderPage, setLiveOrderPage] = useState(orderPage);
  const [loadingOrders, setLoadingOrders] = useState(false);
  const orderSearchInitialized = useRef(false);
  const orderAbortRef = useRef<AbortController | null>(null);
  const orderFiltersRef = useRef({ q: orderQuery, status: orderStatus, payment: orderPayment, page: orderPage?.page ?? 1 });
  orderFiltersRef.current = { q: orderSearch, status: orderStatusFilter, payment: orderPaymentFilter, page: liveOrderPage?.page ?? 1 };
  const [customerSearch, setCustomerSearch] = useState("");
  const [customerQuery, setCustomerQuery] = useState("");
  const [customerFilter, setCustomerFilter] = useState<"all" | "admins" | "users">("all");
  const [accountFilter, setAccountFilter] = useState<"all" | "registered" | "guest">("all");
  const [orderFilter, setOrderFilter] = useState<"all" | "with" | "without">("all");
  const [customerFilterOpen, setCustomerFilterOpen] = useState(false);
  const customerFilterRef = useRef<HTMLDivElement | null>(null);
  const [customerPage, setCustomerPage] = useState(1);
  const [customerDetailTarget, setCustomerDetailTarget] = useState<AdminCustomer | null>(null);
  const [customerDetail, setCustomerDetail] = useState<Awaited<ReturnType<typeof loadAdminCustomerCRMDetail>> | null>(null);
  const [loadingCustomerDetail, setLoadingCustomerDetail] = useState(false);
  const [customerDetailError, setCustomerDetailError] = useState("");
  const [customerOverrides, setCustomerOverrides] = useState<Record<string, Partial<AdminCustomer>>>({});
  const [deletedCustomerIds, setDeletedCustomerIds] = useState<Set<string>>(new Set());
  const customersRef = useRef(customers);
  customersRef.current = customers;
  const [customerToDelete, setCustomerToDelete] = useState<AdminCustomer | null>(null);
  const [productToDelete, setProductToDelete] = useState<AdminProduct | null>(null);
  const deleteTargetId = customerToDelete?.id ?? productToDelete?.id;
  const [deleteHoldProgress, setDeleteHoldProgress] = useState(0);
  const [customerToChangeRole, setCustomerToChangeRole] = useState<AdminCustomer | null>(null);
  const [selectedRole, setSelectedRole] = useState<"user" | "admin" | "primary">("user");
  const [roleHoldProgress, setRoleHoldProgress] = useState(0);
  const [chartRange, setChartRange] = useState<"daily" | "weekly" | "monthly">("weekly");
  const [chartType, setChartType] = useState<"bar" | "line" | "area" | "step" | "donut">("bar");
  const [pendingOrderPulse, setPendingOrderPulse] = useState(0);
  const deleteHoldInterval = useRef<ReturnType<typeof setInterval> | null>(null);
  const deleteHoldStartedAt = useRef(0);
  const deleteHoldCompleted = useRef(false);
  const roleHoldInterval = useRef<ReturnType<typeof setInterval> | null>(null);
  const roleHoldStartedAt = useRef(0);
  const roleHoldCompleted = useRef(false);
  const roleDialogRef = useRef<HTMLElement | null>(null);
  const deleteDialogRef = useRef<HTMLElement | null>(null);
  const customerDetailDialogRef = useRef<HTMLElement | null>(null);
  const previousDialogFocus = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!customerFilterOpen) return;
    const closeOnOutsideClick = (event: MouseEvent) => {
      if (!customerFilterRef.current?.contains(event.target as Node)) setCustomerFilterOpen(false);
    };
    const closeOnEscape = (event: globalThis.KeyboardEvent) => {
      if (event.key === "Escape") setCustomerFilterOpen(false);
    };
    document.addEventListener("mousedown", closeOnOutsideClick);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("mousedown", closeOnOutsideClick);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [customerFilterOpen]);
  const previousCustomerDetailFocus = useRef<HTMLElement | null>(null);
  const customerDetailRequestRef = useRef(0);

  const closeCustomerDetail = useCallback(() => {
    customerDetailRequestRef.current += 1;
    setCustomerDetailTarget(null);
    setCustomerDetail(null);
    setCustomerDetailError("");
    setLoadingCustomerDetail(false);
    window.requestAnimationFrame(() => previousCustomerDetailFocus.current?.focus());
  }, []);

  useEffect(() => () => {
    if (deleteHoldInterval.current) clearInterval(deleteHoldInterval.current);
    if (roleHoldInterval.current) clearInterval(roleHoldInterval.current);
  }, []);

  useEffect(() => {
    if (!productDraft) return;
    const closeOnEscape = (event: globalThis.KeyboardEvent) => {
      if (event.key === "Escape" && !saving && !uploadingImage) void closeProductDraft();
    };
    document.addEventListener("keydown", closeOnEscape);
    return () => document.removeEventListener("keydown", closeOnEscape);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [productDraft, saving, uploadingImage]);

  useEffect(() => {
    if (!deleteTargetId) return;
    const closeOnEscape = (event: globalThis.KeyboardEvent) => {
      if (event.key === "Escape" && busyId !== deleteTargetId) {
        if (deleteHoldInterval.current) clearInterval(deleteHoldInterval.current);
        deleteHoldInterval.current = null;
        deleteHoldStartedAt.current = 0;
        deleteHoldCompleted.current = false;
        setDeleteHoldProgress(0);
        closeDeleteDialog();
      }
    };
    document.addEventListener("keydown", closeOnEscape);
    return () => document.removeEventListener("keydown", closeOnEscape);
  }, [deleteTargetId, busyId]);

  useEffect(() => {
    if (!customerToChangeRole) return;
    const closeOnEscape = (event: globalThis.KeyboardEvent) => {
      if (event.key !== "Escape" || busyId === customerToChangeRole.id) return;
      if (roleHoldInterval.current) clearInterval(roleHoldInterval.current);
      roleHoldInterval.current = null;
      roleHoldStartedAt.current = 0;
      roleHoldCompleted.current = false;
      setRoleHoldProgress(0);
      closeCustomerRoleDialog();
    };
    document.addEventListener("keydown", closeOnEscape);
    return () => document.removeEventListener("keydown", closeOnEscape);
  }, [customerToChangeRole, busyId]);

  useEffect(() => {
    if (!customerToChangeRole && !deleteTargetId) return;
    const dialog = customerToChangeRole ? roleDialogRef.current : deleteDialogRef.current;
    window.requestAnimationFrame(() => dialog?.querySelector<HTMLElement>("select:not([disabled]), button:not([disabled])")?.focus());
  }, [customerToChangeRole, deleteTargetId]);

  useEffect(() => {
    if (!customerDetailTarget) return;
    const closeOnEscape = (event: globalThis.KeyboardEvent) => {
      if (event.key === "Escape") closeCustomerDetail();
    };
    document.addEventListener("keydown", closeOnEscape);
    window.requestAnimationFrame(() => customerDetailDialogRef.current?.querySelector<HTMLElement>("button:not([disabled])")?.focus());
    return () => document.removeEventListener("keydown", closeOnEscape);
  }, [customerDetailTarget, closeCustomerDetail]);

  async function fetchOrders(q: string, status: string, payment: string, page = 1, syncUrl = true) {
    orderAbortRef.current?.abort();
    const controller = new AbortController();
    orderAbortRef.current = controller;
    const params = new URLSearchParams();
    if (q.trim()) params.set("q", q.trim());
    if (status !== "all") params.set("status", status);
    if (payment !== "all") params.set("payment", payment);
    if (page > 1) params.set("page", String(page));
    const qs = params.toString();
    if (syncUrl) {
      window.history.replaceState(null, "", qs ? `/admin/pesanan?${qs}` : "/admin/pesanan");
    }
    setLoadingOrders(true);
    try {
      const res = await fetch(`/api/admin/orders${qs ? `?${qs}` : ""}`, { signal: controller.signal });
      if (!res.ok) return;
      const data = (await res.json()) as { orders: AdminOrder[]; count: number; page: number; pageSize: number };
      setLiveOrderPage(data);
    } catch (err) {
      if ((err as { name?: string })?.name !== "AbortError") {
        showToast("Gagal memuat pesanan.", "error");
      }
    } finally {
      if (orderAbortRef.current === controller) setLoadingOrders(false);
    }
  }

  useEffect(() => {
    if (view !== "orders") return;
    if (!orderSearchInitialized.current) {
      orderSearchInitialized.current = true;
      return;
    }
    const timer = setTimeout(() => {
      void fetchOrders(orderSearch, orderStatusFilter, orderPaymentFilter, 1);
    }, 250);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [orderSearch, orderStatusFilter, orderPaymentFilter, view]);

  useEffect(() => {
    const supabase = createSupabaseBrowserClient();
    const channel = supabase.channel("admin-order-product-realtime")
      .on("postgres_changes", { event: "*", schema: "public", table: "orders" }, (payload) => {
        const row = (payload.eventType === "DELETE" ? payload.old : payload.new) as { id?: string; status?: string; payment_status?: AdminOrder["paymentStatus"] };
        if (!row.id) return;
        if (payload.eventType === "INSERT" && row.status === "pending_confirmation") {
          setPendingOrderPulse((current) => current + 1);
        }
        if (payload.eventType === "UPDATE") {
          setOrderOverrides((current) => ({
            ...current,
            [row.id!]: {
              ...current[row.id!],
              ...(row.status ? { status: row.status } : {}),
              ...(row.payment_status ? { paymentStatus: row.payment_status } : {}),
            },
          }));
        }
        if (view === "orders") {
          const current = orderFiltersRef.current;
          void fetchOrders(current.q, current.status, current.payment, current.page, false);
        }
        // Keep overview metrics, charts, and sidebar counts in sync with order changes.
        router.refresh();
      })
      .on("postgres_changes", { event: "*", schema: "public", table: "customers" }, (payload) => {
        const row = (payload.eventType === "DELETE" ? payload.old : payload.new) as { auth_user_id?: string; full_name?: string; email?: string | null; phone?: string | null };
        if (!row.auth_user_id) return;
        if (payload.eventType === "INSERT") {
          router.refresh();
          return;
        }
        if (payload.eventType === "DELETE") {
          setDeletedCustomerIds((current) => new Set(current).add(row.auth_user_id!));
          return;
        }
        setCustomerOverrides((current) => ({
          ...current,
          [row.auth_user_id!]: {
            ...current[row.auth_user_id!],
            ...(row.full_name ? { name: row.full_name } : {}),
            ...(row.email !== undefined ? { email: row.email } : {}),
            ...(row.phone !== undefined ? { phone: row.phone ?? "—" } : {}),
          },
        }));
      })
      .on("postgres_changes", { event: "*", schema: "public", table: "admin_users" }, (payload) => {
        const row = (payload.eventType === "DELETE" ? payload.old : payload.new) as { email?: string; is_primary_admin?: boolean };
        if (!row.email) return;
        if (payload.eventType === "INSERT") {
          router.refresh();
          return;
        }
        const customer = customersRef.current.find((item) => item.email?.toLowerCase() === row.email?.toLowerCase());
        if (!customer) return;
        setCustomerOverrides((current) => ({
          ...current,
          [customer.id]: {
            ...current[customer.id],
            isAdmin: payload.eventType !== "DELETE",
            isPrimaryAdmin: payload.eventType !== "DELETE" && Boolean(row.is_primary_admin),
          },
        }));
      })
      .on("postgres_changes", { event: "*", schema: "public", table: "products" }, (payload) => {
        const row = (payload.eventType === "DELETE" ? payload.old : payload.new) as { id?: string; is_active?: boolean };
        if (!row.id) return;
        if (payload.eventType === "INSERT") {
          router.refresh();
          return;
        }
        if (payload.eventType === "DELETE") {
          setDeletedProductIds((current) => new Set(current).add(row.id!));
          return;
        }
        if (typeof row.is_active !== "boolean") return;
        setProductOverrides((current) => ({
          ...current,
          [row.id!]: { ...current[row.id!], isActive: row.is_active },
        }));
        router.refresh();
      })
      .subscribe();
    return () => { void supabase.removeChannel(channel); };
  }, [router]);

  async function submitProduct(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!productDraft) return;
    setSaving(true);
    setProductFormError("");
    showToast(productDraft.id ? "Menyimpan perubahan produk…" : "Menambahkan produk…", "info");
    const previousProduct = productDraft.id ? products.find((product) => product.id === productDraft.id) : undefined;
    if (productDraft.id) {
      setProductOverrides((current) => ({
        ...current,
        [productDraft.id!]: {
          ...current[productDraft.id!],
          slug: productDraft.slug,
          nama: productDraft.nama,
          kategori: productDraft.kategori as ProductCategory[],
          harga: productDraft.harga,
          hargaAsli: productDraft.hargaAsli ?? null,
          label: productDraft.label ?? null,
          gambar: productDraft.gambar,
          deskripsi: productDraft.deskripsi,
          maknaBunga: productDraft.maknaBunga,
          isiPaket: productDraft.isiPaket,
          pilihanKustomisasi: productDraft.pilihanKustomisasi,
          stockQuantity: productDraft.stockQuantity,
          stockTracked: productDraft.stockTracked,
        },
      }));
    } else {
      setPendingProduct({
        id: `pending-${crypto.randomUUID()}`,
        slug: productDraft.slug,
        nama: productDraft.nama,
        kategori: productDraft.kategori as ProductCategory[],
        harga: productDraft.harga,
        hargaAsli: productDraft.hargaAsli ?? null,
        label: productDraft.label ?? null,
        gambar: productDraft.gambar,
        deskripsi: productDraft.deskripsi,
        maknaBunga: productDraft.maknaBunga,
        isiPaket: productDraft.isiPaket,
        pilihanKustomisasi: productDraft.pilihanKustomisasi,
        stockQuantity: productDraft.stockQuantity,
        stockTracked: productDraft.stockTracked,
        isActive: true,
      });
    }
    try {
      const result = await saveProduct(productDraft);
      showToast(result.message, result.success ? "success" : "error");
      if (!result.success) setProductFormError(/nama produk|nama/i.test(result.message)
        ? "Nama produk harus 2–120 karakter."
        : /slug/i.test(result.message)
          ? "Slug URL sudah digunakan atau tidak valid."
        : /stok/i.test(result.message)
          ? "Jumlah stok tidak valid."
          : /gambar|foto|url/i.test(result.message)
            ? "URL atau foto produk tidak valid."
            : result.message);
      if (result.success) {
        if (stagedImagePath && productDraft.gambar !== stagedImageUrl) {
          void createSupabaseBrowserClient().storage.from(productImageBucket).remove([stagedImagePath]).catch(() => {});
        }
        setProductDraft(null);
        setProductFormError("");
        setStagedImagePath(null);
        setStagedImageUrl(null);
        setPendingProduct(null);
        if (productDraft.id) {
          setProductOverrides((current) => {
            const next = { ...current };
            delete next[productDraft.id!];
            return next;
          });
        }
        if (productDraft.id) {
          setProductOverrides((current) => {
            const next = { ...current };
            delete next[productDraft.id!];
            return next;
          });
        }
        router.refresh();
      } else if (previousProduct) {
        setProductOverrides((current) => ({ ...current, [previousProduct.id!]: previousProduct }));
        setPendingProduct(null);
      } else {
        setPendingProduct(null);
      }
    } catch {
      setProductFormError("Produk gagal disimpan. Periksa koneksi dan coba lagi.");
      showToast("Produk gagal disimpan. Periksa koneksi dan coba lagi.", "error");
      setPendingProduct(null);
      if (previousProduct) {
        setProductOverrides((current) => ({ ...current, [previousProduct.id!]: previousProduct }));
      }
    } finally {
      setSaving(false);
    }
  }

  function editProduct(product: ProductInput) {
    setProductDraft({ ...product });
    setProductImageLoadError(false);
    setStagedImagePath(null);
    setStagedImageUrl(null);
  }

  async function closeProductDraft() {
    if (stagedImagePath) await createSupabaseBrowserClient().storage.from(productImageBucket).remove([stagedImagePath]);
    setProductDraft(null);
    setProductFormError("");
    setStagedImagePath(null);
    setStagedImageUrl(null);
  }

  async function uploadProductImage(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file || !productDraft) return;
    if (!["image/jpeg", "image/png", "image/webp", "image/avif"].includes(file.type) || file.size > maxProductImageSize) {
      showToast("Pilih JPG, PNG, WebP, atau AVIF dengan ukuran maksimal 5 MB.", "error");
      return;
    }

    setUploadingImage(true);
    try {
      const supabase = createSupabaseBrowserClient();
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        showToast("Sesi admin tidak ditemukan. Silakan masuk kembali.", "error");
        return;
      }
      const extension = file.type === "image/jpeg" ? "jpg" : file.type.split("/")[1];
      const path = `${user.id}/${crypto.randomUUID()}.${extension}`;
      const { error } = await supabase.storage.from(productImageBucket).upload(path, file, {
        cacheControl: "31536000",
        contentType: file.type,
        upsert: false,
      });
      if (error) {
        showToast("Foto produk gagal diunggah. Pastikan migrasi storage sudah dijalankan.", "error");
        return;
      }

      const { data: { publicUrl } } = supabase.storage.from(productImageBucket).getPublicUrl(path);
      if (stagedImagePath) await supabase.storage.from(productImageBucket).remove([stagedImagePath]);
      setProductImageLoadError(false);
      setStagedImagePath(path);
      setStagedImageUrl(publicUrl);
      setProductDraft((current) => current ? { ...current, gambar: publicUrl } : current);
      showToast("Foto diunggah. Simpan produk untuk menerapkan perubahan.", "success");
    } catch {
      showToast("Foto produk gagal diunggah. Periksa koneksi dan coba lagi.", "error");
    } finally {
      setUploadingImage(false);
    }
  }

  async function changeOrderStatus(orderId: string, status: string) {
    const previous = orderOverrides[orderId]?.status ?? orders.find((order) => order.id === orderId)?.status;
    setOrderOverrides((current) => ({ ...current, [orderId]: { ...current[orderId], status } }));
    setBusyId(orderId);
    showToast("Memperbarui status pesanan…", "info");
    try {
      const result = await updateOrderStatus(orderId, status);
      showToast(result.message, result.success ? "success" : "error");
      if (result.success) router.refresh();
      else if (previous) setOrderOverrides((current) => ({ ...current, [orderId]: { ...current[orderId], status: previous } }));
    } catch {
      showToast("Status pesanan gagal diperbarui. Periksa koneksi dan coba lagi.", "error");
      if (previous) setOrderOverrides((current) => ({ ...current, [orderId]: { ...current[orderId], status: previous } }));
    } finally {
      setBusyId(null);
    }
  }

  async function changePaymentStatus(orderId: string, status: "unpaid" | "paid") {
    const reason = window.prompt("Alasan perubahan status pembayaran (3-300 karakter):", status === "paid" ? "Verifikasi transfer manual" : "Koreksi status pembayaran");
    if (!reason || reason.trim().length < 3 || reason.trim().length > 300) {
      if (reason !== null) showToast("Alasan perubahan status wajib diisi (3-300 karakter).", "error");
      return;
    }
    const previous = orderOverrides[orderId]?.paymentStatus ?? orders.find((order) => order.id === orderId)?.paymentStatus;
    setOrderOverrides((current) => ({ ...current, [orderId]: { ...current[orderId], paymentStatus: status } }));
    setBusyId(orderId);
    showToast("Memperbarui status pembayaran…", "info");
    const result = await updatePaymentStatus(orderId, status, reason.trim());
    setBusyId(null);
    showToast(result.message, result.success ? "success" : "error");
    if (result.success) router.refresh();
    else if (previous) setOrderOverrides((current) => ({ ...current, [orderId]: { ...current[orderId], paymentStatus: previous } }));
  }

  async function toggleProduct(product: AdminProduct) {
    const previous = product.isActive;
    setProductOverrides((current) => ({ ...current, [product.id ?? ""]: { ...current[product.id ?? ""], isActive: !previous } }));
    setBusyId(product.id ?? "");
    showToast(previous ? "Menonaktifkan produk…" : "Mengaktifkan produk…", "info");
    const result = await setProductActive(product.id ?? "", !product.isActive);
    setBusyId(null);
    showToast(result.message, result.success ? "success" : "error");
    if (result.success) router.refresh();
    else setProductOverrides((current) => ({ ...current, [product.id ?? ""]: { ...current[product.id ?? ""], isActive: previous } }));
  }

  async function removeProduct(product: AdminProduct) {
    if (!product.id) return;
    setBusyId(product.id);
    showToast("Menghapus produk…", "info");
    const result = await deleteProduct(product.id);
    setBusyId(null);
    showToast(result.message, result.success ? "success" : "error");
    if (result.success) {
      setDeletedProductIds((current) => new Set(current).add(product.id!));
      closeDeleteDialog();
      router.refresh();
    } else {
      setDialogError(result.message);
      deleteHoldCompleted.current = false;
      deleteHoldStartedAt.current = 0;
      setDeleteHoldProgress(0);
    }
  }

  function closeDeleteDialog() {
    if (deleteHoldInterval.current) clearInterval(deleteHoldInterval.current);
    deleteHoldInterval.current = null;
    deleteHoldStartedAt.current = 0;
    deleteHoldCompleted.current = false;
    setDeleteHoldProgress(0);
    setDialogError("");
    setCustomerToDelete(null);
    setProductToDelete(null);
    window.requestAnimationFrame(() => previousDialogFocus.current?.focus());
  }

  async function deleteCustomer(customer: AdminCustomer) {
    setBusyId(customer.id);
    showToast("Menghapus akun…", "info");
    const result = await deleteCustomerAccount(customer.id);
    setBusyId(null);
    showToast(result.message, result.success ? "success" : "error");
    if (result.success) {
      setDeletedCustomerIds((current) => new Set(current).add(customer.id));
      closeDeleteDialog();
      router.refresh();
    } else {
      setDialogError(result.message);
      deleteHoldCompleted.current = false;
      deleteHoldStartedAt.current = 0;
      setDeleteHoldProgress(0);
    }
  }

  async function confirmCustomerAdminRoleChange(customer: AdminCustomer) {
    const nextIsAdmin = selectedRole === "admin";
    const previousIsAdmin = customer.isAdmin;
    const previousIsPrimaryAdmin = customer.isPrimaryAdmin;
    setCustomerOverrides((current) => ({
      ...current,
      [customer.id]: { ...current[customer.id], isAdmin: nextIsAdmin, isPrimaryAdmin: false },
    }));
    showToast("Memperbarui role…", "info");
    setBusyId(customer.id);
    const result = await setCustomerAdminRole(customer.id, nextIsAdmin);
    setBusyId(null);
    showToast(result.message, result.success ? "success" : "error");
    if (result.success) {
      closeCustomerRoleDialog();
      router.refresh();
    } else {
      setDialogError(result.message);
      setCustomerOverrides((current) => ({
        ...current,
        [customer.id]: { ...current[customer.id], isAdmin: previousIsAdmin, isPrimaryAdmin: previousIsPrimaryAdmin },
      }));
    }

  }

  async function openCustomerDetail(customer: AdminCustomer) {
    const requestId = ++customerDetailRequestRef.current;
    setCustomerDetailTarget(customer);
    setCustomerDetail(null);
    setCustomerDetailError("");
    setLoadingCustomerDetail(true);
    try {
      const detail = await loadAdminCustomerCRMDetail(customer.customerRecordId, customer.guestKey);
      if (requestId !== customerDetailRequestRef.current) return;
      setCustomerDetail(detail);
    } catch {
      if (requestId !== customerDetailRequestRef.current) return;
      setCustomerDetailError("Detail pelanggan gagal dimuat.");
    } finally {
      if (requestId === customerDetailRequestRef.current) setLoadingCustomerDetail(false);
    }
  }

  async function loadCustomerDetailPage(page: number) {
    if (!customerDetailTarget) return;
    const requestId = ++customerDetailRequestRef.current;
    setLoadingCustomerDetail(true);
    setCustomerDetailError("");
    try {
      const detail = await loadAdminCustomerCRMDetail(customerDetailTarget.customerRecordId, customerDetailTarget.guestKey, page);
      if (requestId !== customerDetailRequestRef.current) return;
      setCustomerDetail(detail);
    } catch {
      if (requestId !== customerDetailRequestRef.current) return;
      setCustomerDetailError("Detail pelanggan gagal dimuat.");
    } finally {
      if (requestId === customerDetailRequestRef.current) setLoadingCustomerDetail(false);
    }
  }

  function closeCustomerRoleDialog() {
    if (roleHoldInterval.current) clearInterval(roleHoldInterval.current);
    roleHoldInterval.current = null;
    roleHoldStartedAt.current = 0;
    roleHoldCompleted.current = false;
    setRoleHoldProgress(0);
    setDialogError("");
    setCustomerToChangeRole(null);
    window.requestAnimationFrame(() => previousDialogFocus.current?.focus());
  }

  function startCustomerRoleHold(customer: AdminCustomer) {
    if (busyId === customer.id || roleHoldInterval.current || roleHoldCompleted.current || (customer.isPrimaryAdmin ? selectedRole === "primary" : (selectedRole === "admin") === customer.isAdmin)) return;
    roleHoldStartedAt.current = Date.now();
    roleHoldInterval.current = setInterval(() => {
      const progress = Math.min(1, (Date.now() - roleHoldStartedAt.current) / 2400);
      setRoleHoldProgress(progress);
      if (progress >= 1) {
        if (roleHoldInterval.current) clearInterval(roleHoldInterval.current);
        roleHoldInterval.current = null;
        roleHoldCompleted.current = true;
        void confirmCustomerAdminRoleChange(customer);
      }
    }, 24);
  }

  function stopCustomerRoleHold() {
    if (roleHoldCompleted.current) return;
    if (roleHoldInterval.current) clearInterval(roleHoldInterval.current);
    roleHoldInterval.current = null;
    roleHoldStartedAt.current = 0;
    setRoleHoldProgress(0);
  }

  function handleRolePointerDown(event: PointerEvent<HTMLButtonElement>, customer: AdminCustomer) {
    event.preventDefault();
    startCustomerRoleHold(customer);
  }

  function handleRoleKeyDown(event: KeyboardEvent<HTMLButtonElement>, customer: AdminCustomer) {
    if (event.key !== " " && event.key !== "Enter") return;
    event.preventDefault();
    if (!event.repeat) startCustomerRoleHold(customer);
  }

  function startDeleteHold(id: string, onComplete: () => void) {
    if (busyId === id || deleteHoldInterval.current || deleteHoldCompleted.current) return;
    deleteHoldStartedAt.current = Date.now();
    deleteHoldInterval.current = setInterval(() => {
      const progress = Math.min(1, (Date.now() - deleteHoldStartedAt.current) / 2700);
      setDeleteHoldProgress(progress);
      if (progress >= 1) {
        if (deleteHoldInterval.current) clearInterval(deleteHoldInterval.current);
        deleteHoldInterval.current = null;
        deleteHoldCompleted.current = true;
        onComplete();
      }
    }, 24);
  }

  function stopDeleteHold() {
    if (deleteHoldCompleted.current) return;
    if (deleteHoldInterval.current) clearInterval(deleteHoldInterval.current);
    deleteHoldInterval.current = null;
    deleteHoldStartedAt.current = 0;
    setDeleteHoldProgress(0);
  }

  function confirmDeleteTarget() {
    if (productToDelete) void removeProduct(productToDelete);
    else if (customerToDelete) void deleteCustomer(customerToDelete);
  }

  function trapDialogFocus(event: React.KeyboardEvent<HTMLElement>) {
    if (event.key !== "Tab") return;
    const elements = Array.from(event.currentTarget.querySelectorAll<HTMLElement>("button:not([disabled]), select:not([disabled]), input:not([disabled])"));
    if (!elements.length) return;
    const first = elements[0];
    const last = elements[elements.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  const effectiveCustomers = customers
    .filter((customer) => !deletedCustomerIds.has(customer.id))
    .map((customer) => ({ ...customer, ...customerOverrides[customer.id] }));
  const visibleCustomers = effectiveCustomers.filter((customer) => {
    const matchesSearch = `${customer.name} ${customer.email ?? ""} ${customer.phone}`.toLowerCase().includes(customerSearch.trim().toLowerCase());
    const matchesRole = customerFilter === "all" || (customerFilter === "admins" ? customer.isAdmin : !customer.isAdmin);
    const matchesAccount = accountFilter === "all" || customer.accountType === accountFilter;
    const matchesOrders = orderFilter === "all" || (orderFilter === "with" ? customer.orderCount > 0 : customer.orderCount === 0);
    return matchesSearch && matchesRole && matchesAccount && matchesOrders;
  });
  const customerPageSize = 25;
  const customerPageCount = Math.max(1, Math.ceil(visibleCustomers.length / customerPageSize));
  const effectiveCustomerPage = Math.min(customerPage, customerPageCount);
  const pagedCustomers = visibleCustomers.slice((effectiveCustomerPage - 1) * customerPageSize, effectiveCustomerPage * customerPageSize);

  useEffect(() => {
    const timer = window.setTimeout(() => setCustomerSearch(customerQuery), 180);
    return () => window.clearTimeout(timer);
  }, [customerQuery]);
  const activeOrders = view === "orders" && liveOrderPage ? liveOrderPage.orders : orders;
  const effectiveOrders = activeOrders.map((order) => ({ ...order, ...orderOverrides[order.id] }));
  const effectiveProducts = [
    ...(pendingProduct ? [pendingProduct] : []),
    ...products
      .filter((product) => !deletedProductIds.has(product.id ?? ""))
      .map((product) => ({ ...product, ...productOverrides[product.id ?? ""] })),
  ];
  const visibleOrders = effectiveOrders;
  const isPromotingRoleChange = selectedRole === "admin" && !customerToChangeRole?.isAdmin;
  const roleChanged = Boolean(customerToChangeRole && (customerToChangeRole.isPrimaryAdmin ? selectedRole !== "primary" : (selectedRole === "admin") !== customerToChangeRole.isAdmin));
  const productImagePreview = (() => {
    if (!productDraft?.gambar) return null;
    try {
      return isAllowedProductImageUrl(productDraft.gambar, new URL(productDraft.gambar)) ? productDraft.gambar : null;
    } catch {
      return null;
    }
  })();

  return (
    <>
      {view === "overview" && overview ? <>
      <section id="ringkasan" aria-label="Ringkasan toko">
        <div className="mb-3 flex items-end justify-between gap-3 sm:mb-5">
          <p className="text-xs text-plum-800/75">Performa dan aktivitas terbaru dari Supabase.</p>
          <span className="shrink-0 rounded-full bg-emerald-100 px-3 py-1.5 text-[10px] font-bold text-emerald-800">Data tersinkron</span>
        </div>
        <div role="region" aria-label="Metrik utama toko" className="-mx-1 flex snap-x snap-mandatory gap-3 overflow-x-auto px-1 pb-2 [-ms-overflow-style:none] scrollbar-none [&::-webkit-scrollbar]:hidden sm:mx-0 sm:grid sm:snap-none sm:grid-cols-3 sm:overflow-visible sm:px-0 sm:pb-0">
          <div className="w-[64vw] max-w-57.5 shrink-0 snap-start sm:w-auto sm:max-w-none"><Metric title="Total pesanan" value={overview.orderCount} note={`${overview.pendingOrderCount} menunggu konfirmasi`} icon={ClipboardList} /></div>
          <div className="w-[64vw] max-w-57.5 shrink-0 snap-start sm:w-auto sm:max-w-none"><Metric title="Produk aktif" value={overview.activeProductCount} note="Tersedia di katalog" icon={Package} /></div>
          <div className="w-[64vw] max-w-57.5 shrink-0 snap-start sm:w-auto sm:max-w-none"><Metric title="Pelanggan" value={overview.customerCount} note="Terdaftar dari pesanan" icon={UsersRound} /></div>
        </div>
      </section>

      <section aria-labelledby="crm-summary-title" className="mt-4 rounded-2xl border border-plum-100 bg-white p-4 shadow-sm sm:mt-5 sm:p-6">
        <div className="mb-4 flex items-center justify-between gap-3">
          <div><h2 id="crm-summary-title" className="font-bold">CRM pelanggan</h2><p className="mt-1 text-xs text-plum-800/75">Aktivitas pelanggan 30 hari terakhir dan pelanggan berulang.</p></div>
          <Link href="/admin/pelanggan" className="shrink-0 text-xs font-bold text-plum-600 hover:text-plum-800">Kelola pelanggan</Link>
        </div>
        <div role="region" aria-label="Metrik pelanggan" className="-mx-1 flex snap-x snap-mandatory gap-3 overflow-x-auto px-1 pb-2 [-ms-overflow-style:none] scrollbar-none [&::-webkit-scrollbar]:hidden sm:mx-0 sm:grid sm:snap-none sm:grid-cols-2 sm:overflow-visible sm:px-0 sm:pb-0 xl:grid-cols-4">
          <div className="w-[58vw] max-w-55 shrink-0 snap-start sm:w-auto sm:max-w-none"><Metric title="Pelanggan aktif" value={overview.activeCustomerCount} note="Pesanan 30 hari terakhir" icon={UsersRound} /></div>
          <div className="w-[58vw] max-w-55 shrink-0 snap-start sm:w-auto sm:max-w-none"><Metric title="Pelanggan berulang" value={overview.repeatCustomerCount} note="Lebih dari 1 pesanan" icon={TrendingUp} /></div>
          <div className="w-[58vw] max-w-55 shrink-0 snap-start sm:w-auto sm:max-w-none"><Metric title="Pelanggan baru" value={overview.newCustomerCount} note="Terdaftar 30 hari terakhir" icon={Plus} /></div>
          <motion.div
            key={pendingOrderPulse}
            initial={pendingOrderPulse ? { scale: 0.98, backgroundColor: "#fff7e6" } : false}
            animate={{ scale: 1, backgroundColor: "#ffffff" }}
            transition={{ duration: 0.55, ease: "easeOut" }}
            className="w-[58vw] max-w-55 shrink-0 snap-start rounded-2xl sm:w-auto sm:max-w-none"
          >
            <Metric title="Menunggu konfirmasi" value={overview.pendingOrderCount} note="Pesanan baru masuk" icon={ClipboardList} />
          </motion.div>
        </div>
        {overview.recentCustomers.length ? <div className="mt-5 border-t border-plum-100 pt-4"><p className="mb-3 text-[10px] font-bold uppercase tracking-wide text-plum-800/60">Pelanggan terbaru</p><ul className="-mx-1 flex snap-x snap-mandatory gap-2 overflow-x-auto px-1 pb-1 [-ms-overflow-style:none] scrollbar-none [&::-webkit-scrollbar]:hidden sm:mx-0 sm:grid sm:snap-none sm:grid-cols-2 sm:overflow-visible sm:px-0 sm:pb-0 xl:grid-cols-5">{overview.recentCustomers.map((customer) => <li key={`${customer.email ?? customer.phone}-${customer.createdAt}`} className="w-[58vw] max-w-55 shrink-0 snap-start rounded-xl bg-pastel-bg px-3 py-3 sm:w-auto sm:max-w-none"><p className="truncate text-xs font-bold">{customer.name}</p><p className="mt-1 truncate text-[10px] text-plum-700/75">{customer.email ?? customer.phone}</p><p className="mt-1 text-[10px] text-plum-800/60">{new Date(customer.createdAt).toLocaleDateString(dateLocale)}</p></li>)}</ul></div> : null}
      </section>

      <div className="mt-4 grid gap-4 sm:mt-5 sm:gap-5 xl:grid-cols-[minmax(0,1.5fr)_minmax(320px,1fr)]">
        <section aria-labelledby="chart-title" className="rounded-2xl border border-plum-100 bg-white p-4 shadow-sm sm:p-6">
          <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
            <div className="flex items-start gap-2"><TrendingUp aria-hidden="true" className="mt-0.5 h-4 w-4 text-plum-600" /><div><h2 id="chart-title" className="font-bold">{chartRange === "daily" ? "Pesanan 24 jam terakhir" : chartRange === "weekly" ? "Pesanan 7 hari terakhir" : "Pesanan 30 hari terakhir"}</h2><p className="mt-1 text-xs text-plum-800/75">Jumlah pesanan yang masuk.</p></div></div>
            <div className="flex flex-wrap items-center gap-2">
              <select value={chartType} onChange={(event) => setChartType(event.target.value as typeof chartType)} aria-label="Tipe grafik pesanan" className="min-h-8 cursor-pointer rounded-lg border border-plum-100 bg-white px-2 text-[11px] font-semibold text-plum-800 shadow-sm">
                <option value="bar">Bar</option>
                <option value="line">Line</option>
                <option value="area">Area</option>
                <option value="step">Step</option>
                <option value="donut">Donut</option>
              </select>
              <div className="inline-flex rounded-xl border border-plum-100 bg-pastel-bg p-1" role="group" aria-label="Rentang grafik pesanan">
                {(["daily", "weekly", "monthly"] as const).map((range) => <button key={range} type="button" aria-pressed={chartRange === range} onClick={() => setChartRange(range)} className={`min-h-8 cursor-pointer rounded-lg px-3 text-[11px] font-semibold transition-colors ${chartRange === range ? "bg-white text-plum-800 shadow-sm" : "text-plum-800/60 hover:text-plum-800"}`}>{range === "daily" ? "Harian" : range === "weekly" ? "Mingguan" : "Bulanan"}</button>)}
              </div>
            </div>
          </div>
          <OrderChart values={overview.charts[chartRange]} chartType={chartType} />
        </section>
        <section aria-labelledby="recent-orders-title" className="rounded-2xl border border-plum-100 bg-white p-4 shadow-sm sm:p-6">
          <div className="mb-4 flex items-center justify-between gap-3"><div><h2 id="recent-orders-title" className="font-bold">Pesanan terbaru</h2><p className="mt-1 text-xs text-plum-800/75">Ringkasan 5 aktivitas terakhir.</p></div><Link href="/admin/pesanan" className="shrink-0 text-xs font-bold text-plum-600 hover:text-plum-800">Lihat semua</Link></div>
          {orders.length ? <ul className="divide-y divide-plum-50">{orders.slice(0, 5).map((order) => <li key={order.id} className="flex items-center justify-between gap-3 py-2.5 sm:py-3"><div className="min-w-0"><p className="truncate font-mono text-xs font-bold">{order.orderNumber}</p><p className="mt-1 truncate text-[10px] text-plum-700/75"><span>{order.customerName}</span><span aria-hidden="true"> · </span><span className={`font-semibold ${orderStatusTone[order.status]?.text ?? "text-plum-800"}`}>{orderStatusLabel[order.status] ?? order.status}</span></p></div><span className="shrink-0 text-xs font-semibold">{formatRupiah(order.total)}</span></li>)}</ul> : <EmptyState text="Belum ada pesanan tersimpan." />}
        </section>
      </div>
      </> : null}

      {view === "orders" ? <section id="pesanan" aria-labelledby="orders-title" className="rounded-2xl border border-plum-100 bg-white p-4 shadow-sm sm:p-6">
        <div className="mb-4 flex items-center justify-between gap-3 sm:mb-5">
          <div>
            <h2 id="orders-title" className="text-lg font-bold">Pesanan</h2>
            <p className="mt-1 text-xs text-plum-800/60">
              {loadingOrders ? "Memuat pesanan…" : `${liveOrderPage?.count ?? visibleOrders.length} pesanan ditemukan`}
            </p>
          </div>
        </div>
        <form
          onSubmit={(event) => {
            event.preventDefault();
            void fetchOrders(orderSearch, orderStatusFilter, orderPaymentFilter, 1);
          }}
          className="mb-4 grid gap-2 sm:grid-cols-[minmax(0,1fr)_160px_160px_auto]"
        >
          <div className="relative">
            <Search aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-plum-500" />
            <input
              name="q"
              value={orderSearch}
              onChange={(event) => setOrderSearch(event.target.value)}
              placeholder="Cari nomor, nama, telepon, email"
              className="min-h-11 w-full rounded-xl border border-plum-200 bg-white pl-9 pr-8 text-base outline-none focus:border-plum-500 focus:ring-2 focus:ring-plum-200 sm:min-h-10 sm:text-xs"
            />
            {orderSearch ? (
              <button
                type="button"
                aria-label="Hapus pencarian pesanan"
                onClick={() => setOrderSearch("")}
                className="absolute right-2 top-1/2 -translate-y-1/2 grid h-6 w-6 place-items-center rounded-full text-plum-700 hover:bg-plum-100 cursor-pointer"
              >
                ×
              </button>
            ) : null}
          </div>
          <select name="status" value={orderStatusFilter} onChange={(event) => setOrderStatusFilter(event.target.value)} className="min-h-11 rounded-xl border border-plum-200 bg-white px-3 text-base focus:border-plum-500 focus:outline-none focus:ring-2 focus:ring-plum-200 sm:min-h-10 sm:text-xs"><option value="all">Semua status</option>{Object.entries(orderStatusLabel).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select>
          <select name="payment" value={orderPaymentFilter} onChange={(event) => setOrderPaymentFilter(event.target.value)} className="min-h-11 rounded-xl border border-plum-200 bg-white px-3 text-base focus:border-plum-500 focus:outline-none focus:ring-2 focus:ring-plum-200 sm:min-h-10 sm:text-xs"><option value="all">Semua pembayaran</option>{Object.entries(paymentStatusLabel).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select>
          <button type="submit" disabled={loadingOrders} className="inline-flex min-h-11 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-plum-600 px-4 text-xs font-bold text-white transition-all hover:bg-plum-700 hover:shadow-sm active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60 sm:min-h-10">{loadingOrders ? <><Loader2 aria-hidden="true" className="h-3.5 w-3.5 animate-spin" /><span>Mencari…</span></> : "Cari"}</button>
        </form>
        {effectiveOrders.length === 0 ? <EmptyState text={orderQuery || orderStatus !== "all" || orderPayment !== "all" ? "Tidak ada pesanan yang cocok." : "Belum ada pesanan tersimpan."} /> : (
          <div className="space-y-3">
            {visibleOrders.length === 0 ? <EmptyState text="Tidak ada pesanan yang cocok." /> : visibleOrders.map((order) => (
              <article key={order.id} style={{ contentVisibility: "auto", containIntrinsicSize: "220px" }} className="rounded-2xl border border-plum-100 bg-white p-3 sm:p-4">
                <div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-start">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-mono text-xs font-bold text-plum-950 sm:text-sm">{order.orderNumber}</h3>
                      <CopyButton value={order.orderNumber} label="Copy nomor pesanan" successLabel="Disalin" />
                      <span className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${orderStatusTone[order.status]?.badge ?? "bg-plum-50 text-plum-900"}`}>{orderStatusLabel[order.status] ?? order.status}</span>
                      <span className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${paymentStatusTone[order.paymentStatus]}`}>{paymentStatusLabel[order.paymentStatus]}</span>
                    </div>
                    <p className="mt-2 text-xs font-medium text-plum-900">{order.customerName} <span className="font-normal text-plum-800">· {order.customerPhone}{order.customerEmail ? ` · ${order.customerEmail}` : ""}</span></p>
                    <div className="mt-1 flex flex-wrap gap-1.5">
                      <CopyButton value={order.customerPhone} label="Copy WhatsApp" successLabel="Disalin" />
                      {order.customerEmail ? <CopyButton value={order.customerEmail} label="Copy email" successLabel="Disalin" /> : null}
                    </div>
                    <p className="mt-1 text-[11px] text-plum-800">{new Date(order.createdAt).toLocaleString(dateLocale)} · {order.paymentMethod}</p>
                    {order.status === "cancelled" && order.paymentStatus === "paid" ? <p role="alert" className="mt-2 rounded-lg bg-amber-100 px-3 py-2 text-xs font-semibold text-amber-900">Pembayaran diterima setelah pembatalan. Tinjau dan proses pengembalian dana secara manual.</p> : null}
                    <details className="mt-3 rounded-xl border border-plum-100 px-3 py-2 text-xs">
                      <summary className="cursor-pointer font-semibold text-plum-800">Lihat detail pesanan</summary>
                      <ul className="mt-3 divide-y divide-plum-50 text-xs text-plum-900">{order.items.map((item, index) => <li key={`${order.id}-${index}`} className="flex flex-wrap justify-between gap-x-4 py-1.5 first:pt-0"><span>{item.name} × {item.quantity}</span><span className="font-medium tabular-nums">{formatRupiah(item.lineTotal)}</span></li>)}</ul>
                      {(order.deliveryAddress || order.notes) ? <dl className="mt-3 grid gap-x-4 gap-y-2 rounded-xl bg-pastel-bg px-3 py-2.5 text-[11px] sm:grid-cols-2"><div><dt className="font-semibold text-plum-800">Alamat kirim</dt><dd className="mt-0.5 text-plum-950">{[order.deliveryAddress, order.deliveryCity, order.deliveryPostalCode].filter(Boolean).join(", ") || "Belum ditentukan"}</dd></div><div><dt className="font-semibold text-plum-800">Estimasi persiapan</dt><dd className="mt-0.5 text-plum-950">Pre-order 3–5 hari</dd></div>{order.notes ? <div className="sm:col-span-2"><dt className="font-semibold text-plum-800">Catatan</dt><dd className="mt-0.5 text-plum-950">{order.notes}</dd></div> : null}</dl> : null}
                    </details>
                  </div>
                  <div className="flex flex-col gap-1.5 border-t border-plum-100 pt-3 lg:items-end lg:border-0 lg:pt-0">
                    <p className="text-sm font-bold text-plum-950 tabular-nums lg:text-right">{formatRupiah(order.total)}</p>
                    {order.status !== "cancelled" && order.status !== "completed" ? <MotionButton type="button" disabled={busyId === order.id} onClick={() => void changePaymentStatus(order.id, order.paymentStatus === "paid" ? "unpaid" : "paid")} className={`${orderActionClass} w-full cursor-pointer border border-plum-300 bg-white text-plum-900 hover:border-plum-400 hover:bg-plum-50 focus-visible:outline-plum-600 lg:w-auto`}>{busyId === order.id ? <><Loader2 aria-hidden="true" className="h-3 w-3 animate-spin" /><span>Menyimpan…</span></> : `Tandai ${order.paymentStatus === "paid" ? "belum dibayar" : "dibayar"}`}</MotionButton> : null}
                    {nextOrderStatuses[order.status]?.length ? <div className="mt-0.5 w-full lg:mt-1 lg:w-auto"><span className="mb-1 block text-[11px] font-semibold text-plum-800 lg:text-right">Ubah status</span><div className="grid grid-cols-2 gap-1.5 lg:flex lg:flex-col lg:items-end">{nextOrderStatuses[order.status].map((status) => <MotionButton key={status} type="button" disabled={busyId === order.id} onClick={() => void changeOrderStatus(order.id, status)} className={`${orderActionClass} w-full cursor-pointer lg:w-auto ${status === "cancelled" ? "border border-red-300 bg-white text-red-800 hover:border-red-400 hover:bg-red-50 focus-visible:outline-red-700" : "bg-plum-600 text-white hover:bg-plum-700 hover:shadow-sm focus-visible:outline-plum-700"}`}>{busyId === order.id ? <><Loader2 aria-hidden="true" className="h-3 w-3 animate-spin" /><span>Menyimpan…</span></> : orderStatusActionLabel[status] ?? orderStatusLabel[status]}</MotionButton>)}</div></div> : null}
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
        {liveOrderPage ? <nav aria-label="Pagination pesanan" className="mt-5 flex items-center justify-between gap-3 border-t border-plum-100 pt-4 text-xs font-semibold">
          {liveOrderPage.page > 1 ? <button type="button" onClick={() => void fetchOrders(orderSearch, orderStatusFilter, orderPaymentFilter, liveOrderPage.page - 1)} className="rounded-xl border border-plum-200 px-4 py-2.5 hover:bg-plum-50 cursor-pointer">Sebelumnya</button> : <span />}
          <span>Halaman {liveOrderPage.page} / {Math.max(1, Math.ceil(liveOrderPage.count / liveOrderPage.pageSize))}</span>
          {liveOrderPage.page < Math.ceil(liveOrderPage.count / liveOrderPage.pageSize) ? <button type="button" onClick={() => void fetchOrders(orderSearch, orderStatusFilter, orderPaymentFilter, liveOrderPage.page + 1)} className="rounded-xl border border-plum-200 px-4 py-2.5 hover:bg-plum-50 cursor-pointer">Berikutnya</button> : <span />}
        </nav> : null}
      </section> : null}

      {view === "products" ? <section id="produk" aria-labelledby="products-title" className="rounded-2xl border border-plum-100 bg-white p-4 shadow-sm sm:p-6">
        <div className="mb-4 flex flex-col gap-3 sm:mb-5 sm:flex-row sm:items-center sm:justify-between"><div><h2 id="products-title" className="text-lg font-bold">Produk dan stok</h2><p className="mt-1 text-xs text-plum-800/60">Atur jumlah aktual di Supabase; katalog langsung mengikuti stok tersimpan.</p></div><button type="button" onClick={() => { setProductFormError(""); setProductDraft({ ...blankProduct }); setProductImageLoadError(false); setStagedImagePath(null); setStagedImageUrl(null); }} className="inline-flex min-h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-plum-600 px-4 py-2 text-xs font-bold text-white transition-all hover:bg-plum-700 hover:shadow-sm active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-plum-600 sm:min-h-10 sm:w-auto"><Plus aria-hidden="true" className="h-4 w-4" />Tambah produk</button></div>

        {productDraft ? <div className="fixed inset-0 z-100 grid place-items-center bg-plum-950/50 p-3 backdrop-blur-sm sm:p-4" onClick={(event) => { if (event.target === event.currentTarget && !saving && !uploadingImage) void closeProductDraft(); }}>
          <form onSubmit={submitProduct} role="dialog" aria-modal="true" aria-labelledby="product-modal-title" className="max-h-[92dvh] w-full max-w-4xl overflow-y-auto rounded-2xl border border-plum-100 bg-pastel-bg p-4 shadow-2xl sm:p-6">
          <div className="mb-4 flex items-center justify-between gap-3"><h3 id="product-modal-title" className="text-base font-bold text-plum-950">{productDraft.id ? "Edit produk" : "Produk baru"}</h3><button type="button" disabled={saving || uploadingImage} onClick={() => void closeProductDraft()} className="cursor-pointer rounded-full p-2 text-plum-700 transition-colors hover:bg-white disabled:opacity-50" aria-label="Tutup form"><X aria-hidden="true" className="h-4 w-4" /></button></div>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            <Field label="Nama produk"><input required maxLength={120} className={inputClass} value={productDraft.nama} onChange={(event) => setProductDraft({ ...productDraft, nama: event.target.value })} /></Field>
            <Field label="Slug URL"><input required pattern="[a-z0-9]+(-[a-z0-9]+)*" aria-invalid={/slug/i.test(productFormError)} className={`${inputClass} ${/slug/i.test(productFormError) ? "border-red-400" : ""}`} value={productDraft.slug} onChange={(event) => { setProductDraft({ ...productDraft, slug: event.target.value }); setProductFormError(""); }} placeholder="buket-mawar-merah" /></Field>
            <section className="rounded-xl border border-plum-100 bg-white p-3 sm:col-span-2 xl:col-span-3" aria-label="Foto produk">
              <div className="grid gap-4 sm:grid-cols-[104px_minmax(0,1fr)] sm:items-center">
                <div className="relative aspect-square w-full max-w-26 overflow-hidden rounded-xl border border-plum-100 bg-pastel-bg">
                  {productImagePreview && !productImageLoadError ? <Image src={productImagePreview} alt={`Pratinjau ${productDraft.nama || "foto produk"}`} fill unoptimized sizes="104px" className="object-cover" onError={() => setProductImageLoadError(true)} onLoad={() => setProductImageLoadError(false)} /> : <div className="grid h-full place-items-center px-2 text-center text-[10px] text-plum-700/65">{productImageLoadError ? "Gambar tidak dapat dimuat. Gunakan URL langsung ke file gambar." : "Pratinjau foto produk"}</div>}
                </div>
                <div className="grid gap-3 md:grid-cols-2 md:items-end">
                  <label className="block text-[11px] font-semibold text-plum-800/75">Unggah foto (maks. 5 MB)
                    <input type="file" accept="image/jpeg,image/png,image/webp,image/avif" disabled={uploadingImage || saving} onChange={uploadProductImage} className="mt-1.5 block min-h-10 w-full cursor-pointer rounded-xl border border-plum-200 bg-white px-2 py-2 text-[10px] text-plum-800 file:mr-2 file:rounded-full file:border-0 file:bg-plum-50 file:px-3 file:py-1 file:text-[10px] file:font-bold file:text-plum-700" />
                  </label>
                  <Field label="Atau masukkan URL gambar"><input required type="url" aria-invalid={/gambar|foto|url/i.test(productFormError)} className={`${inputClass} ${/gambar|foto|url/i.test(productFormError) ? "border-red-400" : ""}`} value={productDraft.gambar} onChange={(event) => { setProductImageLoadError(false); setProductDraft({ ...productDraft, gambar: event.target.value }); setProductFormError(""); }} /></Field>
                  {uploadingImage ? <p className="text-[11px] font-semibold text-plum-700 md:col-span-2">Mengunggah foto...</p> : null}
                </div>
              </div>
            </section>
            <Field label="Harga jual (Rp)"><input required type="number" min={0} step={1000} className={inputClass} value={productDraft.harga} onChange={(event) => setProductDraft({ ...productDraft, harga: Number(event.target.value) })} /></Field>
            <Field label="Harga awal (opsional)"><input type="number" min={productDraft.harga} step={1000} className={inputClass} value={productDraft.hargaAsli ?? ""} onChange={(event) => setProductDraft({ ...productDraft, hargaAsli: event.target.value ? Number(event.target.value) : null })} /></Field>
            <Field label="Label (opsional)"><input maxLength={80} className={inputClass} value={productDraft.label ?? ""} onChange={(event) => setProductDraft({ ...productDraft, label: event.target.value || null })} placeholder="Terlaris" /></Field>
            <Field label="Stok saat ini"><input required type="number" min={0} max={999999} step={1} aria-invalid={/stok/i.test(productFormError)} className={`${inputClass} ${/stok/i.test(productFormError) ? "border-red-400" : ""}`} value={productDraft.stockQuantity} onChange={(event) => { setProductDraft({ ...productDraft, stockQuantity: Number(event.target.value), stockTracked: true }); setProductFormError(""); }} /></Field>
            <label className="mt-5 flex min-h-10 items-center gap-2 rounded-xl border border-plum-200 bg-white px-3 py-2 text-xs font-semibold text-plum-900"><input type="checkbox" checked={productDraft.stockTracked} onChange={(event) => setProductDraft({ ...productDraft, stockTracked: event.target.checked })} /> Batasi pembelian sesuai stok</label>
            <fieldset className="text-[11px] font-semibold text-plum-800/75 xl:col-span-2"><legend>Kategori</legend><div className="flex flex-wrap gap-2 pt-2">{categories.map((category) => <label key={category} className="flex min-h-9 cursor-pointer items-center gap-1.5 rounded-full border border-plum-200 bg-white px-3 py-1.5 text-[11px] font-semibold text-plum-900"><input type="checkbox" checked={productDraft.kategori.includes(category)} onChange={(event) => setProductDraft({ ...productDraft, kategori: event.target.checked ? [...productDraft.kategori, category] : productDraft.kategori.filter((value) => value !== category) })} />{category}</label>)}</div></fieldset>
            <div className="xl:col-span-3"><Field label="Deskripsi produk"><textarea required maxLength={3000} rows={8} placeholder="Jelaskan rangkaian, jenis bunga, ukuran, warna, dan detail yang membantu pelanggan memilih." className={`${inputClass} min-h-48 resize-y leading-6`} value={productDraft.deskripsi} onChange={(event) => setProductDraft({ ...productDraft, deskripsi: event.target.value })} /><span className="mt-1 block text-right text-[10px] font-normal text-plum-700/70">{productDraft.deskripsi.length}/3000 karakter</span></Field></div>
            <Field label="Makna bunga"><textarea maxLength={3000} rows={5} className={`${inputClass} min-h-32 resize-y leading-5`} value={productDraft.maknaBunga} onChange={(event) => setProductDraft({ ...productDraft, maknaBunga: event.target.value })} /></Field>
            <Field label="Isi paket (satu per baris)"><textarea rows={5} className={`${inputClass} min-h-32 resize-y leading-5`} value={productDraft.isiPaket.join("\n")} onChange={(event) => setProductDraft({ ...productDraft, isiPaket: event.target.value.split("\n") })} /></Field>
            <Field label="Opsi kustomisasi (satu per baris)"><textarea rows={5} className={`${inputClass} min-h-32 resize-y leading-5`} value={productDraft.pilihanKustomisasi.join("\n")} onChange={(event) => setProductDraft({ ...productDraft, pilihanKustomisasi: event.target.value.split("\n") })} /></Field>
          </div>
          {productFormError ? <p role="alert" className="mt-3 rounded-xl bg-red-50 px-3 py-2 text-xs font-semibold text-red-800">{productFormError}</p> : null}
          <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end"><button type="button" disabled={saving || uploadingImage} onClick={() => void closeProductDraft()} className="min-h-11 w-full cursor-pointer rounded-full border border-plum-200 bg-white px-4 py-2 text-xs font-semibold text-plum-700 transition-all hover:bg-plum-50 active:scale-[0.98] disabled:opacity-50 sm:min-h-10 sm:w-auto">Batal</button><MotionButton type="submit" disabled={saving || uploadingImage} className="inline-flex min-h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-plum-600 px-4 py-2 text-xs font-bold text-white transition-all hover:bg-plum-700 hover:shadow-sm active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60 sm:min-h-10 sm:w-auto">{saving ? <><Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" /><span>Menyimpan…</span></> : uploadingImage ? <><Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" /><span>Mengunggah foto…</span></> : <><Check aria-hidden="true" className="h-4 w-4" />Simpan produk</>}</MotionButton></div>
        </form>
        </div> : null}

        {effectiveProducts.length === 0 ? <EmptyState text="Belum ada produk di database." /> : <div className="overflow-x-auto"><table className="responsive-admin-table w-full min-w-175 text-left text-xs"><thead className="text-[10px] uppercase tracking-wide text-plum-800/60"><tr><th className="px-3 py-3">Produk</th><th className="px-3 py-3">Harga</th><th className="px-3 py-3">Stok</th><th className="px-3 py-3">Status</th><th className="px-3 py-3">Aksi</th></tr></thead><tbody className="divide-y divide-plum-100">{effectiveProducts.map((product) => <tr key={product.id} className={`align-middle ${product.id?.startsWith("pending-") ? "opacity-70" : ""}`}><td data-label="Produk" className="px-3 py-3"><div className="flex items-center gap-3"><div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-lg bg-pastel-pink"><Image src={product.gambar} alt="" fill unoptimized sizes="48px" className="object-cover" /></div><div><p className="font-bold text-plum-950">{product.nama}</p><p className="mt-1 text-[10px] text-plum-800/70">{product.id?.startsWith("pending-") ? "Menyimpan produk…" : product.slug}</p></div></div></td><td data-label="Harga" className="px-3 py-3 whitespace-nowrap text-plum-950">{formatRupiah(product.harga)}</td><td data-label="Stok" className="px-3 py-3 font-medium text-plum-900">{product.stockTracked ? `${product.stockQuantity} unit` : "Stok tidak dilacak"}</td><td data-label="Status" className="px-3 py-3 text-plum-950">{product.id?.startsWith("pending-") ? "Menyimpan…" : product.isActive ? "Aktif" : "Nonaktif"}</td><td data-label="Aksi" className="px-3 py-3"><div className="flex flex-wrap gap-2"><button type="button" disabled={product.id?.startsWith("pending-")} onClick={() => editProduct(product)} className="inline-flex min-h-9 cursor-pointer items-center gap-1 rounded-full border border-plum-200 px-3 py-2 font-semibold text-plum-800 hover:bg-plum-50 disabled:opacity-50"><Edit3 aria-hidden="true" className="h-3.5 w-3.5" />Edit</button><button type="button" disabled={busyId === product.id || product.id?.startsWith("pending-")} onClick={() => void toggleProduct(product)} className="min-h-9 cursor-pointer rounded-full border border-plum-200 px-3 py-2 font-semibold text-plum-800 hover:bg-plum-50 disabled:opacity-50">{product.isActive ? "Nonaktifkan" : "Aktifkan"}</button><button type="button" disabled={busyId === product.id || product.id?.startsWith("pending-")} onClick={() => { if (product.id) { setDeleteHoldProgress(0); deleteHoldCompleted.current = false; setProductToDelete(product); } }} className="inline-flex min-h-9 cursor-pointer items-center gap-1 rounded-full border border-red-300 px-3 py-2 font-semibold text-red-800 hover:bg-red-50 disabled:opacity-50"><Trash2 aria-hidden="true" className="h-3.5 w-3.5" />Hapus</button></div></td></tr>)}</tbody></table></div>}
      </section> : null}

      {view === "customers" ? <section id="pelanggan" aria-labelledby="customers-title" className="rounded-2xl border border-plum-100 bg-white p-4 shadow-sm sm:p-6">
        <div className="mb-4 flex flex-col gap-3 sm:mb-5 sm:gap-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 id="customers-title" className="text-lg font-bold">Pelanggan dan pengguna</h2>
              <p className="mt-1 text-xs text-plum-800/75">{canManageRoles ? "Admin utama dan developer dapat mengelola akses admin. Akun yang dilindungi tidak dapat dihapus." : "Admin dapat menghapus akun pelanggan, tetapi tidak dapat mengubah role admin lain."}</p>
            </div>
            <label className="relative block w-full sm:max-w-xs">
              <Search aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-plum-500" />
              <input value={customerQuery} onChange={(event) => { setCustomerQuery(event.target.value); setCustomerPage(1); }} placeholder="Cari nama, email, telepon" className="min-h-11 w-full rounded-xl border border-plum-200 bg-white pl-9 pr-8 text-base outline-none focus:border-plum-500 focus:ring-2 focus:ring-plum-200 sm:min-h-10 sm:text-xs" />
              {customerQuery ? (
                <button
                  type="button"
                  aria-label="Hapus pencarian pengguna"
                  onClick={() => { setCustomerQuery(""); setCustomerSearch(""); setCustomerPage(1); }}
                  className="absolute right-2 top-1/2 -translate-y-1/2 grid h-6 w-6 place-items-center rounded-full text-plum-700 hover:bg-plum-100 cursor-pointer"
                >
                  ×
                </button>
              ) : null}
            </label>
          </div>
          <div className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:gap-3">
            <div ref={customerFilterRef} className="relative flex items-center gap-2">
              <button type="button" aria-label="Buka filter pelanggan" aria-expanded={customerFilterOpen} onClick={() => setCustomerFilterOpen((open) => !open)} className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border border-plum-200 bg-white px-3.5 text-xs font-semibold text-plum-800 hover:bg-plum-50 sm:min-h-10">
                <SlidersHorizontal aria-hidden="true" className="h-4 w-4 text-plum-700" />
                <span>Filter</span>
                <ChevronDown aria-hidden="true" className={`h-3.5 w-3.5 transition-transform ${customerFilterOpen ? "rotate-180" : ""}`} />
              </button>
              {customerFilterOpen ? <div className="absolute left-0 top-full z-40 mt-2 w-[min(92vw,430px)] rounded-2xl border border-plum-100 bg-white p-4 shadow-xl">
                <div className="space-y-4">
                  <div role="group" aria-label="Filter pelanggan berdasarkan role">
                    <p className="mb-2 text-[10px] font-bold uppercase tracking-wide text-plum-800/60">Role</p>
                    <div className="flex flex-wrap gap-2">{(["all", "admins", "users"] as const).map((filter) => {
                      const label = filter === "all" ? "Semua" : filter === "admins" ? "Admin" : "Pengguna biasa";
                      return <button key={filter} type="button" aria-pressed={customerFilter === filter} onClick={() => { setCustomerFilter(filter); setCustomerPage(1); }} className={`min-h-10 cursor-pointer whitespace-nowrap rounded-xl border px-3 text-xs font-semibold transition-colors ${customerFilter === filter ? "border-plum-700 bg-plum-700 text-white" : "border-plum-200 bg-white text-plum-800 hover:bg-plum-50"}`}>{label}</button>;
                    })}</div>
                  </div>
                  <div role="group" aria-label="Filter akun pelanggan">
                    <p className="mb-2 text-[10px] font-bold uppercase tracking-wide text-plum-800/60">Akun</p>
                    <div className="flex flex-wrap gap-2">{(["all", "registered", "guest"] as const).map((filter) => {
                      const label = filter === "all" ? "Semua akun" : filter === "registered" ? "Akun terdaftar" : "Tanpa akun";
                      return <button key={filter} type="button" aria-pressed={accountFilter === filter} onClick={() => { setAccountFilter(filter); setCustomerPage(1); }} className={`min-h-10 cursor-pointer whitespace-nowrap rounded-xl border px-3 text-xs font-semibold transition-colors ${accountFilter === filter ? "border-plum-700 bg-plum-700 text-white" : "border-plum-200 bg-white text-plum-800 hover:bg-plum-50"}`}>{label}</button>;
                    })}</div>
                  </div>
                  <div role="group" aria-label="Filter riwayat pesanan pelanggan">
                    <p className="mb-2 text-[10px] font-bold uppercase tracking-wide text-plum-800/60">Pesanan</p>
                    <div className="flex flex-wrap gap-2">{(["all", "with", "without"] as const).map((filter) => {
                      const label = filter === "all" ? "Semua pesanan" : filter === "with" ? "Punya pesanan" : "Belum pesanan";
                      return <button key={filter} type="button" aria-pressed={orderFilter === filter} onClick={() => { setOrderFilter(filter); setCustomerPage(1); }} className={`min-h-10 cursor-pointer whitespace-nowrap rounded-xl border px-3 text-xs font-semibold transition-colors ${orderFilter === filter ? "border-plum-700 bg-plum-700 text-white" : "border-plum-200 bg-white text-plum-800 hover:bg-plum-50"}`}>{label}</button>;
                    })}</div>
                  </div>
                </div>
              </div> : null}
            </div>
            <p className="text-xs font-medium text-plum-800/70 tabular-nums">
              {visibleCustomers.length} dari {effectiveCustomers.length} pengguna
            </p>
          </div>
        </div>
        {visibleCustomers.length === 0 ? <EmptyState text={customers.length ? "Tidak ada pelanggan yang cocok." : "Belum ada pengguna terdaftar."} /> : <div className="overflow-x-auto"><table className="responsive-admin-table w-full min-w-212.5 text-left text-xs"><thead className="text-[10px] uppercase tracking-wide text-plum-800/60"><tr><th className="px-3 py-3">Nama</th><th className="px-3 py-3">Akun</th><th className="px-3 py-3">Role</th><th className="px-3 py-3">Telepon</th><th className="px-3 py-3">Email</th><th className="px-3 py-3">Pesanan</th><th className="px-3 py-3">Total belanja</th><th className="px-3 py-3">Terdaftar</th><th className="px-3 py-3">Aksi</th></tr></thead><tbody className="divide-y divide-plum-100">{pagedCustomers.map((customer) => <tr key={customer.id} className="align-middle transition-colors hover:bg-pastel-bg/60"><td data-label="Nama" className="px-3 py-3"><div className="flex items-center gap-2.5"><span aria-hidden="true" className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-pastel-pink text-[11px] font-bold text-plum-800">{customer.name.trim().charAt(0).toUpperCase() || "?"}</span><span className="font-semibold text-plum-950">{customer.name}</span></div></td><td data-label="Akun" className="px-3 py-3">{customer.accountType === "registered" ? <span className="inline-block whitespace-nowrap rounded-full bg-emerald-100 px-2.5 py-1 text-[10px] font-bold text-emerald-900">Terdaftar</span> : <span className="inline-block whitespace-nowrap rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 text-[10px] font-semibold text-amber-900">Tanpa akun</span>}</td><td data-label="Role" className="px-3 py-3">{customer.isPrimaryAdmin ? <span className="inline-block whitespace-nowrap rounded-full bg-plum-900 px-2.5 py-1 text-[10px] font-bold text-white">Admin utama</span> : customer.isAdmin ? <span className="inline-block rounded-full bg-pastel-pink px-2.5 py-1 text-[10px] font-bold text-plum-800">Admin</span> : <span className="inline-block rounded-full border border-plum-200 bg-pastel-bg px-2.5 py-1 text-[10px] font-semibold text-plum-800/80">{customer.accountType === "guest" ? "Tamu" : "Pengguna"}</span>}</td><td data-label="Telepon" className="px-3 py-3 text-plum-900 tabular-nums">{customer.phone}</td><td data-label="Email" className="px-3 py-3 text-plum-900">{customer.email ?? "—"}</td><td data-label="Pesanan" className="px-3 py-3 font-semibold text-plum-900 tabular-nums">{customer.orderCount}</td><td data-label="Total belanja" className="px-3 py-3 whitespace-nowrap font-semibold text-plum-900">{formatRupiah(customer.totalSpent)}</td><td data-label="Terdaftar" className="px-3 py-3 whitespace-nowrap text-plum-900 tabular-nums">{new Date(customer.createdAt).toLocaleDateString(dateLocale)}</td><td data-label="Aksi" className="px-3 py-3"><div className="flex items-center gap-2">
              <button type="button" title="Lihat detail CRM" aria-label={`Lihat detail CRM ${customer.name}`} onClick={(event) => { previousCustomerDetailFocus.current = event.currentTarget; void openCustomerDetail(customer); }} className="grid h-10 w-10 cursor-pointer place-items-center rounded-xl border border-plum-200 bg-white text-plum-800 transition-colors hover:bg-plum-50"><Eye aria-hidden="true" className="h-4 w-4" /></button>
              {customer.accountType === "registered" && canManageRoles && (!customer.isPrimaryAdmin || canDemotePrimary) ? <button type="button" disabled={busyId === customer.id} title="Edit pengguna" aria-label={`Edit pengguna ${customer.name}`} onClick={(event) => { previousDialogFocus.current = event.currentTarget; roleHoldCompleted.current = false; setRoleHoldProgress(0); setSelectedRole(customer.isPrimaryAdmin ? "primary" : customer.isAdmin ? "admin" : "user"); setCustomerToChangeRole(customer); }} className="grid h-10 w-10 cursor-pointer place-items-center rounded-xl border border-plum-200 bg-white text-plum-800 transition-colors hover:bg-plum-50 disabled:opacity-50"><Edit3 aria-hidden="true" className="h-4 w-4" /></button> : null}
              {customer.accountType === "registered" && !customer.isPrimaryAdmin && (!customer.isAdmin || canManageRoles) ? <button type="button" disabled={busyId === customer.id} title="Hapus akun" aria-label={`Hapus akun ${customer.name}`} onClick={(event) => { previousDialogFocus.current = event.currentTarget; setDeleteHoldProgress(0); deleteHoldCompleted.current = false; setCustomerToDelete(customer); }} className="grid h-10 w-10 cursor-pointer place-items-center rounded-xl border border-red-200 bg-white text-red-700 transition-colors hover:bg-red-50 disabled:opacity-50"><Trash2 aria-hidden="true" className="h-4 w-4" /></button> : null}
            </div></td></tr>)}</tbody></table></div>}
        {visibleCustomers.length > customerPageSize ? <div className="mt-5 flex items-center justify-between gap-3 border-t border-plum-100 pt-4"><button type="button" disabled={effectiveCustomerPage === 1} onClick={() => setCustomerPage(Math.max(1, effectiveCustomerPage - 1))} className="min-h-10 cursor-pointer rounded-xl border border-plum-200 bg-white px-4 text-xs font-semibold text-plum-800 hover:bg-plum-50 disabled:cursor-not-allowed disabled:opacity-50">Sebelumnya</button><span className="text-xs font-medium text-plum-800/70">Halaman {effectiveCustomerPage} dari {customerPageCount}</span><button type="button" disabled={effectiveCustomerPage === customerPageCount} onClick={() => setCustomerPage(Math.min(customerPageCount, effectiveCustomerPage + 1))} className="min-h-10 cursor-pointer rounded-xl border border-plum-200 bg-white px-4 text-xs font-semibold text-plum-800 hover:bg-plum-50 disabled:cursor-not-allowed disabled:opacity-50">Selanjutnya</button></div> : null}
      </section> : null}

      {customerDetailTarget ? <div className="fixed inset-0 z-100 grid place-items-center bg-plum-950/50 px-3 py-4 backdrop-blur-sm sm:px-4 sm:py-8" onClick={(event) => { if (event.target === event.currentTarget) closeCustomerDetail(); }}>
        <section ref={customerDetailDialogRef} onKeyDown={trapDialogFocus} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="customer-detail-title" className="max-h-[90dvh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-plum-100 bg-white p-4 shadow-2xl sm:p-6">
          <div className="flex items-start justify-between gap-3"><div><h2 id="customer-detail-title" className="text-lg font-bold">{customerDetailTarget.name}</h2><p className="mt-1 text-xs text-plum-800/75">{customerDetailTarget.email ?? customerDetailTarget.phone}</p></div><button type="button" aria-label="Tutup detail pelanggan" onClick={closeCustomerDetail} className="grid h-10 w-10 cursor-pointer place-items-center rounded-xl border border-plum-200 text-plum-800 hover:bg-plum-50"><X aria-hidden="true" className="h-4 w-4" /></button></div>
          <div className="mt-5 grid gap-3 sm:grid-cols-3"><Metric title="Pesanan" value={customerDetailTarget.orderCount} note="Total riwayat" icon={ShoppingBag} /><Metric title="Total belanja" value={formatRupiah(customerDetailTarget.totalSpent)} note="Semua pesanan" icon={TrendingUp} /><Metric title="Pesanan terakhir" value={customerDetailTarget.lastOrderAt ? new Date(customerDetailTarget.lastOrderAt).toLocaleDateString(dateLocale) : "—"} note="Tanggal terbaru" icon={ClipboardList} /></div>
          {loadingCustomerDetail ? <p className="mt-5 text-sm text-plum-800/75">Memuat riwayat pesanan…</p> : customerDetailError ? <p role="alert" className="mt-5 rounded-xl bg-red-50 px-3 py-2 text-xs font-semibold text-red-800">{customerDetailError}</p> : customerDetail?.orders.length ? <div className="mt-5"><table className="responsive-admin-table w-full text-left text-xs"><thead className="text-[10px] uppercase text-plum-800/60"><tr><th className="px-2 py-2 sm:px-3">Pesanan</th><th className="px-2 py-2 sm:px-3">Tanggal</th><th className="px-2 py-2 sm:px-3">Status</th><th className="px-2 py-2 text-right sm:px-3">Total</th></tr></thead><tbody className="divide-y divide-plum-100">{customerDetail.orders.map((order) => <tr key={order.orderNumber}><td data-label="Pesanan" className="px-2 py-3 font-mono font-bold sm:px-3">{order.orderNumber}</td><td data-label="Tanggal" className="px-2 py-3 sm:px-3">{new Date(order.createdAt).toLocaleDateString(dateLocale)}</td><td data-label="Status" className="px-2 py-3 sm:px-3">{orderStatusLabel[order.status] ?? order.status}</td><td data-label="Total" className="px-2 py-3 text-right font-semibold sm:px-3">{formatRupiah(order.total)}</td></tr>)}</tbody></table>{customerDetail.count > customerDetail.pageSize ? <div className="mt-4 flex items-center justify-between gap-3 border-t border-plum-100 pt-4"><button type="button" disabled={customerDetail.page === 1} onClick={() => void loadCustomerDetailPage(customerDetail.page - 1)} className="min-h-10 cursor-pointer rounded-xl border border-plum-200 px-4 text-xs font-semibold text-plum-800 hover:bg-plum-50 disabled:opacity-50">Sebelumnya</button><span className="text-xs text-plum-800/70">Halaman {customerDetail.page} dari {Math.ceil(customerDetail.count / customerDetail.pageSize)}</span><button type="button" disabled={customerDetail.page >= Math.ceil(customerDetail.count / customerDetail.pageSize)} onClick={() => void loadCustomerDetailPage(customerDetail.page + 1)} className="min-h-10 cursor-pointer rounded-xl border border-plum-200 px-4 text-xs font-semibold text-plum-800 hover:bg-plum-50 disabled:opacity-50">Selanjutnya</button></div> : null}</div> : <EmptyState text="Belum ada riwayat pesanan." />}
        </section>
      </div> : null}

      {customerToChangeRole ? <div className="fixed inset-0 z-100 grid place-items-center bg-plum-950/50 px-3 py-4 backdrop-blur-sm sm:px-4 sm:py-8" onClick={(event) => { if (event.target === event.currentTarget && busyId !== customerToChangeRole.id) closeCustomerRoleDialog(); }}>
        <section ref={roleDialogRef} onKeyDown={trapDialogFocus} role="alertdialog" aria-modal="true" aria-labelledby="change-customer-role-title" aria-describedby="change-customer-role-description" className="max-h-[90dvh] w-full max-w-md overflow-y-auto rounded-2xl border border-plum-100 bg-white p-4 shadow-2xl sm:p-6">
          <h2 id="change-customer-role-title" className="text-center text-lg font-bold text-plum-950">Edit pengguna</h2>
          <p className="mt-3 text-center text-sm font-semibold text-plum-900">{customerToChangeRole.name}</p>
          <p id="change-customer-role-description" className="mt-2 text-center text-xs leading-5 text-plum-800">{customerToChangeRole.isPrimaryAdmin ? "Memilih Admin atau User akan mencabut hak mengelola role admin lain." : "Pilih role pengguna, lalu tekan dan tahan tombol simpan."}</p>
          {dialogError ? <p role="alert" className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-center text-xs font-semibold text-red-800">{dialogError}</p> : null}
          <label className="mt-4 block text-xs font-semibold text-plum-900">Role
            <select value={selectedRole} onChange={(event) => { stopCustomerRoleHold(); setSelectedRole(event.target.value as "user" | "admin" | "primary"); }} disabled={busyId === customerToChangeRole.id} className="mt-1.5 block min-h-11 w-full rounded-xl border border-plum-200 bg-white px-3 text-base text-plum-900 sm:text-sm">
              {customerToChangeRole.isPrimaryAdmin ? <option value="primary">Admin utama</option> : null}
              <option value="user">User</option>
              <option value="admin">Admin</option>
            </select>
          </label>
          <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:items-center sm:justify-between sm:gap-3">
            <button type="button" disabled={busyId === customerToChangeRole.id || !roleChanged} onPointerDown={(event) => handleRolePointerDown(event, customerToChangeRole)} onPointerUp={stopCustomerRoleHold} onPointerCancel={stopCustomerRoleHold} onPointerLeave={stopCustomerRoleHold} onKeyDown={(event) => handleRoleKeyDown(event, customerToChangeRole)} onKeyUp={(event) => { if (event.key === " " || event.key === "Enter") stopCustomerRoleHold(); }} onBlur={stopCustomerRoleHold} aria-label="Tekan dan tahan untuk menyimpan role" className={`relative inline-flex min-h-11 w-full touch-none select-none items-center justify-center gap-2 overflow-hidden rounded-xl px-5 py-2.5 text-sm font-bold text-white shadow-sm transition-transform active:scale-[0.98] disabled:cursor-wait disabled:opacity-85 sm:w-auto sm:min-w-36 ${isPromotingRoleChange && !customerToChangeRole.isPrimaryAdmin ? "bg-plum-800" : "bg-red-800"}`}>
              <span aria-hidden="true" className={`absolute inset-y-0 left-1/2 -translate-x-1/2 transition-[width] duration-75 ease-linear ${isPromotingRoleChange && !customerToChangeRole.isPrimaryAdmin ? "bg-plum-600" : "bg-red-600"}`} style={{ width: `${roleHoldProgress * 100}%` }} />
              <span className="relative inline-flex items-center justify-center gap-2">{busyId === customerToChangeRole.id ? <><Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" /><span>Menyimpan…</span></> : roleHoldProgress > 0 ? "Tahan…" : "Simpan role"}</span>
            </button>
            <button type="button" disabled={busyId === customerToChangeRole.id} onClick={closeCustomerRoleDialog} className="min-h-11 w-full cursor-pointer rounded-xl border border-plum-200 bg-white px-5 py-2.5 text-sm font-semibold text-plum-900 hover:bg-pastel-bg disabled:opacity-50 sm:w-auto sm:min-w-28">Batal</button>
          </div>
        </section>
      </div> : null}

      {deleteTargetId ? <div className="fixed inset-0 z-100 grid place-items-center bg-plum-950/50 px-3 py-4 backdrop-blur-sm sm:px-4 sm:py-8" onClick={(event) => { if (event.target === event.currentTarget && busyId !== deleteTargetId) closeDeleteDialog(); }}>
        <section ref={deleteDialogRef} onKeyDown={trapDialogFocus} role="alertdialog" aria-modal="true" aria-labelledby="delete-target-title" aria-describedby="delete-target-description" className="max-h-[90dvh] w-full max-w-md overflow-y-auto rounded-2xl border border-plum-100 bg-white p-4 shadow-2xl sm:p-6">
          <h2 id="delete-target-title" className="text-center text-lg font-bold text-plum-950">{productToDelete ? "Hapus produk ini?" : "Apakah ingin men-delete user ini?"}</h2>
          <p className="mt-3 text-center text-sm font-semibold text-plum-900">{productToDelete?.nama ?? customerToDelete?.name}</p>
          <p id="delete-target-description" className="mt-2 text-center text-xs leading-5 text-plum-800">{productToDelete ? "Produk akan dihapus secara permanen. Tekan dan tahan Hapus untuk melanjutkan." : "Lanjutkan hanya jika pelanggan telah meminta penghapusan akun. Riwayat transaksi tetap tersimpan tanpa tautan ke akun ini."}</p>
          {dialogError ? <p role="alert" className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-center text-xs font-semibold text-red-800">{dialogError}</p> : null}
          <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:items-center sm:justify-between sm:gap-3">
            <button type="button" disabled={busyId === deleteTargetId} onContextMenu={(event) => event.preventDefault()} onPointerDown={(event) => { event.preventDefault(); startDeleteHold(deleteTargetId, confirmDeleteTarget); }} onPointerUp={stopDeleteHold} onPointerCancel={stopDeleteHold} onPointerLeave={stopDeleteHold} onKeyDown={(event) => { if (event.key === " " || event.key === "Enter") { event.preventDefault(); if (!event.repeat) startDeleteHold(deleteTargetId, confirmDeleteTarget); } }} onKeyUp={(event) => { if (event.key === " " || event.key === "Enter") stopDeleteHold(); }} onBlur={stopDeleteHold} aria-label={`Tekan dan tahan untuk menghapus ${productToDelete ? "produk" : "akun"} ${productToDelete?.nama ?? customerToDelete?.name}`} className="relative inline-flex min-h-11 w-full touch-none select-none items-center justify-center gap-2 overflow-hidden rounded-xl bg-red-800 px-5 py-2.5 text-sm font-bold text-white shadow-sm transition-transform active:scale-[0.98] disabled:cursor-wait disabled:opacity-85 sm:w-auto sm:min-w-36">
              <span aria-hidden="true" className="absolute inset-y-0 left-1/2 -translate-x-1/2 bg-red-600 transition-[width] duration-75 ease-linear" style={{ width: `${deleteHoldProgress * 100}%` }} />
              <span className="relative inline-flex items-center justify-center gap-2">{busyId === deleteTargetId ? <><Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" /><span>Menghapus…</span></> : deleteHoldProgress > 0 ? "Tahan…" : "Hapus"}</span>
            </button>
            <button type="button" disabled={busyId === deleteTargetId} onClick={closeDeleteDialog} className="min-h-11 w-full cursor-pointer rounded-xl border border-plum-200 bg-white px-5 py-2.5 text-sm font-semibold text-plum-900 hover:bg-pastel-bg disabled:opacity-50 sm:w-auto sm:min-w-28">Batal</button>
          </div>
        </section>
      </div> : null}
    </>
  );
}

const inputClass = "mt-1.5 min-h-11 w-full rounded-xl border border-plum-200 bg-white px-3 py-2 text-base text-plum-900 outline-none focus:border-plum-500 focus:ring-2 focus:ring-plum-200 sm:min-h-10 sm:text-xs";

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <label className="block text-[11px] font-semibold text-plum-800/75">{label}{children}</label>;
}

function Metric({ title, value, note, icon: Icon }: { title: string; value: number | string; note: string; icon: typeof Package }) {
  return <article className="h-full rounded-2xl border border-plum-100 bg-white p-4"><div className="flex items-center justify-between gap-2"><span className="text-xs font-semibold text-plum-800/60">{title}</span><Icon aria-hidden="true" className="h-4 w-4 shrink-0 text-plum-500" /></div><p className="mt-3 text-2xl font-bold">{value}</p><p className="mt-1 text-[10px] text-plum-800/50">{note}</p></article>;
}

type ChartType = "bar" | "line" | "area" | "step" | "donut";

function OrderChart({ values, chartType }: { values: { label: string; detail: string; count: number; productCount: number; stockReducedCount: number }[]; chartType: ChartType }) {
  const { language } = useLanguage();
  const weekdayLabels: Record<string, string> = { Sen: "Mon", Sel: "Tue", Rab: "Wed", Kam: "Thu", Jum: "Fri", Sab: "Sat", Min: "Sun" };
  const max = Math.max(1, ...values.flatMap((value) => [value.count, value.productCount, value.stockReducedCount]));
  const showValues = values.length === 7;
  const width = 1000;
  const height = 240;
  const left = 35;
  const right = 965;
  const top = 20;
  const bottom = 215;
  const point = (value: number, index: number) => {
    const x = values.length === 1 ? (left + right) / 2 : left + index * ((right - left) / (values.length - 1));
    const y = bottom - (value / max) * (bottom - top);
    return { x, y };
  };
  const series = [
    { key: "count" as const, label: "Pesanan", color: "#b85b83" },
    { key: "productCount" as const, label: "Produk terjual", color: "#7c3aed" },
    { key: "stockReducedCount" as const, label: "Stok berkurang", color: "#d97706" },
  ];
  const linePath = (key: "count" | "productCount" | "stockReducedCount") => values.map((value, index) => {
    const p = point(value[key], index);
    return `${index === 0 ? "M" : "L"} ${p.x} ${p.y}`;
  }).join(" ");
  const stepPath = (key: "count" | "productCount" | "stockReducedCount") => values.map((value, index) => {
    const p = point(value[key], index);
    if (index === 0) return `M ${p.x} ${p.y}`;
    return `H ${p.x} V ${p.y}`;
  }).join(" ");
  const areaPath = `${linePath("count")} L ${point(values.at(-1)?.count ?? 0, Math.max(0, values.length - 1)).x} ${bottom} L ${point(values[0]?.count ?? 0, 0).x} ${bottom} Z`;
  const totals = series.map((item) => values.reduce((sum, value) => sum + value[item.key], 0));
  const total = totals.reduce((sum, value) => sum + value, 0);
  const circumference = 2 * Math.PI * 74;
  let donutOffset = 0;
  const donutSegments = totals.map((value, index) => {
    const fraction = total ? value / total : 0;
    const segment = { fraction, offset: donutOffset, color: series[index].color, label: series[index].label, value };
    donutOffset += fraction * circumference;
    return segment;
  });
  const tooltipGrid = <div className="absolute inset-0 grid" style={{ gridTemplateColumns: `repeat(${values.length}, minmax(0, 1fr))` }}>
    {values.map((value, index) => <div key={`${value.label}-${index}`} tabIndex={0} role="group" aria-describedby={`order-chart-tooltip-${index}`} aria-label={`${value.detail}. Pesanan: ${value.count}; produk terjual: ${value.productCount}; stok berkurang: ${value.stockReducedCount}.`} className="group relative min-w-0 outline-none focus-visible:ring-2 focus-visible:ring-plum-500 focus-visible:ring-offset-2">
      <div id={`order-chart-tooltip-${index}`} role="tooltip" className={`pointer-events-none absolute bottom-12 z-20 w-40 rounded-xl border border-plum-200 bg-white p-3 text-left text-[11px] text-plum-950 opacity-0 shadow-xl group-hover:opacity-100 group-focus:opacity-100 sm:w-48 ${index < 3 ? "left-0" : index >= values.length - 3 ? "right-0" : "left-1/2 -translate-x-1/2"}`}>
        <p className="font-bold">{value.detail}</p>
        <p className="mt-2 flex justify-between gap-3"><span>Pesanan</span><span className="font-bold tabular-nums">{value.count}</span></p>
        <p className="mt-1 flex justify-between gap-3"><span>Produk terjual</span><span className="font-bold tabular-nums">{value.productCount}</span></p>
        <p className="mt-1 flex justify-between gap-3"><span>Stok berkurang</span><span className="font-bold tabular-nums">{value.stockReducedCount}</span></p>
      </div>
    </div>)}
  </div>;
  return <MotionConfig reducedMotion="user">
    <div className="mb-3 flex flex-wrap gap-3 text-[10px] font-semibold text-plum-700">
      <span className="inline-flex items-center gap-1"><ClipboardList aria-hidden="true" className="h-3 w-3" />Pesanan</span>
      <span className="inline-flex items-center gap-1"><ShoppingBag aria-hidden="true" className="h-3 w-3" />Produk terjual</span>
      <span className="inline-flex items-center gap-1"><Package aria-hidden="true" className="h-3 w-3" />Stok berkurang</span>
    </div>
    {chartType === "bar" ? <div className="grid h-40 items-end gap-1 border-b border-plum-100 px-1 sm:h-48 sm:gap-2" style={{ gridTemplateColumns: `repeat(${values.length}, minmax(0, 1fr))` }}>
      {values.map((value, index) => <div key={`${value.label}-${index}`} tabIndex={0} role="group" aria-describedby={`order-chart-tooltip-${index}`} aria-label={`${value.detail}. Pesanan: ${value.count}; produk terjual: ${value.productCount}; stok berkurang: ${value.stockReducedCount}.`} className="group relative flex h-full min-w-0 cursor-help flex-col items-center justify-end gap-2 outline-none focus-visible:ring-2 focus-visible:ring-plum-500 focus-visible:ring-offset-2">
        <div id={`order-chart-tooltip-${index}`} role="tooltip" className={`pointer-events-none absolute bottom-12 z-20 w-40 rounded-xl border border-plum-200 bg-white p-3 text-left text-[11px] text-plum-950 opacity-0 shadow-xl group-hover:opacity-100 group-focus:opacity-100 sm:w-48 ${index < 3 ? "left-0" : index >= values.length - 3 ? "right-0" : "left-1/2 -translate-x-1/2"}`}>
          <p className="font-bold">{value.detail}</p>
          <p className="mt-2 flex justify-between gap-3"><span>Pesanan</span><span className="font-bold tabular-nums">{value.count}</span></p>
          <p className="mt-1 flex justify-between gap-3"><span>Produk terjual</span><span className="font-bold tabular-nums">{value.productCount}</span></p>
          <p className="mt-1 flex justify-between gap-3"><span>Stok berkurang</span><span className="font-bold tabular-nums">{value.stockReducedCount}</span></p>
        </div>
        <span className="text-[9px] font-semibold text-plum-700">{showValues ? value.count : ""}</span>
        <div className="flex h-24 w-full items-end sm:h-32">
          <motion.div
            initial={{ height: 0 }}
            animate={{ height: `${value.count ? Math.max(8, value.count / max * 100) : 3}%` }}
            transition={{ duration: 0.32, delay: Math.min(index * 0.012, 0.18), ease: "easeOut" }}
            className="mx-auto w-full max-w-10 rounded-t-lg bg-plum-400"
          />
        </div>
        <span className="min-h-4 truncate pb-2 text-[9px] text-plum-800/75 sm:text-[10px]">{language === "en" ? weekdayLabels[value.label] ?? value.label : value.label}</span>
      </div>)}
    </div> : null}
    {chartType === "line" || chartType === "area" || chartType === "step" ? <div className="relative h-48 border-b border-plum-100 sm:h-56">
      <svg viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none" className="absolute inset-0 h-full w-full overflow-visible" aria-hidden="true">
        {chartType === "area" ? <motion.path initial={{ opacity: 0 }} animate={{ opacity: 0.22 }} d={areaPath} fill="#b85b83" /> : null}
        {series.map((item) => chartType === "area" && item.key !== "count" ? null : <motion.path key={item.key} initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.45 }} d={chartType === "step" ? stepPath(item.key) : linePath(item.key)} fill="none" stroke={item.color} strokeWidth={chartType === "area" ? 3 : 2.5} strokeLinecap="round" strokeLinejoin="round" />)}
      </svg>
      {tooltipGrid}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 flex justify-between px-1 text-[9px] text-plum-800/75 sm:text-[10px]">{values.map((value, index) => <span key={`${value.label}-${index}`} className="truncate">{language === "en" ? weekdayLabels[value.label] ?? value.label : value.label}</span>)}</div>
    </div> : null}
    {chartType === "donut" ? <div className="flex flex-col items-center gap-5 sm:flex-row sm:justify-center">
      <svg viewBox="0 0 220 220" className="h-48 w-48" role="img" aria-label="Proporsi pesanan, produk terjual, dan stok berkurang">
        <circle cx="110" cy="110" r="74" fill="none" stroke="#f1e9ed" strokeWidth="28" />
        {donutSegments.map((segment) => <circle key={segment.label} cx="110" cy="110" r="74" fill="none" stroke={segment.color} strokeWidth="28" strokeDasharray={`${segment.fraction * circumference} ${circumference}`} strokeDashoffset={-segment.offset} transform="rotate(-90 110 110)" />)}
        <text x="110" y="104" textAnchor="middle" className="fill-plum-950 text-2xl font-bold">{total}</text>
        <text x="110" y="124" textAnchor="middle" className="fill-plum-700 text-[10px]">Total aktivitas</text>
      </svg>
      <div className="w-full max-w-xs space-y-2">{donutSegments.map((segment) => <div key={segment.label} className="flex items-center justify-between gap-3 rounded-xl bg-pastel-bg px-3 py-2 text-xs"><span className="inline-flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: segment.color }} />{segment.label}</span><span className="font-bold tabular-nums">{segment.value}</span></div>)}</div>
    </div> : null}
  </MotionConfig>;
}

function EmptyState({ text }: { text: string }) {
  return <p className="rounded-xl border border-dashed border-plum-200 bg-pastel-bg px-4 py-8 text-center text-sm text-plum-800/60">{text}</p>;
}
