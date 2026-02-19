import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export interface Verification {
  id: string;
  claim_hash: string;
  claim_text: string;
  trust_score: number;
  risk_level: 'low' | 'medium' | 'high';
  explanation: string;
  sources: SourceInfo[];
  created_at: string;
}

export interface SourceInfo {
  title: string;
  url: string;
  domain: string;
  snippet: string;
  relevance: 'supporting' | 'contradicting' | 'neutral';
}
