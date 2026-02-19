'use client';

import { useState } from 'react';

interface AnalysisFormProps {
    onSubmit: (text: string) => void;
    isLoading: boolean;
}

export default function AnalysisForm({ onSubmit, isLoading }: AnalysisFormProps) {
    const [text, setText] = useState('');
    const maxLength = 5000;

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (text.trim() && !isLoading) {
            onSubmit(text.trim());
        }
    };

    return (
        <form onSubmit={handleSubmit} className="form-section glass-card">
            <label htmlFor="claim-input" className="form-label">
                📝 วางข้อความหรือข่าวที่ต้องการตรวจสอบ
            </label>
            <textarea
                id="claim-input"
                className="form-textarea"
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="วางข้อความข่าว, เนื้อหาจากโซเชียลมีเดีย, หรือข้อกล่าวอ้างที่ต้องการตรวจสอบความจริง..."
                maxLength={maxLength}
                disabled={isLoading}
            />
            <div className="form-footer">
                <span className={`char-count ${text.length > maxLength * 0.9 ? 'over' : ''}`}>
                    {text.length.toLocaleString()} / {maxLength.toLocaleString()} ตัวอักษร
                </span>
                <button
                    type="submit"
                    className="btn-analyze"
                    disabled={!text.trim() || isLoading}
                >
                    {isLoading ? (
                        <>
                            <span className="spinner" />
                            กำลังวิเคราะห์...
                        </>
                    ) : (
                        <>
                            🔍 ตรวจสอบความจริง
                        </>
                    )}
                </button>
            </div>
        </form>
    );
}
