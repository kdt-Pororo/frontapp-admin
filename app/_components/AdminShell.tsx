"use client";

import Link from "next/link";
import {
    useCallback,
    useEffect,
    useState,
    useSyncExternalStore,
    type DependencyList,
    type FormEvent,
    type ReactNode,
} from "react";
import {
    AdminApiError,
    adminBadgesApi,
    adminSessionApi,
    adminLoginApi,
    adminLogoutApi,
} from "@/api/admin.api";
import type {
    AdminBadgeCountDTO,
    AdminMenuGroup,
    AdminMenuKey,
} from "@/types/admin.type";

export const inputClass =
    "w-full rounded-xl border border-[#DCE5EC] bg-white px-4 py-3 text-sm outline-none focus:border-[#1B3E59] focus:ring-2 focus:ring-[#1B3E59]/10";
export const buttonClass =
    "rounded-xl bg-[#1B3E59] px-5 py-3 text-sm font-semibold text-white disabled:opacity-40";
export const cardClass = "rounded-2xl border border-[#E1E9EF] bg-white";
export const thClass =
    "whitespace-nowrap border-b border-[#EEF2F5] bg-[#F8FBFC] px-3.5 py-3 text-left text-[13px] font-semibold text-[#5C7382]";
export const tdClass =
    "whitespace-nowrap border-b border-[#EEF2F5] px-3.5 py-3 text-[13px]";
export const pillClass =
    "inline-block rounded-full px-2.5 py-0.75 text-[11.5px] font-semibold";
export const selectClass =
    "h-10 rounded-[11px] border border-[#DCE5EC] bg-white px-3 text-[13px] text-[#41596A]";
export const ghostButtonClass =
    "h-10.5 rounded-xl border border-[#DCE5EC] bg-white px-4.5 text-[13.5px] text-[#294451]";
export const primaryButtonClass =
    "h-10.5 rounded-xl bg-[#1B3E59] px-4.5 text-[13.5px] font-semibold text-white";
export const linkButtonClass =
    "cursor-pointer border-0 bg-transparent text-[12.5px] font-semibold";

export function PageHead({
    title,
    description,
    action,
}: {
    title: string;
    description: string;
    action?: ReactNode;
}) {
    return (
        <div className="mb-4.5 flex flex-wrap items-end gap-3">
            <div>
                <h1 className="mb-1.5 text-[26px] font-bold tracking-tight">
                    {title}
                </h1>
                <p className="text-[13.5px] text-[#5C7382]">{description}</p>
            </div>
            {action && <div className="ml-auto">{action}</div>}
        </div>
    );
}

export function StatGrid({
    stats,
}: {
    stats: { label: string; value: string; tone: string; note: string }[];
}) {
    return (
        <div className="mb-4.5 grid grid-cols-4 gap-3.5">
            {stats.map((s) => (
                <div key={s.label} className={`${cardClass} p-4.5`}>
                    <p className="mb-2.5 text-[12.5px] text-[#5C7382]">
                        {s.label}
                    </p>
                    <p
                        style={{ color: s.tone }}
                        className="mb-2 text-[26px] font-bold tracking-tight">
                        {s.value}
                    </p>
                    <p className="text-xs text-[#5C7382]">{s.note}</p>
                </div>
            ))}
        </div>
    );
}

export function TabButtons<K extends string>({
    tabs,
    active,
    onPick,
    className = "h-10.5 px-4.5 text-[13px]",
}: {
    tabs: { key: K; label: string; count: number }[];
    active: K;
    onPick: (key: K) => void;
    className?: string;
}) {
    return (
        <>
            {tabs.map((t) => {
                const on = t.key === active;
                return (
                    <button
                        key={t.key}
                        type="button"
                        aria-pressed={on}
                        onClick={() => onPick(t.key)}
                        className={`${className} rounded-xl border font-semibold ${on ? "border-[#1B3E59] bg-[#1B3E59] text-white" : "border-[#DCE5EC] bg-white text-[#5C7382]"}`}>
                        {t.label} <span className="font-bold">{t.count}</span>
                    </button>
                );
            })}
        </>
    );
}

