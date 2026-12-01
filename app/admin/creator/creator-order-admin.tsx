"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { createClient, hasSupabaseConfig } from "../../lib/supabase-browser";
import CreatorOrders from "./creator-orders";
import CreatorSettlement from "./creator-settlement";
import {
  date,
  monthLabel,
  monthNow,
  type Action,
  type LedgerDetail,
  type LedgerRow,
  type Settlement,
} from "./order-ledger-data";
import "./order-ledger.css";

const nav = [
  { path: "/admin/creator", label: "Hồ sơ Creator" },
  { path: "/admin/creator/don-hang", label: "Đơn hàng", mode: "orders" },
  { path: "/admin/creator/doi-soat", label: "Đối soát", mode: "settlement" },
  { path: "/admin/creator/cau-hinh", label: "Cấu hình", mode: "settings" },
] as const;

type Mode = "orders" | "settlement" | "settings";
type Ledger = { rows: LedgerRow[]; return_days: number };
type Result<T> = { data: T; month: string; at: string };

export default function CreatorOrderAdmin({ mode }: { mode: Mode }) {
  const [db] = useState(() => (hasSupabaseConfig ? createClient() : null));
  const [access, setAccess] = useState<
    "checking" | "allowed" | "denied" | "unavailable"
  >(db ? "checking" : "unavailable");
  const [month, setMonth] = useState(monthNow);
  const [range, setRange] = useState("recent");
  const [ledger, setLedger] = useState<Result<Ledger> | null>(null);
  const [settlement, setSettlement] = useState<Result<Settlement> | null>(null);
  const [selected, setSelected] = useState(() => {
    if (mode !== "orders" || typeof window === "undefined") return "";
    const id = new URLSearchParams(window.location.search).get("order") ?? "";
    return /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(id) ? id : "";
  });
  const [detail, setDetail] = useState<LedgerDetail | null>(null);
  const [detailError, setDetailError] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [refresh, setRefresh] = useState(0);
  const [busy, setBusy] = useState(false);
  const inFlight = useRef(false);
  const selectedMonth = mode === "orders" && range === "recent" ? "" : month;
  const databaseMonth = selectedMonth ? selectedMonth + "-01" : null;

  useEffect(() => {
    if (!db) return;
    let active = true;
    let authorizedId: string | undefined;
    const { data: subscription } = db.auth.onAuthStateChange(
      (event, session) => {
        if (!active || !authorizedId || event === "INITIAL_SESSION") return;
        if (session?.user.id !== authorizedId) {
          authorizedId = undefined;
          setAccess("denied");
          setLedger(null);
          setSettlement(null);
          setDetail(null);
        }
      },
    );
    async function authorize() {
      try {
        if (!db) return;
        const { data } = await db.auth.getUser();
        if (!active) return;
        if (!data.user) {
          setAccess("denied");
          return;
        }
        authorizedId = data.user.id;
        const { data: admin, error } = await db.rpc("is_creator_admin");
        if (active && authorizedId)
          setAccess(
            error ? "unavailable" : admin === true ? "allowed" : "denied",
          );
      } catch {
        if (active) setAccess("unavailable");
      }
    }
    void authorize();
    return () => {
      active = false;
      subscription.subscription.unsubscribe();
    };
  }, [db]);

  useEffect(() => {
    if (!db || access !== "allowed") return;
    let active = true;
    const load = async () => {
      try {
        const { data, error } =
          mode === "settings"
            ? await db.rpc("admin_get_creator_order_settings")
            : await db.rpc(
                mode === "settlement"
                  ? "admin_creator_settlement"
                  : "admin_creator_orders",
                { p_month: databaseMonth },
              );
        if (!active) return;
        if (error || !data) throw error;
        setError("");
        const at = new Date().toISOString();
        if (mode === "settlement")
          setSettlement({ data, month: selectedMonth, at });
        else
          setLedger({
            data: mode === "settings" ? { rows: [], return_days: data } : data,
            month: selectedMonth,
            at,
          });
      } catch {
        if (active)
          setError(
            "Chưa tải được dữ liệu. Kiểm tra các bản cập nhật Supabase hoặc thử tải lại.",
          );
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, [access, databaseMonth, db, mode, refresh, selectedMonth]);

  useEffect(() => {
    if (!db || access !== "allowed" || mode !== "orders" || !selected) return;
    let active = true;
    const load = async () => {
      try {
        const { data, error } = await db.rpc("admin_creator_order_detail", {
          p_order: selected,
        });
        if (!active) return;
        if (error || !data) throw error;
        setDetail(data);
        setDetailError("");
      } catch {
        if (active)
          setDetailError("Không tìm thấy hoặc chưa tải được chi tiết đơn này.");
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, [access, db, mode, refresh, selected]);

  async function mutate(
    rpc: string,
    params: Record<string, unknown>,
    success: string,
  ) {
    if (!db || access !== "allowed" || inFlight.current) return false;
    inFlight.current = true;
    setBusy(true);
    setMessage("");
    try {
      const { error } = await db.rpc(rpc, params);
      if (error) {
        setMessage(
          error.code === "P0001" ? error.message : "Chưa lưu được cập nhật.",
        );
        return false;
      }
      setRefresh((value) => value + 1);
      setMessage(success);
      return true;
    } catch {
      setMessage("Chưa lưu được cập nhật.");
      return false;
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  }

  function saveOrder(
    id: string,
    action: Action,
    note: string,
    rate: number | null,
    at: string | null = null,
  ) {
    return mutate(
      "admin_update_creator_order",
      { p_order: id, p_action: action, p_note: note, p_rate_bps: rate, p_at: at },
      "Đã cập nhật đơn.",
    );
  }

  function saveSettings(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const days = Number(new FormData(event.currentTarget).get("days"));
    void mutate(
      "admin_creator_return_window",
      { p_days: days },
      "Đã lưu hạn đổi trả cho các đơn mới.",
    );
  }

  const currentLedger = ledger?.month === selectedMonth ? ledger : null;
  const currentSettlement =
    settlement?.month === selectedMonth ? settlement : null;
  const loaded = mode === "settlement" ? currentSettlement : currentLedger;
  if (access !== "allowed")
    return (
      <main className="min-h-screen bg-[#f4f1e8] p-6 text-[#18352c]">
        <div className="mx-auto max-w-2xl rounded-xl bg-white p-6">
          <h1 className="text-xl font-bold">Quản trị đơn Creator</h1>
          <p className="mt-2" role="status">
            {access === "checking"
              ? "Đang kiểm tra quyền quản trị…"
              : access === "denied"
                ? "Trang này dành cho tài khoản quản trị viên."
                : "Chưa kiểm tra được quyền quản trị. Hãy tải lại trang."}
          </p>
          {access !== "checking" && (
            <Link href="/tai-khoan" className="mt-3 inline-block underline">
              Về tài khoản
            </Link>
          )}
        </div>
      </main>
    );

  return (
    <div className="creator-ledger">
      <aside className="cl-nav">
        <Link className="cl-brand" href="/admin/creator">
          <strong>Bloomie</strong>
          <small>Quản trị Creator</small>
        </Link>
        <nav aria-label="Quản trị Creator">
          {nav.map((item) => (
            <Link
              key={item.path}
              href={item.path}
              aria-current={
                "mode" in item && item.mode === mode ? "page" : undefined
              }
            >
              {item.label}
            </Link>
          ))}
        </nav>
      </aside>
      <main className="cl-body">
        <header className="cl-between cl-header">
          <div>
            <h1>
              {mode === "orders"
                ? "Sổ ghi nhận đơn từ Creator"
                : mode === "settlement"
                  ? "Đối soát tháng " + monthLabel(month)
                  : "Cấu hình đơn Creator"}
            </h1>
            <p>
              {mode === "orders"
                ? "Đơn đặt qua mã hoặc link Creator được ghi nhận tự động."
                : mode === "settlement"
                  ? "Tổng hợp hoa hồng theo Creator. Chốt kỳ để khóa số liệu."
                  : "Thiết lập số ngày đổi trả dùng khi duyệt hoa hồng."}
              {mode === "orders" && currentLedger && (
                <> Cập nhật lúc {date(currentLedger.at)}.</>
              )}
            </p>
          </div>
          {mode !== "settings" && (
            <div className="cl-toolbar">
              {mode === "orders" && (
                <label className="cl-field">
                  Thời gian
                  <select
                    value={range}
                    disabled={busy}
                    onChange={(event) => {
                      setRange(event.target.value);
                      setError("");
                    }}
                  >
                    <option value="recent">30 ngày gần nhất</option>
                    <option value="month">Theo tháng</option>
                  </select>
                </label>
              )}
              {(mode === "settlement" || range === "month") && (
                <label className="cl-field">
                  Tháng
                  <input
                    type="month"
                    aria-label="Tháng"
                    value={month}
                    max={monthNow()}
                    disabled={busy}
                    onChange={(event) => {
                      if (event.target.value) {
                        setMonth(event.target.value);
                        setError("");
                      }
                    }}
                  />
                </label>
              )}
            </div>
          )}
        </header>
        {message && (
          <div className="cl-strip" role="status">
            {message}
          </div>
        )}
        {error ? (
          <div className="cl-strip cl-between" data-tone="error" role="alert">
            {error}
            <button
              type="button"
              className="cl-button"
              onClick={() => {
                setError("");
                setRefresh((value) => value + 1);
              }}
            >
              Tải lại
            </button>
          </div>
        ) : (
          !loaded && <p role="status">Đang tải dữ liệu…</p>
        )}
        {mode === "orders" && currentLedger && (
          <CreatorOrders
            rows={currentLedger.data.rows}
            now={Date.parse(currentLedger.at)}
            selected={selected}
            detail={detail?.row.id === selected ? detail : null}
            detailLoading={Boolean(
              selected && detail?.row.id !== selected && !detailError,
            )}
            detailError={detailError}
            busy={busy}
            onSelect={(id) => {
              setSelected(id);
              setDetailError("");
            }}
            onSave={saveOrder}
          />
        )}
        {mode === "settlement" && currentSettlement && (
          <CreatorSettlement
            key={month}
            data={currentSettlement.data}
            month={month}
            busy={busy}
            canClose={month < monthNow()}
            onClose={() =>
              void mutate(
                "admin_close_creator_settlement",
                { p_month: databaseMonth },
                "Đã chốt và khóa kỳ.",
              )
            }
            onDefer={() =>
              void mutate(
                "admin_defer_creator_orders",
                { p_month: databaseMonth },
                "Đã chuyển các đơn chờ duyệt sang kỳ sau.",
              )
            }
            onExclude={(id) => {
              if (window.confirm("Loại hoa hồng của đơn bị gắn cờ này?"))
                void saveOrder(
                  id,
                  "exclude",
                  "Loại tại màn hình đối soát.",
                  null,
                );
            }}
            onPaid={(id) =>
              void mutate(
                "admin_mark_creator_paid",
                { p_month: databaseMonth, p_creator: id },
                "Đã ghi nhận thanh toán.",
              )
            }
            onImport={(platform, rows) =>
              mutate(
                "admin_import_creator_report",
                { p_month: databaseMonth, p_platform: platform, p_rows: rows },
                "Đã nhập báo cáo sàn.",
              )
            }
          />
        )}
        {mode === "settings" && currentLedger && (
          <form
            key={currentLedger.data.return_days}
            className="cl-box space-y-3 max-w-lg"
            onSubmit={saveSettings}
          >
            <h2>Hạn đổi trả</h2>
            <p>
              Áp dụng cho đơn Creator mới. Đơn cũ giữ số ngày đã ghi nhận khi
              đặt.
            </p>
            <label className="cl-field">
              Số ngày sau khi giao hàng
              <input
                name="days"
                type="number"
                required
                min={1}
                max={365}
                step={1}
                defaultValue={currentLedger.data.return_days}
                disabled={busy}
              />
            </label>
            <button
              type="submit"
              className="cl-button"
              data-primary="true"
              disabled={busy}
            >
              Lưu cấu hình
            </button>
          </form>
        )}
      </main>
    </div>
  );
}
