import { NextRequest } from 'next/server';

export type UserRole = 'dispatcher' | 'hospital' | 'ambulance' | 'family';

export interface SessionUser {
  name: string;
  role: UserRole;
  hospitalId?: number;
  ambulanceId?: number;
}

/**
 * Reads the active role/user from request headers or cookies for RBAC.
 * Defaults to dispatcher for demo convenience if not explicitly set.
 */
export function getSessionUser(req: NextRequest): SessionUser {
  const roleHeader = req.headers.get('x-resq-role') as UserRole | null;
  const roleCookie = req.cookies.get('resq_role')?.value as UserRole | undefined;
  const role: UserRole = roleHeader || roleCookie || 'dispatcher';

  const name =
    req.headers.get('x-resq-user') ||
    req.cookies.get('resq_user')?.value ||
    (role === 'dispatcher'
      ? 'Vikram Mehta (Chief Dispatcher)'
      : role === 'hospital'
        ? 'Dr. Ananya Rao (Hospital ER)'
        : role === 'ambulance'
          ? 'R. Deshmukh (Ambulance Crew)'
          : 'Family Viewer');

  const hospitalIdRaw = req.headers.get('x-resq-hospital-id') || req.cookies.get('resq_hospital_id')?.value;
  const ambulanceIdRaw = req.headers.get('x-resq-ambulance-id') || req.cookies.get('resq_ambulance_id')?.value;

  return {
    name,
    role,
    hospitalId: hospitalIdRaw ? Number(hospitalIdRaw) : undefined,
    ambulanceId: ambulanceIdRaw ? Number(ambulanceIdRaw) : undefined,
  };
}

export function requireRole(user: SessionUser, allowed: UserRole[]): boolean {
  return allowed.includes(user.role);
}
