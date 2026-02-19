import Groq from 'groq-sdk';
import { searchWeb, extractDomain } from './firecrawl';
import { supabase, type SourceInfo } from './supabase';

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY! });
const MODEL = 'llama-3.3-70b-versatile';

export interface AnalysisResult {
    trustScore: number;
    riskLevel: 'low' | 'medium' | 'high';
    explanation: string;
    sources: SourceInfo[];
    claims: string[];
    cached: boolean;
}

// Call Groq with retry on rate limits
async function callGroqWithRetry(
    prompt: string,
    maxRetries: number = 3
): Promise<string> {
    const delays = [3000, 8000, 15000];

    for (let attempt = 0; attempt <= maxRetries; attempt++) {
        try {
            const completion = await groq.chat.completions.create({
                model: MODEL,
                messages: [{ role: 'user', content: prompt }],
                temperature: 0.3,
                max_tokens: 2048,
            });
            return completion.choices[0]?.message?.content?.trim() || '';
        } catch (error: unknown) {
            const errMsg = (error as Error)?.message || '';
            const isRateLimit = errMsg.includes('429') || errMsg.includes('rate') || errMsg.includes('quota');

            if (isRateLimit && attempt < maxRetries) {
                const delay = delays[attempt] || 15000;
                console.log(`Groq rate limited (attempt ${attempt + 1}/${maxRetries + 1}), retrying in ${delay / 1000}s...`);
                await new Promise(resolve => setTimeout(resolve, delay));
                continue;
            }
            throw error;
        }
    }
    throw new Error('Max retries exceeded');
}

function hashClaim(text: string): string {
    let hash = 0;
    const normalized = text.trim().toLowerCase().replace(/\s+/g, ' ');
    for (let i = 0; i < normalized.length; i++) {
        const char = normalized.charCodeAt(i);
        hash = ((hash << 5) - hash) + char;
        hash |= 0;
    }
    return 'claim_' + Math.abs(hash).toString(36);
}

async function checkCache(claimHash: string) {
    try {
        const { data, error } = await supabase
            .from('verifications')
            .select('*')
            .eq('claim_hash', claimHash)
            .single();

        if (error || !data) return null;

        const cacheAge = Date.now() - new Date(data.created_at).getTime();
        if (cacheAge > 24 * 60 * 60 * 1000) return null;

        return data;
    } catch {
        return null;
    }
}

async function saveToCache(
    claimHash: string,
    claimText: string,
    result: AnalysisResult
) {
    try {
        await supabase.from('verifications').upsert({
            claim_hash: claimHash,
            claim_text: claimText.substring(0, 2000),
            trust_score: result.trustScore,
            risk_level: result.riskLevel,
            explanation: result.explanation,
            sources: result.sources,
        }, { onConflict: 'claim_hash' });
    } catch (error) {
        console.error('Failed to save to cache:', error);
    }
}

async function extractClaims(text: string): Promise<string[]> {
    const prompt = `คุณเป็นผู้เชี่ยวชาญด้านการตรวจสอบข้อเท็จจริง กรุณาแยกข้อกล่าวอ้าง (claims) ที่ตรวจสอบได้จากข้อความต่อไปนี้ ให้เฉพาะข้อกล่าวอ้างที่เป็นข้อเท็จจริงที่สามารถยืนยันหรือหักล้างได้ ไม่ใช่ความคิดเห็น

ข้อความ: "${text}"

ตอบเป็น JSON array ของ strings เท่านั้น ไม่ต้องใส่ markdown formatting
ตัวอย่าง: ["ข้อกล่าวอ้าง 1", "ข้อกล่าวอ้าง 2"]
ถ้าไม่มีข้อกล่าวอ้างที่ตรวจสอบได้ ให้ตอบ: ["ข้อความทั้งหมด"]`;

    try {
        const response = await callGroqWithRetry(prompt);
        const cleaned = response.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
        const claims = JSON.parse(cleaned);
        return Array.isArray(claims) ? claims : [text];
    } catch (error) {
        console.error('extractClaims error:', error);
        return [text];
    }
}

