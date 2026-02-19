import { NextRequest, NextResponse } from 'next/server';
import { analyzeClaim } from '@/lib/analyzer';
import { supabase } from '@/lib/supabase';

async function checkRateLimit(ip: string): Promise<boolean> {
    const windowMs = 60 * 1000; // 1 minute window
    const maxRequests = 5;
    const now = new Date();
    const windowStart = new Date(now.getTime() - windowMs);

    try {
        // Clean old entries and count recent requests
        const { data, error } = await supabase
            .from('rate_limits')
            .select('request_count, window_start')
            .eq('ip_address', ip)
            .single();

        if (error || !data) {
            // First request from this IP
            await supabase.from('rate_limits').upsert({
                ip_address: ip,
                request_count: 1,
                window_start: now.toISOString(),
            }, { onConflict: 'ip_address' });
            return true;
        }

        const existingWindowStart = new Date(data.window_start);

        if (existingWindowStart < windowStart) {
            // Window expired, reset
            await supabase.from('rate_limits').update({
                request_count: 1,
                window_start: now.toISOString(),
            }).eq('ip_address', ip);
            return true;
        }

        if (data.request_count >= maxRequests) {
            return false; // Rate limited
        }

        // Increment counter
        await supabase.from('rate_limits').update({
            request_count: data.request_count + 1,
        }).eq('ip_address', ip);
        return true;
    } catch (error) {
        console.error('Rate limit check error:', error);
        return true; // Fail open
    }
}

export async function POST(request: NextRequest) {
    try {
        // Get client IP
        const ip = request.headers.get('x-forwarded-for') ||
            request.headers.get('x-real-ip') ||
            'unknown';

        // Rate limit check
        const allowed = await checkRateLimit(ip);
        if (!allowed) {
            return NextResponse.json(
                { error: 'คำขอมากเกินไป กรุณารอสักครู่แล้วลองอีกครั้ง' },
                { status: 429 }
            );
        }

        const body = await request.json();
        const { text } = body;

        if (!text || typeof text !== 'string' || text.trim().length === 0) {
            return NextResponse.json(
                { error: 'กรุณาใส่ข้อความที่ต้องการตรวจสอบ' },
                { status: 400 }
            );
        }

        if (text.length > 5000) {
            return NextResponse.json(
                { error: 'ข้อความยาวเกินไป (สูงสุด 5,000 ตัวอักษร)' },
                { status: 400 }
            );
        }

        const result = await analyzeClaim(text.trim());

        return NextResponse.json({
            success: true,
            data: result,
        });
    } catch (error) {
        console.error('Analysis error:', error);
        return NextResponse.json(
            { error: 'เกิดข้อผิดพลาดในการวิเคราะห์ กรุณาลองอีกครั้ง' },
            { status: 500 }
        );
    }
}
