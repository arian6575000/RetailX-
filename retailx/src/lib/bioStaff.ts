import { Repo } from '../db/repo';
import type { Staff } from '../db/types';
import { biometricAvailable, getBioStaffRef } from './lock';

/** The staff account that may sign in with the fingerprint, if it still exists and is active. */
export async function bioStaff(): Promise<Staff | null> {
  const ref = await getBioStaffRef();
  if (!ref || !(await biometricAvailable())) return null;
  const s = await Repo.getStaff(ref.id);
  return s && s.active && s.createdAt === ref.createdAt ? s : null;
}
