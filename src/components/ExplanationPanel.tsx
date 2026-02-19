interface ExplanationPanelProps {
    explanation: string;
    claims: string[];
}

export default function ExplanationPanel({ explanation, claims }: ExplanationPanelProps) {
    return (
        <div className="explanation-section">
            <div className="explanation-card">
                <h3 className="explanation-title">
                    🧠 การวิเคราะห์โดย AI
                </h3>
                <div className="explanation-text">
                    {explanation}
                </div>

                {claims.length > 0 && (
                    <div className="claims-list">
                        <h4 className="claims-title">📌 ข้อกล่าวอ้างที่ตรวจพบ</h4>
                        <div>
                            {claims.map((claim, index) => (
                                <span key={index} className="claim-tag">
                                    {claim.length > 80 ? claim.substring(0, 80) + '...' : claim}
                                </span>
                            ))}
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
