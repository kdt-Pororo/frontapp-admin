"use client";

import { useState, type FormEvent } from "react";
import { AdminApiError, createAdminApi } from "@/api/admin.api";
import type { AdminAccountDTO, AdminRole } from "@/types/admin.type";
import { buttonClass, ghostButtonClass, inputClass } from "./AdminShell";

export const ROLE_OPTIONS: { value: AdminRole; label: string }[] = [
    { value: "REVIEWER", label: "검토자" },
    { value: "OPERATOR", label: "운영자" },
    { value: "AUDITOR", label: "감사자" },
    { value: "SUPER", label: "최고관리자" },
];

export default function CreateAdminModal({
    onClose,
    onCreated,
}: {
    onClose: () => void;
    onCreated: (account: AdminAccountDTO) => void;
}) {
    const [username, setUsername] = useState("");
    const [name, setName] = useState("");
    const [password, setPassword] = useState("");
    const [confirm, setConfirm] = useState("");
    const [role, setRole] = useState<AdminRole>("REVIEWER");
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");

    async function submit(e: FormEvent) {
        e.preventDefault();
        if (!/^[a-z0-9._-]{4,32}$/.test(username)) {
            setError("아이디는 영문 소문자·숫자·. _ - 4~32자로 입력해 주세요.");
            return;
        }
        if (!name.trim()) {
            setError("이름을 입력해 주세요.");
            return;
        }
        if (password.length < 10) {
            setError("비밀번호는 10자 이상이어야 합니다.");
            return;
        }
        if (password !== confirm) {
            setError("비밀번호 확인이 일치하지 않습니다.");
            return;
        }
        setBusy(true);
        setError("");
        try {
            onCreated(await createAdminApi({ username, name: name.trim(), password, role }));
        } catch (err) {
            setError(err instanceof AdminApiError ? err.message : "관리자 계정을 만들지 못했습니다.");
            setBusy(false);
        }
    }

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
            onClick={onClose}>
            <form
                role="dialog"
                aria-modal="true"
                aria-label="관리자 추가"
                onClick={(e) => e.stopPropagation()}
                onSubmit={submit}
                className="w-full max-w-md rounded-2xl bg-white p-6">
                <h2 className="mb-4 text-lg font-bold">관리자 추가</h2>
                <div className="space-y-3">
                    <label className="block text-[13px] font-semibold text-[#41596A]">
                        아이디
                        <input className={`${inputClass} mt-1.5`} value={username} autoComplete="off"
                            onChange={(e) => setUsername(e.target.value)} />
                    </label>
                    <label className="block text-[13px] font-semibold text-[#41596A]">
                        이름
                        <input className={`${inputClass} mt-1.5`} value={name} autoComplete="off"
                            onChange={(e) => setName(e.target.value)} />
                    </label>
                    <label className="block text-[13px] font-semibold text-[#41596A]">
                        역할
                        <select className={`${inputClass} mt-1.5`} value={role}
                            onChange={(e) => setRole(e.target.value as AdminRole)}>
                            {ROLE_OPTIONS.map((r) => (
                                <option key={r.value} value={r.value}>{r.label}</option>
                            ))}
                        </select>
                    </label>
                    <label className="block text-[13px] font-semibold text-[#41596A]">
                        비밀번호
                        <input type="password" className={`${inputClass} mt-1.5`} value={password}
                            autoComplete="new-password" onChange={(e) => setPassword(e.target.value)} />
                    </label>
                    <label className="block text-[13px] font-semibold text-[#41596A]">
                        비밀번호 확인
                        <input type="password" className={`${inputClass} mt-1.5`} value={confirm}
                            autoComplete="new-password" onChange={(e) => setConfirm(e.target.value)} />
                    </label>
                </div>
                {error && <p role="alert" className="mt-3 text-[13px] font-semibold text-[#A32019]">{error}</p>}
                <div className="mt-5 flex justify-end gap-2">
                    <button type="button" className={ghostButtonClass} onClick={onClose} disabled={busy}>
                        취소
                    </button>
                    <button className={buttonClass} disabled={busy}>
                        {busy ? "생성 중…" : "계정 생성"}
                    </button>
                </div>
            </form>
        </div>
    );
}
