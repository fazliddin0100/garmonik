'use client';

/** Telegram botini ulash: ulash kodi va havola. Kod 15 daqiqa amal qiladi. */
import { useState } from 'react';
import { Send } from 'lucide-react';
import { Button } from '@/components/ui/button';

type LinkResponse = { code: string; deepLink: string; expiresInMinutes: number; error?: string };

export default function TelegramLinkButton({ className }: { className?: string }) {
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<LinkResponse | null>(null);
  const [error, setError] = useState('');

  async function createCode() {
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/telegram/link', { method: 'POST' });
      const body = (await res.json()) as LinkResponse;
      if (!res.ok) {
        setError(body.error || 'Kod yaratib bo‘lmadi');
        setData(null);
      } else {
        setData(body);
      }
    } catch {
      setError('Server xatosi');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className={className}>
      <Button type="button" variant="outline" size="sm" onClick={createCode} disabled={loading}>
        <Send /> {loading ? 'Kod yaratilmoqda…' : 'Telegram ulash'}
      </Button>
      {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
      {data && (
        <div className="mt-3 space-y-2 rounded-xl border p-3 text-sm">
          <p>
            Telegram botga bu kodni yuboring: <span className="font-mono font-semibold">/start {data.code}</span>
          </p>
          <p>
            <a className="text-blue-600 underline" href={data.deepLink} target="_blank" rel="noopener noreferrer">
              Botni ochish
            </a>{' '}
            (kod {data.expiresInMinutes} daqiqa amal qiladi)
          </p>
        </div>
      )}
    </div>
  );
}
