'use client';

import JamoaPanel from '@/components/jamoa/JamoaPanel';
import { useChiefRole } from '@/hooks/useChiefRole';

/** «Жамоа» бўлими фақат бош шифокорга кўринади. Бошқаларга ҳеч нарса чизилмайди (ҳуқуқ API да ҳам текширилади). */
export default function ChiefOnlyJamoa() {
  const chief = useChiefRole(true);
  if (!chief) return null;
  return <JamoaPanel />;
}
