'use client';

import { useEffect, useState } from 'react';

interface TrustScoreGaugeProps {
    score: number;
    riskLevel: 'low' | 'medium' | 'high';
    cached: boolean;
}

export default function TrustScoreGauge({ score, riskLevel, cached }: TrustScoreGaugeProps) {
    const [animatedScore, setAnimatedScore] = useState(0);

    useEffect(() => {
        // Animate the score counting up
        let start = 0;
        const duration = 1500;
        const startTime = performance.now();

        const animate = (currentTime: number) => {
            const elapsed = currentTime - startTime;
            const progress = Math.min(elapsed / duration, 1);
            // Ease out cubic
            const eased = 1 - Math.pow(1 - progress, 3);
            start = Math.round(eased * score);
            setAnimatedScore(start);
            if (progress < 1) {
                requestAnimationFrame(animate);
            }
        };

        requestAnimationFrame(animate);
    }, [score]);

    const circumference = 2 * Math.PI * 56;
    const offset = circumference - (animatedScore / 100) * circumference;

    const getColor = () => {
        if (riskLevel === 'low') return 'var(--risk-low)';
        if (riskLevel === 'medium') return 'var(--risk-medium)';
        return 'var(--risk-high)';
    };

    const getRiskText = () => {
        if (riskLevel === 'low') return 'น่าเชื่อถือ';
        if (riskLevel === 'medium') return 'ควรระวัง';
        return 'เสี่ยงสูง';
    };

    const getDescription = () => {
        if (score >= 91) return 'ข้อมูลนี้มีความน่าเชื่อถือสูงมาก ได้รับการยืนยันจากหลายแหล่ง';
        if (score >= 71) return 'ข้อมูลนี้ค่อนข้างน่าเชื่อถือ มีแหล่งข้อมูลสนับสนุน';
        if (score >= 51) return 'ข้อมูลนี้ยังไม่ชัดเจน ควรตรวจสอบเพิ่มเติมก่อนเชื่อ';
        if (score >= 31) return 'ข้อมูลนี้น่าสงสัย พบข้อมูลขัดแย้งจากหลายแหล่ง';
        return 'ข้อมูลนี้มีความเสี่ยงสูงว่าจะเป็นข่าวปลอมหรือบิดเบือน';
    };

    return (
        <div className="score-section">
            <div className="score-container">
                <div className="gauge-wrapper">
                    <svg className="gauge-svg" viewBox="0 0 128 128">
                        <circle className="gauge-bg" cx="64" cy="64" r="56" />
                        <circle
                            className="gauge-fill"
                            cx="64"
                            cy="64"
                            r="56"
                            stroke={getColor()}
                            strokeDasharray={circumference}
                            strokeDashoffset={offset}
                            style={{ filter: `drop-shadow(0 0 8px ${getColor()})` }}
                        />
                    </svg>
                    <div className="gauge-value">
                        <span className="gauge-number" style={{ color: getColor() }}>
                            {animatedScore}
                        </span>
                        <span className="gauge-label">คะแนน</span>
                    </div>
                </div>

                <div className="score-info">
                    <span className={`risk-badge ${riskLevel}`}>
                        <span className="risk-badge-dot" />
                        {getRiskText()}
                    </span>
                    <p className="score-description">{getDescription()}</p>
                    {cached && (
                        <div className="cached-badge">
                            ⚡ ผลจาก Cache (ตรวจสอบแล้วก่อนหน้านี้)
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
