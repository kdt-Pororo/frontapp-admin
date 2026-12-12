"use client";

import { useState } from "react";
import {
    advanceOrderApi,
    listOrdersApi,
    listProductsApi,
    updateProductVisibleApi,
} from "@/api/admin.api";
import type { OrderDTO, OrderStatus, ProductDTO } from "@/types/admin.type";
import AdminShell, {
    EmptyRow,
    ErrorBox,
    PageHead,
    Pagination,
    StatGrid,
    TabButtons,
    cardClass,
    errorText,
    linkButtonClass,
    pillClass,
    primaryButtonClass,
    selectClass,
    tdClass,
    thClass,
    useAdminQuery,
} from "../_components/AdminShell";

const ON = { bg: "#E4F3EC", fg: "#0F6E4E" };
const OFF = { bg: "#EDF2F5", fg: "#41596A" };
const WARN = { bg: "#FDF0DC", fg: "#92610C" };
const STOP = { bg: "#FDECEA", fg: "#A32019" };
const ORDER_STATUS: Record<OrderStatus, { label: string; tone: typeof ON; next?: string }> = {
    PLACED: { label: "주문 접수", tone: WARN },
    UNSHIPPED: { label: "출고 대기", tone: WARN, next: "배송중으로 변경" },
    ONDELIVERY: { label: "배송중", tone: ON, next: "배송 완료로 변경" },
    COMPLETE: { label: "배송 완료", tone: OFF },
    CANCELLED: { label: "취소됨", tone: STOP },
};
const CATEGORY_LABEL: Record<string, string> = {
    bath: "목욕용품", clothes: "의류", feeding: "수유용품", gift: "선물", mom: "산모용품", sleep: "수면용품",
};
const code = "rounded bg-[#EDF2F5] px-1.25 py-px font-mono text-xs";
const won = (n: number) => `${n.toLocaleString()}원`;
const pad = (n: number) => String(n).padStart(2, "0");
const short = (v: string) => {
    const d = new Date(v);
    return `${pad(d.getMonth() + 1)}.${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
};
const md = (v: string) => {
    const d = new Date(v);
    return `${pad(d.getMonth() + 1)}.${pad(d.getDate())}`;
};
function delivery(o: OrderDTO) {
    if (o.cancelled_at) return `${md(o.cancelled_at)} 취소`;
    if (o.delivered_at) return `${md(o.delivered_at)} 완료`;
    if (o.shipped_at) return `${md(o.shipped_at)} 발송`;
    return "—";
}

type Tab = "PRODUCT" | "ORDER";

export default function ShopPage() {
    const [tab, setTab] = useState<Tab>("ORDER");
    const [filter, setFilter] = useState("");
    const [q, setQ] = useState("");
    const [term, setTerm] = useState("");
    const [page, setPage] = useState(1);
    const [busyId, setBusyId] = useState<number | null>(null);
    const isProduct = tab === "PRODUCT";
    // 탭 건수 때문에 두 목록을 모두 불러오고, 필터 · 검색 · 페이지는 활성 탭에만 적용합니다.
    const products = useAdminQuery(
        (signal) => listProductsApi(isProduct ? { category: filter, q: term, page } : { page: 1 }, signal),
        [isProduct, filter, term, page],
    );
    const orders = useAdminQuery(
        (signal) => listOrdersApi(!isProduct ? { status: filter, q: term, page } : { page: 1 }, signal),
        [isProduct, filter, term, page],
    );
    const current = isProduct ? products : orders;
    const data = current.data;

    const ps = products.data?.stats;
    const os = orders.data?.stats;
    const stats = isProduct
        ? [
            { label: "노출 중", value: String(ps?.visible ?? "—"), tone: "#0F6E4E", note: "앱 목록에 표시" },
            { label: "미노출", value: String(ps?.hidden ?? "—"), tone: "#5C7382", note: "product_is_visible = false" },
            { label: "전체 상품", value: String(ps?.total ?? "—"), tone: "#92610C", note: "products 테이블 기준" },
            { label: "등록 판매처", value: String(ps?.sellers ?? "—"), tone: "#294451", note: "외부 링크 연결" },
        ]
        : [
            { label: "출고 대기", value: String(os?.unshipped ?? "—"), tone: "#92610C", note: "UNSHIPPED · 판매처 확인 필요" },
            { label: "배송 중", value: String(os?.ondelivery ?? "—"), tone: "#0F6E4E", note: "ONDELIVERY" },
            { label: "이번 달 완료", value: String(os?.complete_month ?? "—"), tone: "#294451", note: "COMPLETE" },
            { label: "취소", value: String(os?.cancelled ?? "—"), tone: "#A32019", note: "order_cancelled_at 기록" },
        ];
    const filters: [string, string][] = isProduct
        ? [["", "전체 카테고리"], ...(products.data?.categories ?? []).map((c): [string, string] => [c, CATEGORY_LABEL[c] ?? c])]
        : [["", "전체 상태"], ["PLACED", "주문 접수"], ["UNSHIPPED", "출고 대기"], ["ONDELIVERY", "배송중"], ["COMPLETE", "배송 완료"], ["CANCELLED", "취소됨"]];
    const cols = isProduct
        ? ["상품명", "카테고리", "판매처", "가격", "노출", "누적 주문", "상품 ID", "관리"]
        : ["주문번호", "주문자", "상품", "결제금액", "상태", "주문일시", "배송", "관리"];

    // 조치한 행에 진행 상태를 표시하고 성공 뒤 상품·주문 목록을 서버에서 다시 읽습니다.
    async function act(id: number, run: () => Promise<unknown>) {
        setBusyId(id);
        try {
            await run();
            current.reload();
        } catch (cause) {
            current.setError(errorText(cause));
        } finally {
            setBusyId(null);
        }
    }

    function productRow(p: ProductDTO) {
        return (
            <tr key={p.id}>
                <td className={`${tdClass} whitespace-normal font-semibold`}>{p.name}</td>
                <td className={`${tdClass} text-[#41596A]`}>{CATEGORY_LABEL[p.category] ?? p.category}</td>
                <td className={`${tdClass} whitespace-normal text-[#41596A]`}>{p.seller}</td>
                <td className={`${tdClass} font-semibold`}>{won(p.price)}</td>
                <td className={tdClass}>
                    <span style={{ background: (p.visible ? ON : OFF).bg, color: (p.visible ? ON : OFF).fg }} className={pillClass}>
                        {p.visible ? "노출" : "미노출"}
                    </span>
                </td>
                <td className={`${tdClass} text-[#5C7382]`}>{p.orders}건</td>
                <td className={`${tdClass} text-[#5C7382]`}>#{p.id}</td>
                <td className={tdClass}>
                    <button
                        type="button"
                        disabled={busyId === p.id}
                        onClick={() => act(p.id, () => updateProductVisibleApi(p.id, !p.visible))}
                        className={`${linkButtonClass} text-[#10716C] disabled:opacity-40`}>
                        {p.visible ? "숨기기" : "노출하기"}
                    </button>
                </td>
            </tr>
        );
    }

    function orderRow(o: OrderDTO) {
        const st = ORDER_STATUS[o.status] ?? { label: o.status || "알 수 없음", tone: OFF };
        return (
            <tr key={o.id}>
                <td className={`${tdClass} whitespace-normal font-semibold`}>ORD-{o.id}</td>
                <td className={`${tdClass} text-[#41596A]`}>{o.user_name}</td>
                <td className={`${tdClass} whitespace-normal text-[#41596A]`}>{o.product_name} · {o.quantity}개</td>
                <td className={`${tdClass} font-semibold`}>{won(o.amount)}</td>
                <td className={tdClass}>
                    <span style={{ background: st.tone.bg, color: st.tone.fg }} className={pillClass}>{st.label}</span>
                </td>
                <td className={`${tdClass} text-[#5C7382]`}>{short(o.created_at)}</td>
                <td className={`${tdClass} text-[#5C7382]`}>{delivery(o)}</td>
                <td className={tdClass}>
                    {"next" in st && st.next ? (
                        <button
                            type="button"
                            disabled={busyId === o.id}
                            onClick={() => act(o.id, () => advanceOrderApi(o.id))}
                            className={`${linkButtonClass} text-[#10716C] disabled:opacity-40`}>
                            {st.next}
                        </button>
                    ) : (
                        <span className="text-[12.5px] text-[#9AACB8]">—</span>
                    )}
                </td>
            </tr>
        );
    }

    return (
        <AdminShell active="shop" subtitle="관리자 · 베이비샵 상품 · 주문">
            <PageHead
                title="베이비샵"
                description="임신·출산 용품을 큐레이션해 외부 판매처로 연결합니다. 결제는 외부에서 일어나고 주문 상태는 운영자가 수동으로 맞춥니다."
                action={
                    <button type="button" className={`${primaryButtonClass} disabled:opacity-50`} disabled title="상품 등록 API 준비 중">
                        상품 등록
                    </button>
                }
            />

            <div className="mb-4.5 flex flex-wrap gap-2.5">
                <TabButtons
                    tabs={[
                        { key: "PRODUCT" as Tab, label: "상품", count: products.data?.stats.total ?? 0 },
                        { key: "ORDER" as Tab, label: "주문", count: orders.data?.stats.total ?? 0 },
                    ]}
                    active={tab}
                    onPick={(t) => {
                        setTab(t);
                        setFilter("");
                        setQ("");
                        setTerm("");
                        setPage(1);
                    }}
                    className="h-11 px-5.5 text-[13.5px]"
                />
            </div>

            <StatGrid stats={stats} />
            <ErrorBox message={current.error} />

            <div className="mb-3 flex flex-wrap items-center gap-2.5">
                <h2 className="text-[15px] font-semibold">{isProduct ? "상품 목록" : "주문 목록"}</h2>
                <form
                    onSubmit={(e) => {
                        e.preventDefault();
                        setPage(1);
                        setTerm(q);
                    }}
                    className="ml-auto flex flex-wrap gap-2">
                    <select
                        aria-label="필터"
                        value={filter}
                        onChange={(e) => {
                            setPage(1);
                            setFilter(e.target.value);
                        }}
                        className={selectClass}>
                        {filters.map(([v, l]) => (
                            <option key={v} value={v}>{l}</option>
                        ))}
                    </select>
                    <input
                        type="search"
                        value={q}
                        onChange={(e) => setQ(e.target.value)}
                        placeholder={isProduct ? "상품명 · 판매처 검색" : "주문번호 · 주문자 검색"}
                        aria-label="검색"
                        className={`${selectClass} w-55 text-[#294451]`}
                    />
                </form>
            </div>

            <section className={`${cardClass} mb-4 overflow-hidden`}>
                <div className="overflow-x-auto">
                    <table className="w-full border-collapse">
                        <thead>
                            <tr>
                                {cols.map((c) => (
                                    <th key={c} className={thClass}>{c}</th>
                                ))}
                            </tr>
                        </thead>
                        <tbody>
                            {current.loading && !data && <EmptyRow colSpan={8} text="불러오는 중…" />}
                            {data && data.items.length === 0 && (
                                <EmptyRow colSpan={8} text={isProduct ? "등록된 상품이 없습니다." : "주문 내역이 없습니다."} />
                            )}
                            {isProduct ? products.data?.items.map(productRow) : orders.data?.items.map(orderRow)}
                        </tbody>
                    </table>
                </div>
            </section>

            {data && data.total > data.page_size && (
                <div className="mb-4 flex">
                    <Pagination page={data.page} total={data.total} pageSize={data.page_size} onPage={setPage} />
                </div>
            )}

            <div className="flex flex-wrap gap-3.5">
                <p className="min-w-0 flex-[1_1_340px] rounded-xl border border-[#F0DCBC] bg-[#FFF8EC] px-4 py-3.5 text-[12.5px] text-[#7A510A]">
                    <strong>주문 상태에 &apos;취소&apos;가 없습니다.</strong>{" "}
                    <code className={code}>OrderStatusEnum</code>은 UNSHIPPED ·
                    ONDELIVERY · COMPLETE 셋뿐인데{" "}
                    <code className={code}>order_cancelled_at</code> 컬럼은 따로
                    있습니다. 지금은 취소 주문을 상태로 구분할 수 없어 화면에서
                    별도 배지로 표시했습니다. enum에 CANCELLED를 추가하는 쪽을
                    권합니다.
                </p>
                <p className="min-w-0 flex-[1_1_340px] rounded-xl border border-[#E6EDF2] bg-[#F8FBFC] px-4 py-3.5 text-[12.5px] text-[#41596A]">
                    <strong>결제가 외부에서 일어납니다.</strong>{" "}
                    <code className={code}>product_external_url</code>로 넘어간
                    뒤의 실제 구매는 NESTEP이 알 수 없습니다. 내부 Order는
                    사용자가 앱에서 남긴 기록이라, 운영자가 판매처 확인 후 상태를
                    바꾸는 흐름이 전제입니다. 상태 변경에도 사유와 처리자가
                    남습니다.
                </p>
            </div>
        </AdminShell>
    );
}