async function evaluateClaim(
    claim: string,
    sources: { title: string; url: string; content: string }[]
): Promise<{ score: number; explanation: string }> {
    const sourcesText = sources.length > 0
        ? sources.map((s, i) => `แหล่งที่ ${i + 1}: [${s.title}] (${s.url})\n${s.content.substring(0, 500)}`).join('\n\n')
        : 'ไม่พบแหล่งข้อมูลที่เกี่ยวข้อง';

    const prompt = `คุณเป็น AI ผู้เชี่ยวชาญการตรวจสอบข้อเท็จจริงระดับสูง วิเคราะห์ข้อกล่าวอ้างต่อไปนี้

ข้อกล่าวอ้าง: "${claim}"

แหล่งข้อมูลจากอินเทอร์เน็ตที่พบ:
${sourcesText}

คำสั่งสำคัญ:
1. ใช้ความรู้ของคุณเองประกอบการวิเคราะห์ด้วย ไม่ใช่แค่ดูจากแหล่งข้อมูลที่ค้นพบเท่านั้น
2. ถ้าข้อกล่าวอ้างเป็นข้อเท็จจริงที่เป็นที่รู้กันทั่วไป (เช่น เมืองหลวง, ข้อมูลทางวิทยาศาสตร์พื้นฐาน) ให้คะแนนสูงได้เลย
3. ถ้าข้อกล่าวอ้างเป็นเรื่องที่ผิดอย่างชัดเจนจากความรู้ของคุณ ให้คะแนนต่ำ
4. ให้คะแนน 40-60 เฉพาะเมื่อคุณไม่แน่ใจจริงๆ เท่านั้น

กรุณาตอบเป็น JSON (ไม่ต้องใส่ markdown formatting) ตามรูปแบบนี้:
{
  "score": <คะแนนความน่าเชื่อถือ 0-100>,
  "explanation": "<คำอธิบายเป็นภาษาไทย 2-4 ย่อหน้า>"
}

หลักการให้คะแนน:
- 0-30: ข่าวปลอมหรือบิดเบือนอย่างมาก
- 31-50: น่าสงสัย – มีข้อมูลขัดแย้งหรือไม่น่าเชื่อถือ
- 51-70: ไม่แน่ใจ – ข้อมูลไม่เพียงพอจริงๆ
- 71-90: ค่อนข้างน่าเชื่อถือ – สอดคล้องกับความรู้ทั่วไปหรือแหล่งข้อมูล
- 91-100: น่าเชื่อถือสูงมาก – เป็นข้อเท็จจริงที่ยืนยันได้ชัดเจน`;

    try {
        console.log('=== evaluateClaim START ===');
        console.log('Claim:', claim.substring(0, 100));
        console.log('Sources count:', sources.length);

        const response = await callGroqWithRetry(prompt);
        console.log('=== Groq RAW response ===');
        console.log(response.substring(0, 300));

        const cleaned = response.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
        const parsed = JSON.parse(cleaned);

        return {
            score: Math.max(0, Math.min(100, parsed.score || 50)),
            explanation: parsed.explanation || 'ไม่สามารถวิเคราะห์ได้',
        };
    } catch (error) {
        console.error('evaluateClaim error:', (error as Error)?.message);
        return {
            score: 50,
            explanation: 'เกิดข้อผิดพลาดในการวิเคราะห์ ไม่สามารถให้คะแนนได้อย่างแม่นยำ',
        };
    }
}

export async function analyzeClaim(text: string): Promise<AnalysisResult> {
    // Step 1: Check cache
    const claimHash = hashClaim(text);
    const cached = await checkCache(claimHash);

    if (cached) {
        return {
            trustScore: cached.trust_score,
            riskLevel: cached.risk_level,
            explanation: cached.explanation,
            sources: cached.sources as SourceInfo[],
            claims: [cached.claim_text],
            cached: true,
        };
    }

    // Step 2: Extract claims
    const claims = await extractClaims(text);

    // Step 3: Search for evidence
    const allSources: SourceInfo[] = [];
    const searchResults: { title: string; url: string; content: string }[] = [];

    for (const claim of claims.slice(0, 3)) {
        const results = await searchWeb(`ตรวจสอบข้อเท็จจริง ${claim}`, 3);

        for (const result of results) {
            const domain = extractDomain(result.url);
            searchResults.push({
                title: result.title,
                url: result.url,
                content: result.markdown || result.description,
            });
            allSources.push({
                title: result.title,
                url: result.url,
                domain,
                snippet: result.description.substring(0, 200),
                relevance: 'neutral',
            });
        }
    }

    // Step 4: Evaluate with LLM
    const evaluation = await evaluateClaim(claims.join('; '), searchResults);

    let riskLevel: 'low' | 'medium' | 'high';
    if (evaluation.score >= 71) riskLevel = 'low';
    else if (evaluation.score >= 41) riskLevel = 'medium';
    else riskLevel = 'high';

    const updatedSources = allSources.map(source => ({
        ...source,
        relevance: (evaluation.score >= 71 ? 'supporting' :
            evaluation.score <= 40 ? 'contradicting' : 'neutral') as SourceInfo['relevance'],
    }));

    const result: AnalysisResult = {
        trustScore: evaluation.score,
        riskLevel,
        explanation: evaluation.explanation,
        sources: updatedSources,
        claims,
        cached: false,
    };

    // Step 5: Save to cache
    await saveToCache(claimHash, text, result);

    return result;
}
