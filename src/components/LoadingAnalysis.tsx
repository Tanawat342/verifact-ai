'use client';

import { useEffect, useState } from 'react';

interface LoadingAnalysisProps {
    show: boolean;
}

const steps = [
    { label: 'กำลังวิเคราะห์ข้อความ...', duration: 1500 },
    { label: 'แยกข้อกล่าวอ้างที่ตรวจสอบได้...', duration: 2000 },
    { label: 'ค้นหาข้อมูลจากแหล่งที่น่าเชื่อถือ...', duration: 3000 },
    { label: 'เปรียบเทียบกับหลักฐาน...', duration: 2000 },
    { label: 'ประเมินความน่าเชื่อถือ...', duration: 1500 },
];

export default function LoadingAnalysis({ show }: LoadingAnalysisProps) {
    const [currentStep, setCurrentStep] = useState(0);

    useEffect(() => {
        if (!show) {
            setCurrentStep(0);
            return;
        }

        let stepIndex = 0;
        const timers: NodeJS.Timeout[] = [];
        let accumulated = 0;

        steps.forEach((step, index) => {
            const timer = setTimeout(() => {
                stepIndex = index;
                setCurrentStep(stepIndex);
            }, accumulated);
            timers.push(timer);
            accumulated += step.duration;
        });

        return () => timers.forEach(clearTimeout);
    }, [show]);

    if (!show) return null;

    return (
        <div className="loading-overlay">
            <div className="loading-spinner-large" />
            <div className="loading-text">กำลังตรวจสอบข้อเท็จจริง</div>
            <div className="loading-subtext">AI กำลังค้นหาและวิเคราะห์ข้อมูล</div>

            <div className="loading-steps">
                {steps.map((step, index) => (
                    <div
                        key={index}
                        className={`loading-step ${index === currentStep ? 'active' : index < currentStep ? 'done' : ''
                            }`}
                    >
                        <div className="loading-step-icon">
                            {index < currentStep ? (
                                '✓'
                            ) : index === currentStep ? (
                                <div className="step-spinner" />
                            ) : (
                                '○'
                            )}
                        </div>
                        {step.label}
                    </div>
                ))}
            </div>
        </div>
    );
}
