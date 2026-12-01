import { NextResponse, type NextRequest } from 'next/server';
import { readJson } from '@/lib/gormonik-tashxis/access';
import { HAMSHIRA_MAX_BYTES, saveStore, withHamshira } from '@/lib/gormonik-tashxis/hamshira';

export const runtime = 'nodejs';

/**
 * Ҳамшира дастурининг «localStorage» кўприги (public/gormonik-tashxis/hamshira/garmonik-bridge.js):
 *  PUT { key: 'hamshira_qoralama_v4', value }            — қоралама (ҳар хизматчига битта)
 *  PUT { key: 'hamshira_bemorlar_v1', items: [ … ] }     — ўзгарган бемор ёзувлари
 *  PUT { key: 'hamshira_anamnez_v1',  items: [ … ] }     — ўзгарган анамнез ёзувлари
 */
export async function PUT(request: NextRequest) {
  return withHamshira(request, async (ctx) => {
    const body = await readJson(request, HAMSHIRA_MAX_BYTES * 4);
    return NextResponse.json(await saveStore(ctx, body));
  });
}
