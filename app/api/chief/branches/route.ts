import { NextResponse, type NextRequest } from 'next/server';
import { withChief } from '@/lib/chief/access';

/** Bosh shifokor ko'ra oladigan filiallar va kirgan foydalanuvchi. */
export async function GET(request: NextRequest) {
  return withChief(request, async (ctx) =>
    NextResponse.json({
      scope: ctx.scope,
      user: { name: ctx.session.displayName, role: ctx.session.roleLabel },
      branches: ctx.branches.map((b) => ({ key: b.key, name: b.name, isMain: b.isMain })),
    }),
  );
}
