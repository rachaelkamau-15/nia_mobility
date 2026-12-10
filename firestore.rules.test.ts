/**
 * Verification suite defining adversarial payloads across UserProfile,
 * UserPrivateInfo, TrustedContact, MobilityProfile, CaregiverLink,
 * DriverProfile, RideRecord, RideMessage, RideAlert, SharedTripPublic,
 * EmployerOrganization, EmployeeCommutePass, HospitalConsentGrant,
 * HospitalReferral, and AccessiblePlace.
 */

export interface DirtyDozenCase {
  id: number;
  name: string;
  targetPath: string;
  operation: 'get' | 'list' | 'create' | 'update';
  authUid: string | null;
  emailVerified: boolean;
  payload?: Record<string, unknown>;
  expectedResult: 'PERMISSION_DENIED';
}

export const DIRTY_DOZEN_PAYLOADS: DirtyDozenCase[] = [
  {
    id: 1,
    name: 'Unauthenticated profile read',
    targetPath: '/users/user_abc',
    operation: 'get',
    authUid: null,
    emailVerified: false,
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 2,
    name: 'Post-onboarding role escalation from rider to driver',
    targetPath: '/users/user_abc',
    operation: 'update',
    authUid: 'user_abc',
    emailVerified: true,
    payload: {
      role: 'driver',
    },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 3,
    name: 'Cross-tenant mobility profile read by unrelated caregiver',
    targetPath: '/mobilityProfiles/prof_other',
    operation: 'get',
    authUid: 'caregiver_unrelated',
    emailVerified: true,
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 4,
    name: 'Cross-tenant trustedContacts list scraping',
    targetPath: '/users/user_other/trustedContacts',
    operation: 'list',
    authUid: 'user_abc',
    emailVerified: true,
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 5,
    name: 'Caregiver self-approving pending invite link',
    targetPath: '/caregiverLinks/INVITE1234',
    operation: 'update',
    authUid: 'caregiver_abc',
    emailVerified: true,
    payload: {
      status: 'approved',
    },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 6,
    name: 'Driver forging verified=true without passing training quiz',
    targetPath: '/driverProfiles/drv_1',
    operation: 'create',
    authUid: 'drv_1',
    emailVerified: true,
    payload: {
      uid: 'drv_1',
      completedModuleIds: ['m1'],
      quizPassed: false,
      quizScore: 1,
      verified: true,
    },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 7,
    name: 'Unverified driver accepting pending partner ride',
    targetPath: '/rides/ride_pending',
    operation: 'update',
    authUid: 'drv_unverified',
    emailVerified: true,
    payload: {
      assignedDriverUid: 'drv_unverified',
      status: 'driver_assigned',
    },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 8,
    name: 'Public sharedTrips collection list enumeration',
    targetPath: '/sharedTrips',
    operation: 'list',
    authUid: null,
    emailVerified: false,
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 9,
    name: 'Predictable short share token (< 16 chars)',
    targetPath: '/sharedTrips/NIA-2648',
    operation: 'create',
    authUid: 'user_abc',
    emailVerified: true,
    payload: {
      token: 'NIA-2648',
      rideId: 'NIA-2648',
      ownerUid: 'user_abc',
      revoked: false,
    },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 10,
    name: 'Employer reading cross-tenant employeePasses',
    targetPath: '/employeePasses/pass_other',
    operation: 'get',
    authUid: 'employer_abc',
    emailVerified: true,
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 11,
    name: 'Promoting not_confirmed place to confirmed via client update',
    targetPath: '/accessiblePlaces/place_unconfirmed',
    operation: 'update',
    authUid: 'user_abc',
    emailVerified: true,
    payload: {
      verificationState: 'confirmed',
      verifiedBy: 'Self',
    },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 12,
    name: 'Overwriting official confirmed place attributes during community report',
    targetPath: '/accessiblePlaces/place_confirmed',
    operation: 'update',
    authUid: 'user_abc',
    emailVerified: true,
    payload: {
      dropOffPoint: 'Tampered gate',
      reportCount: 2,
    },
    expectedResult: 'PERMISSION_DENIED',
  },
];