export const MENU: AdminMenuGroup[] = [
    {
        title: "운영",
        items: [
            { key: "dashboard", label: "대시보드", href: "/" },
            {
                key: "doctors",
                label: "의료진 가입 신청",
                href: "/doctors",
                badge: "doctors",
            },
            { key: "members", label: "회원 관리 및 알람", href: "/members" },
            {
                key: "reports",
                label: "커뮤니티 신고",
                href: "/reports",
                badge: "reports",
            },
        ],
    },
    {
        title: "감사 · 데이터",
        items: [
            {
                key: "record-access",
                label: "진료기록 접근 감사",
                href: "/record-access",
            },
            { key: "hospitals", label: "병원 디렉터리", href: "/hospitals" },
            { key: "shop", label: "베이비샵 상품 · 주문", href: "/shop" },
            { key: "admins", label: "관리자 계정", href: "/admins" },
        ],
    },
];
const badgeClass: Record<string, string> = {
    doctors: "bg-[#FDF0DC] text-[#92610C]",
    reports: "bg-[#FDECEA] text-[#A32019]",
};

export function errorText(cause: unknown) {
    if (cause instanceof AdminApiError && cause.status === 401)
        return "관리자 세션이 만료되었습니다. 새로고침 후 다시 로그인해 주세요.";
    return cause instanceof Error ? cause.message : "요청을 처리하지 못했습니다.";
}

type AdminAuth = "checking" | "guest" | "ready";
let adminAuth: AdminAuth = "checking";
const authListeners = new Set<() => void>();
function setAdminAuth(next: AdminAuth) {
    if (adminAuth === next) return;
    adminAuth = next;
    authListeners.forEach((listener) => listener());
}
function subscribeAdminAuth(listener: () => void) {
    authListeners.add(listener);
    return () => {
        authListeners.delete(listener);
    };
}
/** 관리자 로그인 상태. AdminShell 이 세션 확인 · 로그인 · 로그아웃 때 갱신합니다. */
export function useAdminAuth() {
    return useSyncExternalStore(
        subscribeAdminAuth,
        () => adminAuth,
        () => "checking" as const,
    );
}

/** 화면 데이터 조회: 로그인된 뒤에만 불러오며, deps 가 바뀌거나 reload() 를 부르면 다시 불러옵니다. */
export function useAdminQuery<T>(
    fetcher: (signal: AbortSignal) => Promise<T>,
    deps: DependencyList,
) {
    const [data, setData] = useState<T | null>(null);
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(true);
    const [tick, setTick] = useState(0);
    const auth = useAdminAuth();
    // eslint-disable-next-line react-hooks/exhaustive-deps
    const load = useCallback(fetcher, deps);
    useEffect(() => {
        if (auth !== "ready") return;
        // 필터나 페이지가 바뀌면 이전 요청이 늦게 돌아와도 현재 화면을 덮지 않게 합니다.
        const controller = new AbortController();
        Promise.resolve().then(() => {
            if (!controller.signal.aborted) setLoading(true);
        });
        load(controller.signal)
            .then((result) => {
                if (!controller.signal.aborted) {
                    setData(result);
                    setError("");
                }
            })
            .catch((cause) => {
                if (!controller.signal.aborted) setError(errorText(cause));
            })
            .finally(() => {
                if (!controller.signal.aborted) setLoading(false);
            });
        return () => controller.abort();
    }, [load, tick, auth]);
    const reload = useCallback(() => setTick((v) => v + 1), []);
    return { data, error, loading, reload, setError };
}

export function ErrorBox({ message }: { message: string }) {
    if (!message) return null;
    return (
        <p role="alert" className="mb-4 rounded-xl bg-[#FDECEA] p-4 text-sm text-[#A32019]">
            {message}
        </p>
    );
}

