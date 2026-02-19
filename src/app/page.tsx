'use client';

import { useState } from 'react';
import AnalysisForm from '@/components/AnalysisForm';
import TrustScoreGauge from '@/components/TrustScoreGauge';
import ExplanationPanel from '@/components/ExplanationPanel';
import SourceCards from '@/components/SourceCards';
import LoadingAnalysis from '@/components/LoadingAnalysis';

interface AnalysisData {
  trustScore: number;
  riskLevel: 'low' | 'medium' | 'high';
  explanation: string;
  sources: {
    title: string;
    url: string;
    domain: string;
    snippet: string;
    relevance: 'supporting' | 'contradicting' | 'neutral';
  }[];
  claims: string[];
  cached: boolean;
}

export default function Home() {
  const [isLoading, setIsLoading] = useState(false);
  const [result, setResult] = useState<AnalysisData | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleAnalyze = async (text: string) => {
    setIsLoading(true);
    setError(null);
    setResult(null);

    try {
      const response = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'เกิดข้อผิดพลาดในการวิเคราะห์');
      }

      setResult(data.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'เกิดข้อผิดพลาดที่ไม่ทราบสาเหตุ');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="app-container">
      {/* Header */}
      <header className="header">
        <div className="header-logo">
          <div className="logo-icon">🛡️</div>
          <h1 className="header-title">VeriFact AI</h1>
        </div>
        <p className="header-subtitle">
          ตรวจสอบความน่าเชื่อถือของข่าวและข้อความด้วย AI
          พร้อมอธิบายเหตุผลประกอบจากแหล่งข้อมูลที่เชื่อถือได้
        </p>
      </header>

      {/* Main Content */}
      <main className="main-content">
        <AnalysisForm onSubmit={handleAnalyze} isLoading={isLoading} />

        {error && (
          <div className="error-message">
            ⚠️ {error}
          </div>
        )}

        {isLoading && (
          <div className="glass-card" style={{ marginTop: '24px' }}>
            <LoadingAnalysis show={isLoading} />
          </div>
        )}

        {result && !isLoading && (
          <div className="results-section">
            <h2 className="results-header">
              📊 ผลการวิเคราะห์
            </h2>

            <TrustScoreGauge
              score={result.trustScore}
              riskLevel={result.riskLevel}
              cached={result.cached}
            />

            <ExplanationPanel
              explanation={result.explanation}
              claims={result.claims}
            />

            <SourceCards sources={result.sources} />
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="footer">
        VeriFact AI — เครื่องมือตรวจสอบข้อเท็จจริงด้วย AI | ผลการวิเคราะห์เป็นเพียงข้อมูลอ้างอิง ควรใช้วิจารณญาณประกอบ
      </footer>
    </div>
  );
}
