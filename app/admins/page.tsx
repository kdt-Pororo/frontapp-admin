"use client";

import Link from "next/link";
import { useState } from "react";
import CreateAdminModal, { ROLE_OPTIONS } from "../_components/CreateAdminModal";
import AdminShell, {
    PageHead,
    cardClass,
    linkButtonClass,
    pillClass,
    primaryButtonClass,
    tdClass,
    thClass,
} from "../_components/AdminShell";

// 디자인 시안 데이터입니다. 다중 관리자 계정은 백엔드에 계정 테이블이 생긴 뒤 연동합니다.
const ROLE: Record<string, { bg: string; fg: string }> = {
    최고관리자: { bg: "#E8EFF7", fg: "#1B3E59" },
    검토자: { bg: "#E4F3EC", fg: "#0F6E4E" },
    운영자: { bg: "#FDF0DC", fg: "#92610C" },
    감사자: { bg: "#EDE9F6", fg: "#5B3FA8" },
};
const ADMINS = [
    ["admin.jiho", "박지호", "최고관리자", "사용", "2026.12.04 09:02", "활성 (58분 남음)", "정상", "권한 수정"],
    ["admin.seung", "신승민", "운영자", "사용", "2026.12.04 08:41", "활성 (12분 남음)", "정상", "권한 수정"],
    ["review.heon", "이헌영", "검토자", "미설정", "2026.12.03 17:55", "만료됨", "정상", "권한 수정"],
    ["audit.kim", "김민규", "감사자", "사용", "2026.12.01 10:20", "만료됨", "정상", "권한 수정"],
    ["admin.temp", "임시 검토 계정", "검토자", "미설정", "2026.11.18 14:03", "만료됨", "비활성", "재활성화"],
] as const;
const YES = { text: "가능", cls: "font-bold text-[#0F6E4E]" };
const NO = { text: "—", cls: "text-[#9AACB8]" };
const LIM = { text: "제한적", cls: "font-semibold text-[#92610C]" };
const MATRIX = [
    ["의료진 자격 승인 · 반려", YES, YES, NO, YES],
    ["면허증 이미지 열람", YES, NO, NO, YES],
    ["회원 계정 정지 · 해제", NO, YES, NO, YES],
    ["커뮤니티 블라인드 · 경고", NO, YES, NO, YES],
    ["병원 디렉터리 수정", NO, YES, NO, YES],
    ["베이비샵 상품 · 주문 처리", NO, YES, NO, YES],
    ["연락처 · 생년월일 마스킹 해제", LIM, NO, NO, YES],
    ["감사 로그 열람 · 내보내기", NO, NO, YES, YES],
    ["진료기록 접근 권한 강제 철회", NO, NO, NO, YES],
    ["관리자 계정 · 역할 관리", NO, NO, NO, YES],
] as const;
const POLICY = [
    ["쿠키 이름", "nestep_admin_session"],
    ["세션 유효시간", "3600초 · Redis TTL로 관리, 연장 없음"],
    ["쿠키 속성", "HttpOnly · SameSite=Strict · Path=/admin · 운영 환경 Secure"],
    ["Origin 검사", "로그인 · 로그아웃 · 검토 저장 요청에서 확인"],
    ["비밀번호 저장", "해시만 저장, 평문은 프론트 환경변수에 두지 않음"],
];
const LOGINS = [
    { at: "12.04 09:02", id: "admin.jiho", result: "성공", ok: true, ip: "211.***.40.18" },
    { at: "12.04 08:41", id: "admin.seung", result: "성공", ok: true, ip: "112.***.61.40" },
    { at: "12.04 08:38", id: "admin.seung", result: "실패 (비밀번호)", ok: false, ip: "112.***.61.40" },
    { at: "12.03 23:14", id: "admin", result: "실패 (없는 계정)", ok: false, ip: "45.***.118.203" },
    { at: "12.03 17:55", id: "review.heon", result: "성공", ok: true, ip: "175.***.22.91" },
];
const code = "rounded bg-[#EDF2F5] px-1.25 py-px font-mono text-xs";