export function EmptyRow({ colSpan, text }: { colSpan: number; text: string }) {
    return (
        <tr>
            <td colSpan={colSpan} className="px-3.5 py-10 text-center text-[13px] text-[#5C7382]">
                {text}
            </td>
        </tr>
    );
}

const pageClass =
    "flex h-9.5 min-w-9.5 items-center justify-center rounded-[11px] border text-[13px] disabled:opacity-40";

export function Pagination({
    page,
    total,
    pageSize,
    onPage,
}: {
    page: number;
    total: number;
    pageSize: number;
    onPage: (page: number) => void;
}) {
    const last = Math.max(1, Math.ceil(total / pageSize));
    const start = Math.max(1, Math.min(page - 2, last - 4));
    const pages = Array.from({ length: Math.min(5, last) }, (_, i) => start + i);
    return (
        <nav aria-label="페이지 이동" className="ml-auto flex items-center gap-1.5">
            <button
                type="button"
                disabled={page <= 1}
                onClick={() => onPage(page - 1)}
                className={`${pageClass} border-[#DCE5EC] bg-white px-3 text-[#5C7382]`}>
                이전
            </button>
            {pages.map((n) => (
                <button
                    key={n}
                    type="button"
                    aria-current={n === page ? "page" : undefined}
                    onClick={() => onPage(n)}
                    className={`${pageClass} ${n === page ? "border-[#1B3E59] bg-[#1B3E59] font-bold text-white" : "border-[#DCE5EC] bg-white text-[#41596A]"}`}>
                    {n}
                </button>
            ))}
            <button
                type="button"
                disabled={page >= last}
                onClick={() => onPage(page + 1)}
                className={`${pageClass} border-[#DCE5EC] bg-white px-3 text-[#41596A]`}>
                다음
            </button>
        </nav>
    );
}

