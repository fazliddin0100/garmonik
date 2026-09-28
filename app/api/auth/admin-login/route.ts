import { handleClinicAdminLogin } from '@/lib/server/clinic-admin-login-handler';
import { NextRequest } from 'next/server';


export async function POST(request: NextRequest) {
  return handleClinicAdminLogin(request, '/api/auth/admin-login');
}