export default function AdminsPage() {
    const [creating, setCreating] = useState(false);
    const [created, setCreated] = useState<(typeof ADMINS[number] | readonly string[])[]>([]);
    return (
        <AdminShell
            active="admins"
            subtitle="관리자 · 관리자 계정">
            <PageHead
                title="관리자 계정과 권한"
                description="누가 무엇을 할 수 있는지 정의하고, 감사 로그가 사람을 가리키도록 만듭니다."
                action={
                    <button type="button" className={primaryButtonClass} onClick={() => setCreating(true)}>
                        관리자 추가
                    </button>
                }
            />

            <div className="mb-5.5 flex flex-wrap items-start gap-3.5 rounded-[14px] border border-[#F0DCBC] bg-[#FFF8EC] p-4.5">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#92610C" strokeWidth="1.9" aria-hidden="true" className="mt-px flex-none">
                    <path d="M12 9v4.5" />
                    <circle cx="12" cy="17" r="0.6" fill="#92610C" />
                    <path d="M10.6 3.9L2.9 17.4A1.6 1.6 0 004.3 19.8h15.4a1.6 1.6 0 001.4-2.4L13.4 3.9a1.6 1.6 0 00-2.8 0z" />
                </svg>
                <div className="min-w-0 flex-[1_1_440px]">
                    <p className="mb-2 text-sm font-bold text-[#7A510A]">
                        지금은 관리자 계정이 하나뿐입니다
                    </p>
                    <p className="text-[13px] leading-[1.7] text-[#7A510A]">
                        인증이 <code className={code}>ADMIN_USERNAME</code> ·{" "}
                        <code className={code}>ADMIN_PASSWORD_HASH</code> 환경변수
                        한 쌍으로 처리되고 있어, 검토 이력의{" "}
                        <code className={code}>reviewer</code>에 언제나 같은 값이
                        들어갑니다. 여러 명이 같은 계정을 공유하면 &quot;누가 이
                        의료진을 승인했는가&quot;에 답할 수 없고, 감사 로그와 사유
                        입력이 의미를 잃습니다. 아래는 계정 테이블과 역할을
                        도입했을 때의 화면입니다.
                    </p>
                </div>
                <a href="#" className="whitespace-nowrap text-[12.5px] font-semibold text-[#10716C]">
                    마이그레이션 계획 보기
                </a>
            </div>

            <h2 className="mb-3 text-[15px] font-semibold">관리자 목록</h2>
            <section className={`${cardClass} mb-6 overflow-hidden`}>
                <div className="overflow-x-auto">
                    <table className="w-full border-collapse">
                        <thead>
                            <tr>
                                {["아이디", "이름", "역할", "2단계 인증", "최근 로그인", "세션", "상태", "관리"].map((h) => (
                                    <th key={h} className={thClass}>{h}</th>
                                ))}
                            </tr>
                        </thead>
                        <tbody>
                            {[...created, ...ADMINS].map(([id, name, role, mfa, last, session, status, action]) => (
                                <tr key={id}>
                                    <td className={`${tdClass} font-semibold`}>{id}</td>
                                    <td className={`${tdClass} text-[#41596A]`}>{name}</td>
                                    <td className={tdClass}>
                                        <span style={{ background: ROLE[role].bg, color: ROLE[role].fg }} className={pillClass}>
                                            {role}
                                        </span>
                                    </td>
                                    <td className={`${tdClass} ${mfa === "사용" ? "text-[#0F6E4E]" : "font-bold text-[#A32019]"}`}>{mfa}</td>
                                    <td className={`${tdClass} text-[#5C7382]`}>{last}</td>
                                    <td className={`${tdClass} ${session.startsWith("활성") ? "text-[#0F6E4E]" : "text-[#5C7382]"}`}>{session}</td>
                                    <td className={`${tdClass} font-semibold ${status === "정상" ? "text-[#41596A]" : "text-[#A32019]"}`}>{status}</td>
                                    <td className={tdClass}>
                                        <button type="button" className={`${linkButtonClass} text-[#10716C]`}>
                                            {action}
                                        </button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </section>

            <h2 className="mb-1 text-[15px] font-semibold">역할별 권한</h2>
            <p className="mb-3 text-[12.5px] text-[#5C7382]">
                최소 권한이 기본입니다. 되돌릴 수 없거나 개인정보에 닿는 조치일수록
                역할을 좁게 둡니다.
            </p>
            <section className={`${cardClass} mb-6 overflow-hidden`}>
                <div className="overflow-x-auto">
                    <table className="w-full border-collapse">
                        <thead>
                            <tr>
                                <th className={`${thClass} min-w-70`}>기능</th>
                                {["검토자", "운영자", "감사자", "최고관리자"].map((h) => (
                                    <th key={h} className={thClass}>{h}</th>
                                ))}
                            </tr>
                        </thead>
                        <tbody>
                            {MATRIX.map(([feature, ...cells]) => (
                                <tr key={feature}>
                                    <td className={`${tdClass} whitespace-normal text-[#294451]`}>{feature}</td>
                                    {cells.map((c, i) => (
                                        <td key={i} className={`${tdClass} ${c.cls}`}>{c.text}</td>
                                    ))}
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </section>

            <div className="flex flex-wrap gap-4">
                <section className={`${cardClass} min-w-0 flex-[1_1_360px] p-5`}>
                    <h2 className="mb-3.5 text-[15px] font-semibold">세션 정책</h2>
                    {POLICY.map(([k, v]) => (
                        <div key={k} className="flex gap-3 border-b border-[#F1F5F8] py-2.5">
                            <span className="flex-[0_0_130px] text-[12.5px] text-[#5C7382]">{k}</span>
                            <span className="min-w-0 flex-1 text-[12.5px] text-[#294451]">{v}</span>
                        </div>
                    ))}
                    <p className="mt-3.5 text-xs text-[#5C7382]">
                        쿠키 경로가 <code className={code}>/admin</code>으로 제한되어
                        일반 사용자 API로는 전송되지 않습니다. 현재 구현 그대로입니다.
                    </p>
                </section>

                <section className={`${cardClass} min-w-0 flex-[1_1_360px] overflow-hidden`}>
                    <div className="flex flex-wrap items-center gap-2.5 border-b border-[#EEF2F5] px-5 py-4">
                        <h2 className="text-[15px] font-semibold">최근 로그인 시도</h2>
                        <Link href="/record-access" className="ml-auto text-[12.5px] text-[#10716C]">
                            전체 감사 로그
                        </Link>
                    </div>
                    <div className="overflow-x-auto">
                        <table className="w-full border-collapse">
                            <thead>
                                <tr>
                                    {["일시", "아이디", "결과", "접속 IP"].map((h) => (
                                        <th key={h} className={thClass}>{h}</th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody>
                                {LOGINS.map((l) => (
                                    <tr key={l.at + l.result}>
                                        <td className={`${tdClass} text-[#5C7382]`}>{l.at}</td>
                                        <td className={tdClass}>{l.id}</td>
                                        <td className={tdClass}>
                                            <span className={`font-semibold ${l.ok ? "text-[#0F6E4E]" : "text-[#A32019]"}`}>
                                                {l.result}
                                            </span>
                                        </td>
                                        <td className={`${tdClass} text-[#5C7382]`}>{l.ip}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </section>
            </div>
            {creating && (
                <CreateAdminModal
                    onClose={() => setCreating(false)}
                    onCreated={(a) => {
                        const label = ROLE_OPTIONS.find((r) => r.value === a.role)?.label ?? "검토자";
                        setCreated((prev) => [[a.username, a.name, label, "미설정", "—", "만료됨", "정상", "권한 수정"], ...prev]);
                        setCreating(false);
                    }}
                />
            )}
        </AdminShell>
    );
}