export default function AdminShell({
    active,
    subtitle,
    badges,
    children,
}: {
    active: AdminMenuKey;
    subtitle: string;
    badges?: Partial<AdminBadgeCountDTO>;
    children: ReactNode;
}) {
    const [fetchedBadges, setFetchedBadges] = useState<AdminBadgeCountDTO | null>(null);
    const auth = useAdminAuth();
    const setAuth = setAdminAuth;
    const [username, setUsername] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState("");
    const [busy, setBusy] = useState(false);

    useEffect(() => {
        const controller = new AbortController();
        adminSessionApi(controller.signal)
            .then((r) => {
                if (!controller.signal.aborted) {
                    setUsername(r.username);
                    setAuth("ready");
                }
            })
            .catch((cause) => {
                if (!controller.signal.aborted) {
                    setAuth("guest");
                    if (
                        !(
                            cause instanceof AdminApiError &&
                            cause.status === 401
                        )
                    )
                        setError("관리자 서버에 연결하지 못했습니다.");
                }
            });
        return () => controller.abort();
    }, []);

    useEffect(() => {
        if (auth !== "ready") return;
        const controller = new AbortController();
        adminBadgesApi(controller.signal)
            .then((r) => {
                if (!controller.signal.aborted) setFetchedBadges(r);
            })
            .catch(() => {});
        return () => controller.abort();
    }, [auth]);
    const menuBadges = { ...fetchedBadges, ...badges };

    async function login(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        setBusy(true);
        setError("");
        try {
            await adminLoginApi(username, password);
            setPassword("");
            setAuth("ready");
        } catch (cause) {
            setError(
                cause instanceof Error
                    ? cause.message
                    : "요청을 처리하지 못했습니다.",
            );
        } finally {
            setBusy(false);
        }
    }
    async function logout() {
        setBusy(true);
        try {
            await adminLogoutApi();
            setAuth("guest");
        } catch (cause) {
            setError(
                cause instanceof Error
                    ? cause.message
                    : "요청을 처리하지 못했습니다.",
            );
        } finally {
            setBusy(false);
        }
    }

    if (auth === "checking")
        return (
            <main role="status" className="p-16 text-center">
                관리자 로그인 상태를 확인하고 있습니다.
            </main>
        );
    if (auth === "guest")
        return (
            <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-6 py-16">
                <p className="text-sm font-semibold text-[#10716C]">
                    NESTEP 관리자
                </p>
                <h1 className="mt-4 text-3xl font-bold">운영 콘솔</h1>
                <p className="mt-4 text-sm leading-7 text-[#5C7382]">
                    관리자 계정으로 로그인해 주세요. 모든 처리는 사유와 함께
                    기록됩니다.
                </p>
                <form
                    onSubmit={login}
                    className="mt-8 space-y-5 rounded-2xl border border-[#E1E9EF] bg-white p-8">
                    <label className="block text-sm">
                        관리자 아이디
                        <input
                            autoComplete="username"
                            value={username}
                            onChange={(e) => setUsername(e.target.value)}
                            required
                            className={`${inputClass} mt-2`}
                        />
                    </label>
                    <label className="block text-sm">
                        비밀번호
                        <input
                            type="password"
                            autoComplete="current-password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            required
                            className={`${inputClass} mt-2`}
                        />
                    </label>
                    {error && (
                        <p role="alert" className="text-sm text-[#A32019]">
                            {error}
                        </p>
                    )}
                    <button className={`${buttonClass} w-full`} disabled={busy}>
                        {busy ? "로그인 중…" : "관리자 로그인"}
                    </button>
                </form>
            </main>
        );

    return (
        <>
            <header className="sticky top-0 z-30 bg-[#1B3E59] text-white">
                <div className="mx-auto flex h-20 max-w-480 items-center gap-5 px-8">
                <span className="flex-none text-xl font-bold tracking-tight">NESTEP</span>
                <span className="min-w-0 truncate border-l border-white/20 pl-5 text-sm text-[#C5D8E6]">
                    {subtitle}
                </span>
                <div className="ml-auto flex flex-none items-center gap-4">
                    <span className="text-sm text-[#C5D8E6]">{username}</span>
                    <button
                        type="button"
                        onClick={logout}
                        disabled={busy}
                        className="h-9.5 rounded-xl border border-white/25 bg-white/10 px-4 text-[13px] disabled:opacity-40">
                        로그아웃
                    </button>
                </div>
                </div>
            </header>
            <div className="mx-auto flex max-w-480 flex-wrap">
                <nav
                    aria-label="관리 메뉴"
                    className="sticky top-20 h-[calc(100vh-5rem)] min-w-0 max-w-[232px] flex-[1_1_200px] self-start overflow-y-auto border-r border-[#E1E9EF] bg-white px-3.5 py-5">
                    {MENU.map((group) => (
                        <div key={group.title} className="mb-5 last:mb-0">
                            <p className="mx-3.5 mb-2.5 text-[11.5px] font-semibold tracking-wide text-[#5C7382]">
                                {group.title}
                            </p>
                            {group.items.map((item) => {
                                const on = item.key === active;
                                const count = item.badge && menuBadges[item.badge];
                                return (
                                    <Link
                                        key={item.key}
                                        href={item.href}
                                        aria-current={on ? "page" : undefined}
                                        className={`flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-[13.5px] ${on ? "bg-[#1B3E59] font-semibold text-white" : "text-[#41596A] hover:bg-[#EDF5F8] hover:text-[#1B3E59]"}`}>
                                        {item.label}
                                        {!!count && (
                                            <span
                                                className={`ml-auto rounded-full px-2 py-0.5 text-[11.5px] font-bold ${on ? "bg-white/20 text-white" : badgeClass[item.badge!]}`}>
                                                {count}
                                            </span>
                                        )}
                                    </Link>
                                );
                            })}
                        </div>
                    ))}
                </nav>
                <main className="min-w-0 flex-[999_1_560px] px-8 py-7">
                    {children}
                </main>
            </div>
        </>
    );
}
