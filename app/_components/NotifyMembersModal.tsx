"use client";

import { useState, type FormEvent } from "react";
import { notifyMembersApi, type MemberNotifyTarget } from "@/api/admin.api";
import { buttonClass, errorText, ghostButtonClass, inputClass } from "./AdminShell";

const TITLE_MAX = 40;
const BODY_MAX = 200;

export default function NotifyMembersModal({
    target,
    count,
    onClose,
    onSent,
}: {
    target: MemberNotifyTarget;
    count: number;
    onClose: () => void;
    onSent: (sent: number) => void;
}) {
    const [title, setTitle] = useState("");
    const [body, setBody] = useState("");
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");

    async function submit(e: FormEvent) {
        e.preventDefault();
        if (!title.trim()) return setError("알람 제목을 입력해 주세요.");
        if (!body.trim()) return setError("알람 내용을 입력해 주세요.");
        if (!window.confirm(`${"all_matching" in target ? "조건에 맞는 전체 " : "선택한 "}${count.toLocaleString()}명에게 알람을 보냅니다. 탈퇴한 회원은 제외됩니다. 보낸 알람은 취소할 수 없습니다.`)) return;
        setBusy(true);
        setError("");
        try {
            const r = await notifyMembersApi(target, title.trim(), body.trim());
            onSent(r.sent);
        } catch (cause) {
            setError(errorText(cause));
            setBusy(false);
        }
    }

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={busy ? undefined : onClose}>
            <form
                role="dialog"
                aria-modal="true"
                aria-label="알람 보내기"
                onClick={(e) => e.stopPropagation()}
                onSubmit={submit}
                className="w-full max-w-md rounded-2xl bg-white p-6">
                <h2 className="mb-1 text-lg font-bold">알람 보내기</h2>
                <p className="mb-4 text-[13px] text-[#5C7382]">
                    선택한 <strong className="text-[#10716C]">{count.toLocaleString()}명</strong>에게만 발송됩니다.
                </p>
                <div className="space-y-3">
                    <label className="block text-[13px] font-semibold text-[#41596A]">
                        제목
                        <input
                            className={`${inputClass} mt-1.5`}
                            value={title}
                            maxLength={TITLE_MAX}
                            autoComplete="off"
                            onChange={(e) => setTitle(e.target.value)}
                        />
                    </label>
                    <label className="block text-[13px] font-semibold text-[#41596A]">
                        내용
                        <textarea
                            className={`${inputClass} mt-1.5 h-32 resize-none`}
                            value={body}
                            maxLength={BODY_MAX}
                            onChange={(e) => setBody(e.target.value)}
                        />
                        <span className="mt-1 block text-right text-xs font-normal text-[#9AACB8]">
                            {body.length}/{BODY_MAX}
                        </span>
                    </label>
                </div>
                {error && <p role="alert" className="mt-3 text-[13px] font-semibold text-[#A32019]">{error}</p>}
                <div className="mt-5 flex justify-end gap-2">
                    <button type="button" className={ghostButtonClass} onClick={onClose} disabled={busy}>
                        취소
                    </button>
                    <button className={buttonClass} disabled={busy}>
                        {busy ? "보내는 중…" : "알람 보내기"}
                    </button>
                </div>
            </form>
        </div>
    );
}
