interface Source {
    title: string;
    url: string;
    domain: string;
    snippet: string;
    relevance: 'supporting' | 'contradicting' | 'neutral';
}

interface SourceCardProps {
    sources: Source[];
}

export default function SourceCards({ sources }: SourceCardProps) {
    if (sources.length === 0) {
        return (
            <div className="sources-section">
                <h3 className="results-header">📚 แหล่งอ้างอิง</h3>
                <div className="no-sources glass-card">
                    ไม่พบแหล่งข้อมูลที่เกี่ยวข้องโดยตรง — AI ใช้ความรู้ทั่วไปในการวิเคราะห์
                </div>
            </div>
        );
    }

    const getRelevanceLabel = (relevance: string) => {
        switch (relevance) {
            case 'supporting': return 'สนับสนุน';
            case 'contradicting': return 'ขัดแย้ง';
            default: return 'เกี่ยวข้อง';
        }
    };

    return (
        <div className="sources-section">
            <h3 className="results-header">
                📚 แหล่งอ้างอิง ({sources.length} แหล่ง)
            </h3>
            <div className="sources-grid">
                {sources.map((source, index) => (
                    <a
                        key={index}
                        href={source.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="source-card"
                        title={`${getRelevanceLabel(source.relevance)} | ${source.domain}`}
                    >
                        <div className={`source-indicator ${source.relevance}`} />
                        <div className="source-content">
                            <div className="source-domain">{source.domain}</div>
                            <div className="source-title">{source.title}</div>
                            {source.snippet && (
                                <div className="source-snippet">{source.snippet}</div>
                            )}
                        </div>
                        <svg className="source-link-icon" viewBox="0 0 20 20" fill="currentColor">
                            <path fillRule="evenodd" d="M5.22 14.78a.75.75 0 001.06 0l7.22-7.22v5.69a.75.75 0 001.5 0v-7.5a.75.75 0 00-.75-.75h-7.5a.75.75 0 000 1.5h5.69l-7.22 7.22a.75.75 0 000 1.06z" clipRule="evenodd" />
                        </svg>
                    </a>
                ))}
            </div>
        </div>
    );
}
