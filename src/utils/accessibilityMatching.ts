import {
  RideRequest,
  UserRole,
  VehicleCapabilitySpec,
  WorkspaceView,
} from '../types/nia';

const URL_SAFE_CHARS =
  'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789';
const SHORT_CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export function generateSecureToken(prefix = 'nia', length = 24): string {
  const bytes = new Uint8Array(length);
  if (typeof window !== 'undefined' && window.crypto?.getRandomValues) {
    window.crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < length; i += 1) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  let body = '';
  for (let i = 0; i < bytes.length; i += 1) {
    body += URL_SAFE_CHARS[bytes[i] % URL_SAFE_CHARS.length];
  }
  return `${prefix}-${body}`;
}

export function generateShortCode(prefix: string, length = 8): string {
  const bytes = new Uint8Array(length);
  if (typeof window !== 'undefined' && window.crypto?.getRandomValues) {
    window.crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < length; i += 1) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  let code = '';
  for (let i = 0; i < bytes.length; i += 1) {
    code += SHORT_CODE_CHARS[bytes[i] % SHORT_CODE_CHARS.length];
  }
  return `${prefix}-${code}`;
}

export function formatShortDate(date: Date = new Date()): string {
  return date.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function formatTimeLabel(date: Date = new Date()): string {
  return date.toLocaleTimeString('en-KE', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function minimizePersonName(fullName: string): string {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'Nia Rider';
  if (parts.length === 1) return parts[0];
  const lastInitial = parts[parts.length - 1].charAt(0).toUpperCase();
  return `${parts[0]} ${lastInitial}.`;
}

export function extractCorridorArea(pickup: string): string {
  const area = pickup.split('(')[0].trim();
  return area ? `${area} corridor` : 'Nairobi corridor';
}

export function escapeCsvCell(value: string | number | boolean): string {
  const raw = String(value ?? '');
  const trimmedStart = raw.replace(/^[\u0000-\u001f]+/, '');
  const sanitized = /^[=+\-@\t\r]/.test(trimmedStart)
    ? `'${trimmedStart}`
    : trimmedStart;
  return `"${sanitized.replace(/"/g, '""')}"`;
}

export interface SuitabilityCheckItem {
  label: string;
  passed: boolean;
  detail: string;
}

export interface VehicleSuitabilityResult {
  compatible: boolean;
  issues: string[];
  checks: SuitabilityCheckItem[];
  scoreLabel: string;
}

export function evaluateVehicleSuitability(
  needs: RideRequest['needsSnapshot'],
  spec: VehicleCapabilitySpec
): VehicleSuitabilityResult {
  const checks: SuitabilityCheckItem[] = [];

  // 1. Boarding equipment (hydraulic lift / folding ramp / low-step entry)
  if (needs.rampOrLift === 'hydraulic_lift') {
    const ok =
      spec.hydraulicLiftAvailable ||
      spec.vehicleTypes.includes('hydraulic_lift_van');
    checks.push({
      label: 'Hydraulic lift clearance',
      passed: ok,
      detail: ok
        ? `Side/rear hydraulic lift available (SWL ${spec.maxLiftKg} kg).`
        : 'Vehicle lacks a hydraulic wheelchair lift required by this rider.',
    });
  } else if (needs.rampOrLift === 'folding_ramp') {
    const ok =
      spec.rampAvailable ||
      spec.hydraulicLiftAvailable ||
      spec.vehicleTypes.includes('folding_ramp_mpv') ||
      spec.vehicleTypes.includes('hydraulic_lift_van');
    checks.push({
      label: 'Wheelchair ramp or lift',
      passed: ok,
      detail: ok
        ? 'Low-gradient folding ramp or hydraulic lift available.'
        : 'Vehicle has no wheelchair ramp or lift.',
    });
  } else {
    checks.push({
      label: 'Step-free boarding',
      passed: true,
      detail: 'Low-step or level cabin entry compatible.',
    });
  }

  // 2. 4-point tie-down straps
  if (needs.securingStraps) {
    const ok = spec.strapCount >= 4;
    checks.push({
      label: '4-point frame tie-downs',
      passed: ok,
      detail: ok
        ? `${spec.strapCount}-point tie-down anchor system fitted.`
        : `Only ${spec.strapCount} tie-down straps recorded (4 required).`,
    });
  }

  // 3. Door width & lift SWL weight checks
  const reqWidth =
    needs.wheelchairWidthCm && needs.wheelchairWidthCm > 0
      ? needs.wheelchairWidthCm
      : needs.wheelchairType === 'power_wheelchair'
        ? 70
        : needs.wheelchairType === 'manual_folding'
          ? 64
          : 0;
  if (reqWidth > 0) {
    const requiredDoorCm = reqWidth + 8;
    const ok = spec.doorWidthCm >= requiredDoorCm;
    checks.push({
      label: 'Door / bay width clearance',
      passed: ok,
      detail: ok
        ? `Cabin door ${spec.doorWidthCm} cm clears ${reqWidth} cm chair (+8 cm margin).`
        : `Door width (${spec.doorWidthCm} cm) too narrow for ${reqWidth} cm chair (needs >= ${requiredDoorCm} cm).`,
    });
  }

  const reqWeight =
    needs.wheelchairWeightKg && needs.wheelchairWeightKg > 0
      ? needs.wheelchairWeightKg
      : needs.wheelchairType === 'power_wheelchair'
        ? 165
        : needs.wheelchairType === 'manual_folding'
          ? 110
          : 0;
  if (needs.rampOrLift === 'hydraulic_lift' && reqWeight > 0) {
    const ok = spec.maxLiftKg >= reqWeight;
    checks.push({
      label: 'Hydraulic lift load limit',
      passed: ok,
      detail: ok
        ? `Lift rated to ${spec.maxLiftKg} kg covers ${reqWeight} kg chair + passenger load.`
        : `Combined load (${reqWeight} kg) exceeds lift rating (${spec.maxLiftKg} kg).`,
    });
  }

  // 4. Escort seating
  if (needs.escortCount > 0) {
    const ok = spec.maxEscortSeats >= needs.escortCount;
    checks.push({
      label: 'Companion escort seats',
      passed: ok,
      detail: ok
        ? `${spec.maxEscortSeats} companion seats available (${needs.escortCount} needed).`
        : `Only ${spec.maxEscortSeats} companion seats available (${needs.escortCount} needed).`,
    });
  }

  // 5. Service animal clearance
  if (needs.serviceAnimal) {
    checks.push({
      label: 'Service animal cabin clearance',
      passed: spec.serviceAnimalOk,
      detail: spec.serviceAnimalOk
        ? 'Guide dog cabin floor clearance approved.'
        : 'Vehicle not cleared for service animal in passenger cabin.',
    });
  }

  // 6. Transfer training certification
  if (needs.transferHelp === 'door_to_door_transfer') {
    checks.push({
      label: 'Door-to-door transfer training',
      passed: spec.transferCertified,
      detail: spec.transferCertified
        ? 'Driver/fleet certified for door-to-door guided transfers.'
        : 'Requires door-to-door transfer certification not confirmed for this vehicle.',
    });
  }

  const issues = checks.filter((c) => !c.passed).map((c) => c.detail);
  const passedCount = checks.filter((c) => c.passed).length;

  return {
    compatible: issues.length === 0,
    issues,
    checks,
    scoreLabel: `${passedCount}/${checks.length} checks passed`,
  };
}

export function getRoleAllowedViews(role: UserRole): WorkspaceView[] {
  switch (role) {
    case 'driver':
      return ['overview', 'driver', 'places', 'accessibility'];
    case 'employer':
      return ['overview', 'employer', 'places', 'accessibility'];
    case 'hospital':
      return ['overview', 'hospital', 'places', 'accessibility'];
    case 'caregiver':
    case 'rider':
    default:
      return ['overview', 'book', 'tracking', 'places', 'accessibility'];
  }
}

export function isViewAllowedForRole(
  view: WorkspaceView,
  role: UserRole
): boolean {
  return getRoleAllowedViews(role).includes(view);
}
