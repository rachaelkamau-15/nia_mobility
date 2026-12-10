import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '../firebase';
import {
  AccessiblePlace,
  CaregiverAlert,
  CaregiverLink,
  CommutePassCodeLookup,
  DriverProfile,
  EmployeeCommutePass,
  EmployerAccessNeedTag,
  EmployerOrganization,
  HospitalConsentGrant,
  HospitalReferral,
  MobilityProfile,
  NeedsRating,
  PlaceAttributes,
  PlaceCommunityReport,
  RideChatMessage,
  RideRequest,
  RideStatus,
  SharedTripPublic,
  TripRating,
  TrustedContact,
} from '../types/nia';
import {
  extractCorridorArea,
  formatShortDate,
  minimizePersonName,
} from '../utils/accessibilityMatching';

function requireAuthUid(): string {
  const uid = auth.currentUser?.uid;
  if (!uid) {
    throw new Error('Authentication required before accessing Nia data.');
  }
  return uid;
}

function toSafeId(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 120);
  return cleaned || `doc-${Date.now()}`;
}

function serializeMobilityProfile(
  profile: MobilityProfile,
  ownerUid: string
): Record<string, unknown> {
  return {
    id: toSafeId(profile.id),
    ownerUid,
    riderUid: (profile.riderUid ?? ownerUid).slice(0, 128),
    approvedCaregiverUids: (profile.approvedCaregiverUids ?? []).slice(0, 5),
    name: profile.name.trim().slice(0, 80),
    age: Math.min(120, Math.max(1, Number(profile.age) || 30)),
    relationship: profile.relationship.trim().slice(0, 80) || 'Self',
    category: profile.category,
    wheelchairType: profile.wheelchairType,
    rampOrLift: profile.rampOrLift,
    securingStraps: Boolean(profile.securingStraps),
    transferHelp: profile.transferHelp,
    escortCount: Math.min(5, Math.max(0, Number(profile.escortCount) || 0)),
    serviceAnimal: Boolean(profile.serviceAnimal),
    communicationMode: profile.communicationMode,
    extraBoardingMinutes: Math.min(
      30,
      Math.max(0, Number(profile.extraBoardingMinutes) || 0)
    ),
    simplifiedFlow: Boolean(profile.simplifiedFlow),
    wheelchairWidthCm: Math.min(
      150,
      Math.max(0, Number(profile.wheelchairWidthCm) || 0)
    ),
    wheelchairWeightKg: Math.min(
      400,
      Math.max(0, Number(profile.wheelchairWeightKg) || 0)
    ),
    notes: (profile.notes ?? '').trim().slice(0, 400),
  };
}

function hydrateMobilityProfile(data: Record<string, unknown>): MobilityProfile {
  return {
    id: String(data.id ?? ''),
    ownerUid: String(data.ownerUid ?? ''),
    riderUid: String(data.riderUid ?? ''),
    approvedCaregiverUids: Array.isArray(data.approvedCaregiverUids)
      ? data.approvedCaregiverUids.map(String)
      : [],
    name: String(data.name ?? ''),
    age: Number(data.age ?? 30),
    relationship: String(data.relationship ?? 'Self'),
    avatar: null,
    category: (data.category as MobilityProfile['category']) ?? 'wheelchair',
    wheelchairType:
      (data.wheelchairType as MobilityProfile['wheelchairType']) ?? 'none',
    rampOrLift: (data.rampOrLift as MobilityProfile['rampOrLift']) ?? 'none',
    securingStraps: Boolean(data.securingStraps),
    transferHelp:
      (data.transferHelp as MobilityProfile['transferHelp']) ?? 'none',
    escortCount: Number(data.escortCount ?? 0),
    serviceAnimal: Boolean(data.serviceAnimal),
    communicationMode:
      (data.communicationMode as MobilityProfile['communicationMode']) ??
      'voice_and_text',
    extraBoardingMinutes: Number(data.extraBoardingMinutes ?? 5),
    simplifiedFlow: Boolean(data.simplifiedFlow),
    wheelchairWidthCm: Number(data.wheelchairWidthCm ?? 0),
    wheelchairWeightKg: Number(data.wheelchairWeightKg ?? 0),
    notes: String(data.notes ?? ''),
  };
}

// ---------------------------------------------------------------------------
// Trusted Contacts (Private User Subcollection)
// ---------------------------------------------------------------------------
export async function fetchTrustedContacts(
  uid: string
): Promise<TrustedContact[]> {
  const path = `users/${uid}/trustedContacts`;
  try {
    const q = query(
      collection(db, 'users', uid, 'trustedContacts'),
      where('ownerUid', '==', uid),
      limit(20)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: String(data.id ?? d.id),
        ownerUid: String(data.ownerUid ?? uid),
        name: String(data.name ?? ''),
        relationship: String(data.relationship ?? ''),
        phone: String(data.phone ?? ''),
        notifyOnSos: Boolean(data.notifyOnSos),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveTrustedContact(
  uid: string,
  contact: TrustedContact
): Promise<void> {
  const id = toSafeId(contact.id);
  const path = `users/${uid}/trustedContacts/${id}`;
  const ref = doc(db, 'users', uid, 'trustedContacts', id);
  try {
    const snap = await getDoc(ref);
    const payload = {
      id,
      ownerUid: uid,
      name: contact.name.trim().slice(0, 80),
      relationship: contact.relationship.trim().slice(0, 60),
      phone: contact.phone.trim().slice(0, 24),
      notifyOnSos: Boolean(contact.notifyOnSos),
      updatedAt: serverTimestamp(),
    };
    if (snap.exists()) {
      await updateDoc(ref, {
        name: payload.name,
        relationship: payload.relationship,
        phone: payload.phone,
        notifyOnSos: payload.notifyOnSos,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        ...payload,
        createdAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteTrustedContact(
  uid: string,
  contactId: string
): Promise<void> {
  const path = `users/${uid}/trustedContacts/${contactId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'trustedContacts', contactId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ---------------------------------------------------------------------------
// Mobility Profiles & Consented Caregiver Links
// ---------------------------------------------------------------------------
export async function fetchAccessibleMobilityProfiles(
  uid: string
): Promise<MobilityProfile[]> {
  const path = 'mobilityProfiles';
  const merged = new Map<string, MobilityProfile>();
  try {
    const [ownedSnap, linkedCaregiverSnap] = await Promise.all([
      getDocs(
        query(
          collection(db, path),
          where('ownerUid', '==', uid),
          limit(25)
        )
      ),
      getDocs(
        query(
          collection(db, path),
          where('approvedCaregiverUids', 'array-contains', uid),
          limit(25)
        )
      ),
    ]);
    ownedSnap.docs.forEach((d) =>
      merged.set(d.id, hydrateMobilityProfile(d.data()))
    );
    linkedCaregiverSnap.docs.forEach((d) =>
      merged.set(d.id, hydrateMobilityProfile(d.data()))
    );
    return Array.from(merged.values());
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveMobilityProfileToFirestore(
  profile: MobilityProfile
): Promise<void> {
  const uid = requireAuthUid();
  const id = toSafeId(profile.id);
  const path = `mobilityProfiles/${id}`;
  const ref = doc(db, 'mobilityProfiles', id);
  try {
    const snap = await getDoc(ref);
    const serialized = serializeMobilityProfile(
      profile,
      profile.ownerUid || uid
    );
    if (snap.exists()) {
      const existing = snap.data();
      const isCaregiverOnly =
        existing.ownerUid !== uid &&
        existing.riderUid !== uid &&
        Array.isArray(existing.approvedCaregiverUids) &&
        existing.approvedCaregiverUids.includes(uid);

      if (isCaregiverOnly) {
        await updateDoc(ref, {
          rampOrLift: serialized.rampOrLift,
          securingStraps: serialized.securingStraps,
          transferHelp: serialized.transferHelp,
          escortCount: serialized.escortCount,
          serviceAnimal: serialized.serviceAnimal,
          communicationMode: serialized.communicationMode,
          extraBoardingMinutes: serialized.extraBoardingMinutes,
          wheelchairWidthCm: serialized.wheelchairWidthCm,
          wheelchairWeightKg: serialized.wheelchairWeightKg,
          notes: serialized.notes,
          updatedAt: serverTimestamp(),
        });
      } else {
        await updateDoc(ref, {
          riderUid: serialized.riderUid,
          approvedCaregiverUids: serialized.approvedCaregiverUids,
          name: serialized.name,
          age: serialized.age,
          relationship: serialized.relationship,
          category: serialized.category,
          wheelchairType: serialized.wheelchairType,
          rampOrLift: serialized.rampOrLift,
          securingStraps: serialized.securingStraps,
          transferHelp: serialized.transferHelp,
          escortCount: serialized.escortCount,
          serviceAnimal: serialized.serviceAnimal,
          communicationMode: serialized.communicationMode,
          extraBoardingMinutes: serialized.extraBoardingMinutes,
          simplifiedFlow: serialized.simplifiedFlow,
          wheelchairWidthCm: serialized.wheelchairWidthCm,
          wheelchairWeightKg: serialized.wheelchairWeightKg,
          notes: serialized.notes,
          updatedAt: serverTimestamp(),
        });
      }
    } else {
      await setDoc(ref, {
        ...serialized,
        ownerUid: uid,
        approvedCaregiverUids: [],
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchCaregiverLinks(
  uid: string
): Promise<CaregiverLink[]> {
  const path = 'caregiverLinks';
  const merged = new Map<string, CaregiverLink>();
  try {
    const [asRiderSnap, asCaregiverSnap] = await Promise.all([
      getDocs(
        query(collection(db, path), where('riderUid', '==', uid), limit(25))
      ),
      getDocs(
        query(
          collection(db, path),
          where('caregiverUid', '==', uid),
          limit(25)
        )
      ),
    ]);
    const hydrate = (d: Record<string, unknown>): CaregiverLink => ({
      inviteCode: String(d.inviteCode ?? ''),
      riderUid: String(d.riderUid ?? ''),
      riderName: String(d.riderName ?? ''),
      profileId: String(d.profileId ?? ''),
      caregiverUid: String(d.caregiverUid ?? ''),
      caregiverName: String(d.caregiverName ?? ''),
      relationshipLabel: String(d.relationshipLabel ?? 'Caregiver'),
      status: (d.status as CaregiverLink['status']) ?? 'pending',
    });
    asRiderSnap.docs.forEach((d) => merged.set(d.id, hydrate(d.data())));
    asCaregiverSnap.docs.forEach((d) => merged.set(d.id, hydrate(d.data())));
    return Array.from(merged.values());
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createCaregiverInvite(
  link: Omit<CaregiverLink, 'caregiverUid' | 'caregiverName' | 'status'>
): Promise<void> {
  const uid = requireAuthUid();
  const path = `caregiverLinks/${link.inviteCode}`;
  try {
    await setDoc(doc(db, 'caregiverLinks', link.inviteCode), {
      inviteCode: link.inviteCode,
      riderUid: uid,
      riderName: link.riderName.trim().slice(0, 80),
      profileId: toSafeId(link.profileId),
      caregiverUid: '',
      caregiverName: '',
      relationshipLabel: link.relationshipLabel.trim().slice(0, 60) || 'Caregiver',
      status: 'pending',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function claimCaregiverInvite(
  inviteCode: string,
  caregiverName: string
): Promise<CaregiverLink | null> {
  const uid = requireAuthUid();
  const code = inviteCode.trim().toUpperCase();
  const path = `caregiverLinks/${code}`;
  try {
    const ref = doc(db, 'caregiverLinks', code);
    const snap = await getDoc(ref);
    if (!snap.exists()) return null;
    const data = snap.data();
    if (data.status !== 'pending' || data.riderUid === uid) return null;

    await updateDoc(ref, {
      caregiverUid: uid,
      caregiverName: caregiverName.trim().slice(0, 80),
      status: 'requested',
      updatedAt: serverTimestamp(),
    });

    return {
      inviteCode: code,
      riderUid: String(data.riderUid),
      riderName: String(data.riderName),
      profileId: String(data.profileId),
      caregiverUid: uid,
      caregiverName: caregiverName.trim().slice(0, 80),
      relationshipLabel: String(data.relationshipLabel ?? 'Caregiver'),
      status: 'requested',
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function respondToCaregiverLink(
  link: CaregiverLink,
  nextStatus: 'approved' | 'revoked'
): Promise<void> {
  const uid = requireAuthUid();
  const linkPath = `caregiverLinks/${link.inviteCode}`;
  try {
    const batch = writeBatch(db);
    const linkRef = doc(db, 'caregiverLinks', link.inviteCode);
    batch.update(linkRef, {
      status: nextStatus,
      updatedAt: serverTimestamp(),
    });

    const profileRef = doc(db, 'mobilityProfiles', link.profileId);
    const profSnap = await getDoc(profileRef);
    if (profSnap.exists()) {
      const existingList = Array.isArray(profSnap.data().approvedCaregiverUids)
        ? (profSnap.data().approvedCaregiverUids as string[])
        : [];
      const nextList =
        nextStatus === 'approved' && link.caregiverUid
          ? Array.from(new Set([...existingList, link.caregiverUid])).slice(0, 5)
          : existingList.filter((id) => id !== link.caregiverUid);
      if (profSnap.data().ownerUid === uid || profSnap.data().riderUid === uid) {
        batch.update(profileRef, {
          approvedCaregiverUids: nextList,
          updatedAt: serverTimestamp(),
        });
      }
    }

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, linkPath);
  }
}

// ---------------------------------------------------------------------------
// Driver Profile & Training Verification
// ---------------------------------------------------------------------------
export async function fetchDriverProfile(
  uid: string
): Promise<DriverProfile | null> {
  const path = `driverProfiles/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'driverProfiles', uid));
    if (!snap.exists()) return null;
    const d = snap.data();
    return {
      uid: String(d.uid ?? uid),
      fullName: String(d.fullName ?? ''),
      phone: String(d.phone ?? ''),
      partnerId: String(d.partnerId ?? 'partner-savanna'),
      partnerName: String(d.partnerName ?? 'Savanna Access Fleet'),
      licenseNumber: String(d.licenseNumber ?? ''),
      psvBadgeNumber: String(d.psvBadgeNumber ?? ''),
      vehiclePlate: String(d.vehiclePlate ?? ''),
      vehicleModel: String(d.vehicleModel ?? ''),
      vehicleColor: String(d.vehicleColor ?? ''),
      vehicleTypes: Array.isArray(d.vehicleTypes)
        ? (d.vehicleTypes as DriverProfile['vehicleTypes'])
        : ['folding_ramp_mpv'],
      rampAvailable: Boolean(d.rampAvailable),
      hydraulicLiftAvailable: Boolean(d.hydraulicLiftAvailable),
      maxLiftKg: Number(d.maxLiftKg ?? 0),
      doorWidthCm: Number(d.doorWidthCm ?? 80),
      strapCount: Number(d.strapCount ?? 0),
      maxEscortSeats: Number(d.maxEscortSeats ?? 1),
      serviceAnimalOk: Boolean(d.serviceAnimalOk),
      transferCertified: Boolean(d.transferCertified),
      completedModuleIds: Array.isArray(d.completedModuleIds)
        ? d.completedModuleIds.map(String)
        : [],
      quizScore: Number(d.quizScore ?? 0),
      quizPassed: Boolean(d.quizPassed),
      verified: Boolean(d.verified),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveDriverProfile(
  profile: DriverProfile
): Promise<DriverProfile> {
  const uid = requireAuthUid();
  const path = `driverProfiles/${uid}`;
  const ref = doc(db, 'driverProfiles', uid);
  const completedMods = Array.from(new Set(profile.completedModuleIds)).slice(0, 4);
  const quizPassed = Boolean(profile.quizPassed) && profile.quizScore >= 4;
  const hasCreds =
    profile.licenseNumber.trim().length >= 4 &&
    profile.psvBadgeNumber.trim().length >= 4 &&
    profile.vehiclePlate.trim().length >= 5;
  const verified = completedMods.length === 4 && quizPassed && hasCreds;

  const payload = {
    uid,
    fullName: profile.fullName.trim().slice(0, 80),
    phone: profile.phone.trim().slice(0, 24),
    partnerId: toSafeId(profile.partnerId),
    partnerName: profile.partnerName.trim().slice(0, 100),
    licenseNumber: profile.licenseNumber.trim().slice(0, 40),
    psvBadgeNumber: profile.psvBadgeNumber.trim().slice(0, 40),
    vehiclePlate: profile.vehiclePlate.trim().toUpperCase().slice(0, 24),
    vehicleModel: profile.vehicleModel.trim().slice(0, 100),
    vehicleColor: profile.vehicleColor.trim().slice(0, 40),
    vehicleTypes: profile.vehicleTypes.slice(0, 6),
    rampAvailable: Boolean(profile.rampAvailable),
    hydraulicLiftAvailable: Boolean(profile.hydraulicLiftAvailable),
    maxLiftKg: Math.min(600, Math.max(0, Number(profile.maxLiftKg) || 0)),
    doorWidthCm: Math.min(200, Math.max(50, Number(profile.doorWidthCm) || 80)),
    strapCount: Math.min(8, Math.max(0, Number(profile.strapCount) || 0)),
    maxEscortSeats: Math.min(6, Math.max(0, Number(profile.maxEscortSeats) || 0)),
    serviceAnimalOk: Boolean(profile.serviceAnimalOk),
    transferCertified: Boolean(profile.transferCertified),
    completedModuleIds: completedMods,
    quizScore: Math.min(4, Math.max(0, Number(profile.quizScore) || 0)),
    quizPassed,
    verified,
    updatedAt: serverTimestamp(),
  };

  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      await updateDoc(ref, payload);
    } else {
      await setDoc(ref, {
        ...payload,
        createdAt: serverTimestamp(),
      });
    }
    return { ...profile, ...payload, verified };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// ---------------------------------------------------------------------------
// Rides, Chat Messages, Alerts & Expiring Revocable Public Share Links
// ---------------------------------------------------------------------------
function hydrateRideRecord(d: Record<string, unknown>): RideRequest {
  return {
    id: String(d.id ?? ''),
    ownerUid: String(d.ownerUid ?? ''),
    riderUid: String(d.riderUid ?? ''),
    bookedByUid: String(d.bookedByUid ?? ''),
    approvedCaregiverUids: Array.isArray(d.approvedCaregiverUids)
      ? d.approvedCaregiverUids.map(String)
      : [],
    assignedDriverUid: String(d.assignedDriverUid ?? ''),
    riderProfileId: String(d.riderProfileId ?? ''),
    riderName: String(d.riderName ?? ''),
    bookedByName: String(d.bookedByName ?? ''),
    bookedByRole: (d.bookedByRole as RideRequest['bookedByRole']) ?? 'Rider',
    pickup: String(d.pickup ?? ''),
    destination: String(d.destination ?? ''),
    dropOffNote: String(d.dropOffNote ?? ''),
    destinationVerificationState:
      (d.destinationVerificationState as RideRequest['destinationVerificationState']) ??
      'custom',
    passCodeUsed: String(d.passCodeUsed ?? ''),
    referralId: String(d.referralId ?? ''),
    driverReviewConfirmed: Boolean(d.driverReviewConfirmed),
    securementConfirmed: Boolean(d.securementConfirmed),
    distanceKm: Number(d.distanceKm ?? 5),
    scheduleType: (d.scheduleType as RideRequest['scheduleType']) ?? 'on_demand',
    recurringDays: Array.isArray(d.recurringDays)
      ? d.recurringDays.map(String)
      : [],
    timeSlot: String(d.timeSlot ?? '10:00 AM'),
    scheduledDateLabel: String(d.scheduledDateLabel ?? ''),
    partnerId: String(d.partnerId ?? 'partner-savanna'),
    partnerName: String(d.partnerName ?? 'Savanna Access Fleet'),
    driverName: d.driverName ? String(d.driverName) : null,
    driverPhone: d.driverPhone ? String(d.driverPhone) : null,
    vehiclePlate: d.vehiclePlate ? String(d.vehiclePlate) : null,
    vehicleModel: d.vehicleModel ? String(d.vehicleModel) : null,
    status: (d.status as RideRequest['status']) ?? 'pending_partner',
    needsSnapshot:
      (d.needsSnapshot as RideRequest['needsSnapshot']) ?? {
        category: 'wheelchair',
        wheelchairType: 'none',
        rampOrLift: 'none',
        securingStraps: false,
        transferHelp: 'none',
        escortCount: 0,
        serviceAnimal: false,
        communicationMode: 'voice_and_text',
        extraBoardingMinutes: 5,
        notes: '',
      },
    fareBreakdown:
      (d.fareBreakdown as RideRequest['fareBreakdown']) ?? {
        baseFareKes: 450,
        accessibilityPremiumKes: 90,
        scheduleDiscountKes: 0,
        totalKes: 540,
        standardRideHailBenchmarkKes: 450,
      },
    paymentInfo: d.paymentInfo
      ? (d.paymentInfo as RideRequest['paymentInfo'])
      : undefined,
    needsRating: d.needsRating
      ? (d.needsRating as RideRequest['needsRating'])
      : undefined,
    tripRating: d.tripRating
      ? (d.tripRating as RideRequest['tripRating'])
      : undefined,
    caregiverAlerts: [],
    messages: [],
    shareToken: d.shareToken ? String(d.shareToken) : undefined,
    sharedAt: d.sharedAt ? String(d.sharedAt) : undefined,
    shareRevoked: Boolean(d.shareRevoked),
    sosActive: Boolean(d.sosActive),
    sosLoggedAt: d.sosLoggedAt ? String(d.sosLoggedAt) : undefined,
    createdAt: String(d.createdAtLabel ?? 'Today'),
  };
}

export async function fetchScopedRides(
  uid: string,
  driverProfile: DriverProfile | null
): Promise<RideRequest[]> {
  const path = 'rides';
  const map = new Map<string, RideRequest>();
  try {
    const queries = [
      getDocs(query(collection(db, path), where('ownerUid', '==', uid), limit(30))),
      getDocs(
        query(
          collection(db, path),
          where('approvedCaregiverUids', 'array-contains', uid),
          limit(30)
        )
      ),
    ];

    if (driverProfile) {
      queries.push(
        getDocs(
          query(
            collection(db, path),
            where('assignedDriverUid', '==', uid),
            limit(30)
          )
        )
      );
      if (driverProfile.verified && driverProfile.partnerId) {
        queries.push(
          getDocs(
            query(
              collection(db, path),
              where('status', '==', 'pending_partner'),
              where('partnerId', '==', driverProfile.partnerId),
              limit(20)
            )
          )
        );
      }
    }

    const snaps = await Promise.all(queries);
    snaps.forEach((snap) => {
      snap.docs.forEach((d) => map.set(d.id, hydrateRideRecord(d.data())));
    });
    const list = Array.from(map.values());
    await Promise.all(
      list.map(async (ride) => {
        const isParticipant =
          ride.ownerUid === uid ||
          ride.riderUid === uid ||
          ride.bookedByUid === uid ||
          ride.assignedDriverUid === uid ||
          (ride.approvedCaregiverUids ?? []).includes(uid);
        if (!isParticipant) return;
        try {
          const [msgSnap, alertSnap] = await Promise.all([
            getDocs(
              query(
                collection(db, path, ride.id, 'messages'),
                where('rideId', '==', ride.id),
                limit(30)
              )
            ),
            getDocs(
              query(
                collection(db, path, ride.id, 'alerts'),
                where('rideId', '==', ride.id),
                limit(30)
              )
            ),
          ]);
          ride.messages = msgSnap.docs.map((m) => {
            const md = m.data();
            return {
              id: String(md.id ?? m.id),
              senderUid: String(md.senderUid ?? ''),
              senderName: String(md.senderName ?? ''),
              senderRole:
                (md.senderRole as RideChatMessage['senderRole']) ?? 'Rider',
              text: String(md.text ?? ''),
              timestamp: String(md.timestampLabel ?? ''),
            };
          });
          ride.caregiverAlerts = alertSnap.docs.map((a) => {
            const ad = a.data();
            return {
              id: String(ad.id ?? a.id),
              timestamp: String(ad.timestampLabel ?? ''),
              title: String(ad.title ?? ''),
              detail: String(ad.detail ?? ''),
              channel:
                (ad.channel as CaregiverAlert['channel']) ??
                'Simulated SMS & App (Demo)',
            };
          });
        } catch {
          // Subcollection read is best-effort for active rides
        }
      })
    );
    return list;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createRideInFirestore(ride: RideRequest): Promise<void> {
  const uid = requireAuthUid();
  const id = toSafeId(ride.id);
  const path = `rides/${id}`;
  try {
    await setDoc(doc(db, 'rides', id), {
      id,
      ownerUid: uid,
      riderUid: ride.riderUid || uid,
      bookedByUid: uid,
      approvedCaregiverUids: (ride.approvedCaregiverUids ?? []).slice(0, 5),
      assignedDriverUid: '',
      riderProfileId: toSafeId(ride.riderProfileId),
      riderName: ride.riderName.trim().slice(0, 80),
      bookedByName: ride.bookedByName.trim().slice(0, 80),
      bookedByRole: ride.bookedByRole,
      pickup: ride.pickup.trim().slice(0, 160),
      destination: ride.destination.trim().slice(0, 200),
      dropOffNote: (ride.dropOffNote ?? '').trim().slice(0, 240),
      destinationVerificationState: ride.destinationVerificationState ?? 'custom',
      passCodeUsed: (ride.passCodeUsed ?? '').trim().slice(0, 40),
      referralId: (ride.referralId ?? '').trim().slice(0, 128),
      driverReviewConfirmed: false,
      securementConfirmed: false,
      distanceKm: Number(ride.distanceKm) || 5,
      scheduleType: ride.scheduleType,
      recurringDays: (ride.recurringDays ?? []).slice(0, 7),
      timeSlot: ride.timeSlot.trim().slice(0, 40),
      scheduledDateLabel: ride.scheduledDateLabel.trim().slice(0, 100),
      partnerId: toSafeId(ride.partnerId),
      partnerName: ride.partnerName.trim().slice(0, 100),
      driverName: '',
      driverPhone: '',
      vehiclePlate: '',
      vehicleModel: '',
      status: 'pending_partner',
      needsSnapshot: ride.needsSnapshot,
      fareBreakdown: ride.fareBreakdown,
      ...(ride.paymentInfo ? { paymentInfo: ride.paymentInfo } : {}),
      shareToken: '',
      sharedAt: '',
      shareRevoked: false,
      sosActive: false,
      sosLoggedAt: '',
      createdAtLabel: ride.createdAt.slice(0, 40),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function appendRideMessageInFirestore(
  rideId: string,
  msg: RideChatMessage
): Promise<void> {
  const uid = requireAuthUid();
  const safeRideId = toSafeId(rideId);
  const safeMsgId = toSafeId(msg.id);
  const path = `rides/${safeRideId}/messages/${safeMsgId}`;
  try {
    await setDoc(doc(db, 'rides', safeRideId, 'messages', safeMsgId), {
      id: safeMsgId,
      rideId: safeRideId,
      senderUid: uid,
      senderName: msg.senderName.trim().slice(0, 80),
      senderRole: msg.senderRole,
      text: msg.text.trim().slice(0, 500),
      timestampLabel: msg.timestamp.slice(0, 40),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function appendRideAlertInFirestore(
  rideId: string,
  alert: CaregiverAlert
): Promise<void> {
  const uid = requireAuthUid();
  const safeRideId = toSafeId(rideId);
  const safeAlertId = toSafeId(alert.id);
  const path = `rides/${safeRideId}/alerts/${safeAlertId}`;
  try {
    await setDoc(doc(db, 'rides', safeRideId, 'alerts', safeAlertId), {
      id: safeAlertId,
      rideId: safeRideId,
      actorUid: uid,
      timestampLabel: alert.timestamp.slice(0, 40),
      title: alert.title.trim().slice(0, 140),
      detail: alert.detail.trim().slice(0, 360),
      channel: alert.channel,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateRideDriverAcceptInFirestore(
  rideId: string,
  driver: {
    fullName: string;
    phone: string;
    vehiclePlate: string;
    vehicleModel: string;
  }
): Promise<void> {
  const uid = requireAuthUid();
  const safeRideId = toSafeId(rideId);
  const ref = doc(db, 'rides', safeRideId);
  const path = `rides/${safeRideId}`;
  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) return;
    await updateDoc(ref, {
      assignedDriverUid: uid,
      driverName: driver.fullName.trim().slice(0, 80),
      driverPhone: driver.phone.trim().slice(0, 24),
      vehiclePlate: driver.vehiclePlate.trim().toUpperCase().slice(0, 24),
      vehicleModel: driver.vehicleModel.trim().slice(0, 100),
      driverReviewConfirmed: true,
      status: 'driver_assigned',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function releaseRideDriverInFirestore(
  rideId: string
): Promise<void> {
  requireAuthUid();
  const safeRideId = toSafeId(rideId);
  const ref = doc(db, 'rides', safeRideId);
  const path = `rides/${safeRideId}`;
  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) return;
    await updateDoc(ref, {
      assignedDriverUid: '',
      driverName: '',
      driverPhone: '',
      vehiclePlate: '',
      vehicleModel: '',
      driverReviewConfirmed: false,
      securementConfirmed: false,
      status: 'pending_partner',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateRideStatusInFirestore(
  rideId: string,
  status: RideStatus,
  securementConfirmed: boolean
): Promise<void> {
  requireAuthUid();
  const safeRideId = toSafeId(rideId);
  const ref = doc(db, 'rides', safeRideId);
  const path = `rides/${safeRideId}`;
  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) return;
    await updateDoc(ref, {
      status,
      securementConfirmed: Boolean(securementConfirmed),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function cancelRideInFirestore(rideId: string): Promise<void> {
  requireAuthUid();
  const safeRideId = toSafeId(rideId);
  const ref = doc(db, 'rides', safeRideId);
  const path = `rides/${safeRideId}`;
  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) return;
    await updateDoc(ref, {
      status: 'cancelled',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function logRideSosInFirestore(
  rideId: string,
  sosLoggedAt: string
): Promise<void> {
  requireAuthUid();
  const safeRideId = toSafeId(rideId);
  const ref = doc(db, 'rides', safeRideId);
  const path = `rides/${safeRideId}`;
  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) return;
    await updateDoc(ref, {
      sosActive: true,
      sosLoggedAt: sosLoggedAt.slice(0, 40),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateRideRatingsInFirestore(
  rideId: string,
  patch: { needsRating?: NeedsRating; tripRating?: TripRating }
): Promise<void> {
  requireAuthUid();
  const safeRideId = toSafeId(rideId);
  const ref = doc(db, 'rides', safeRideId);
  const path = `rides/${safeRideId}`;
  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) return;
    await updateDoc(ref, {
      ...(patch.needsRating ? { needsRating: patch.needsRating } : {}),
      ...(patch.tripRating ? { tripRating: patch.tripRating } : {}),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function createOrGetSharedTripLink(
  ride: RideRequest,
  token: string
): Promise<SharedTripPublic> {
  const uid = requireAuthUid();
  const safeRideId = toSafeId(ride.id);
  const expiresAtMs = Date.now() + 24 * 60 * 60 * 1000;
  const driverFirstName = (ride.driverName ?? '').split(' ')[0] ?? '';

  const publicDoc: SharedTripPublic = {
    token,
    rideId: safeRideId,
    ownerUid: uid,
    displayRiderName: minimizePersonName(ride.riderName),
    corridorLabel: extractCorridorArea(ride.pickup),
    destinationName: ride.destination.slice(0, 160),
    partnerName: ride.partnerName.slice(0, 100),
    driverFirstName: driverFirstName.slice(0, 40),
    vehicleModel: (ride.vehicleModel ?? '').slice(0, 100),
    vehiclePlate: (ride.vehiclePlate ?? '').slice(0, 24),
    status: ride.status,
    revoked: false,
    expiresAtMs,
  };

  const path = `sharedTrips/${token}`;
  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'sharedTrips', token), {
      ...publicDoc,
      expiresAt: Timestamp.fromMillis(expiresAtMs),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    const rideRef = doc(db, 'rides', safeRideId);
    const rideSnap = await getDoc(rideRef);
    if (rideSnap.exists()) {
      batch.update(rideRef, {
        shareToken: token,
        sharedAt: new Date().toLocaleTimeString('en-KE', {
          hour: '2-digit',
          minute: '2-digit',
        }),
        shareRevoked: false,
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
    return publicDoc;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function revokeSharedTripLink(
  token: string,
  rideId: string
): Promise<void> {
  requireAuthUid();
  const safeRideId = toSafeId(rideId);
  const path = `sharedTrips/${token}`;
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'sharedTrips', token), {
      revoked: true,
      updatedAt: serverTimestamp(),
    });
    const rideRef = doc(db, 'rides', safeRideId);
    const rideSnap = await getDoc(rideRef);
    if (rideSnap.exists()) {
      batch.update(rideRef, {
        shareRevoked: true,
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function fetchSharedTripPublic(
  token: string
): Promise<SharedTripPublic | null> {
  if (!token || token.length < 16) return null;
  const path = `sharedTrips/${token}`;
  try {
    const snap = await getDoc(doc(db, 'sharedTrips', token));
    if (!snap.exists()) return null;
    const d = snap.data();
    const expiresAtMs =
      d.expiresAt instanceof Timestamp
        ? d.expiresAt.toMillis()
        : Number(d.expiresAtMs ?? 0);
    return {
      token: String(d.token ?? token),
      rideId: String(d.rideId ?? ''),
      ownerUid: String(d.ownerUid ?? ''),
      displayRiderName: String(d.displayRiderName ?? 'Nia Rider'),
      corridorLabel: String(d.corridorLabel ?? 'Nairobi corridor'),
      destinationName: String(d.destinationName ?? ''),
      partnerName: String(d.partnerName ?? ''),
      driverFirstName: String(d.driverFirstName ?? ''),
      vehicleModel: String(d.vehicleModel ?? ''),
      vehiclePlate: String(d.vehiclePlate ?? ''),
      status: (d.status as RideRequest['status']) ?? 'pending_partner',
      revoked: Boolean(d.revoked),
      expiresAtMs,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

// ---------------------------------------------------------------------------
// Employer Organizations & Employee Commute Passes
// ---------------------------------------------------------------------------
export async function fetchEmployerData(uid: string): Promise<{
  organization: EmployerOrganization | null;
  passes: EmployeeCommutePass[];
}> {
  const orgPath = `employerOrganizations/${uid}`;
  try {
    const [orgSnap, passesSnap] = await Promise.all([
      getDoc(doc(db, 'employerOrganizations', uid)),
      getDocs(
        query(
          collection(db, 'employeePasses'),
          where('orgOwnerUid', '==', uid),
          limit(50)
        )
      ),
    ]);
    const organization: EmployerOrganization | null = orgSnap.exists()
      ? {
          id: String(orgSnap.data().id ?? uid),
          ownerUid: String(orgSnap.data().ownerUid ?? uid),
          organizationName: String(orgSnap.data().organizationName ?? ''),
          headquartersCorridor: String(
            orgSnap.data().headquartersCorridor ?? 'Upper Hill'
          ),
          totalStaff: Number(orgSnap.data().totalStaff ?? 140),
          nonPassPwdHeadcount: Number(orgSnap.data().nonPassPwdHeadcount ?? 0),
        }
      : null;

    const passes: EmployeeCommutePass[] = passesSnap.docs.map((docSnap) => {
      const d = docSnap.data();
      return {
        id: String(d.id ?? docSnap.id),
        orgOwnerUid: String(d.orgOwnerUid ?? uid),
        passCode: String(d.passCode ?? ''),
        employeeName: String(d.employeeName ?? ''),
        department: String(d.department ?? ''),
        mobilityNeedSummary: String(d.accessNeedTag ?? 'general_access'),
        accessNeedTag:
          (d.accessNeedTag as EmployerAccessNeedTag) ?? 'general_access',
        route: String(d.routeCorridor ?? ''),
        schedule: 'Configured monthly commute pass',
        monthlyPassKes: Number(d.monthlyLimitKes ?? 15000),
        spentThisMonthKes: Number(d.spentThisMonthKes ?? 0),
        tripsThisMonth: Number(d.tripsThisMonth ?? 0),
        status: (d.status as 'Active' | 'Paused') ?? 'Active',
      };
    });

    return { organization, passes };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, orgPath);
  }
}

export async function saveEmployerOrganization(
  org: EmployerOrganization
): Promise<void> {
  const uid = requireAuthUid();
  const path = `employerOrganizations/${uid}`;
  const ref = doc(db, 'employerOrganizations', uid);
  try {
    const snap = await getDoc(ref);
    const payload = {
      id: uid,
      ownerUid: uid,
      organizationName: org.organizationName.trim().slice(0, 120),
      headquartersCorridor: org.headquartersCorridor.trim().slice(0, 80),
      totalStaff: Math.min(100000, Math.max(1, Number(org.totalStaff) || 1)),
      nonPassPwdHeadcount: Math.min(
        Math.max(1, Number(org.totalStaff) || 1),
        Math.max(0, Number(org.nonPassPwdHeadcount) || 0)
      ),
      updatedAt: serverTimestamp(),
    };
    if (snap.exists()) {
      await updateDoc(ref, {
        organizationName: payload.organizationName,
        headquartersCorridor: payload.headquartersCorridor,
        totalStaff: payload.totalStaff,
        nonPassPwdHeadcount: payload.nonPassPwdHeadcount,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        ...payload,
        createdAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveEmployeeCommutePass(
  pass: EmployeeCommutePass,
  organizationName: string
): Promise<void> {
  const uid = requireAuthUid();
  const id = toSafeId(pass.id);
  const passCode = (pass.passCode ?? `NIA-EMP-${id}`).toUpperCase();
  const path = `employeePasses/${id}`;
  try {
    const batch = writeBatch(db);
    const passRef = doc(db, 'employeePasses', id);
    const codeRef = doc(db, 'commutePassCodes', passCode);
    const existingPass = await getDoc(passRef);
    const existingCode = await getDoc(codeRef);

    const remainingKes = Math.max(
      0,
      pass.monthlyPassKes - (pass.spentThisMonthKes ?? 0)
    );
    const passData = {
      id,
      orgOwnerUid: uid,
      passCode,
      employeeName: pass.employeeName.trim().slice(0, 80),
      department: pass.department.trim().slice(0, 60),
      routeCorridor: pass.route.trim().slice(0, 120),
      accessNeedTag: pass.accessNeedTag ?? 'general_access',
      monthlyLimitKes: Math.min(500000, Math.max(1000, pass.monthlyPassKes)),
      spentThisMonthKes: Math.max(0, pass.spentThisMonthKes ?? 0),
      tripsThisMonth: Math.max(0, pass.tripsThisMonth),
      status: pass.status,
      updatedAt: serverTimestamp(),
    };

    if (existingPass.exists()) {
      batch.update(passRef, {
        employeeName: passData.employeeName,
        department: passData.department,
        routeCorridor: passData.routeCorridor,
        accessNeedTag: passData.accessNeedTag,
        monthlyLimitKes: passData.monthlyLimitKes,
        spentThisMonthKes: passData.spentThisMonthKes,
        tripsThisMonth: passData.tripsThisMonth,
        status: passData.status,
        updatedAt: serverTimestamp(),
      });
    } else {
      batch.set(passRef, {
        ...passData,
        createdAt: serverTimestamp(),
      });
    }

    const codeData = {
      passCode,
      orgOwnerUid: uid,
      organizationName: organizationName.trim().slice(0, 120) || 'Nia Employer',
      status: pass.status,
      remainingKes,
      updatedAt: serverTimestamp(),
    };
    if (existingCode.exists()) {
      batch.update(codeRef, {
        organizationName: codeData.organizationName,
        status: codeData.status,
        remainingKes: codeData.remainingKes,
        updatedAt: serverTimestamp(),
      });
    } else {
      batch.set(codeRef, {
        ...codeData,
        createdAt: serverTimestamp(),
      });
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteEmployeeCommutePass(
  passId: string,
  passCode?: string
): Promise<void> {
  const path = `employeePasses/${passId}`;
  try {
    const batch = writeBatch(db);
    batch.delete(doc(db, 'employeePasses', passId));
    if (passCode) {
      batch.delete(doc(db, 'commutePassCodes', passCode));
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function consumeCommutePassCodeKes(
  passCode: string,
  fareKes: number
): Promise<void> {
  const code = passCode.trim().toUpperCase();
  if (code.length < 8) return;
  const path = `commutePassCodes/${code}`;
  const ref = doc(db, 'commutePassCodes', code);
  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) return;
    const d = snap.data();
    if (d.status !== 'Active') return;
    const nextRemaining = Math.max(0, Number(d.remainingKes ?? 0) - fareKes);
    await updateDoc(ref, {
      remainingKes: nextRemaining,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function verifyCommutePassCode(
  passCode: string
): Promise<CommutePassCodeLookup | null> {
  const code = passCode.trim().toUpperCase();
  if (code.length < 8) return null;
  const path = `commutePassCodes/${code}`;
  try {
    const snap = await getDoc(doc(db, 'commutePassCodes', code));
    if (!snap.exists()) return null;
    const d = snap.data();
    return {
      passCode: String(d.passCode ?? code),
      orgOwnerUid: String(d.orgOwnerUid ?? ''),
      organizationName: String(d.organizationName ?? ''),
      status: (d.status as 'Active' | 'Paused') ?? 'Paused',
      remainingKes: Number(d.remainingKes ?? 0),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

// ---------------------------------------------------------------------------
// Hospital Consent Grants & Referrals
// ---------------------------------------------------------------------------
export async function issueHospitalConsentGrant(
  profile: MobilityProfile,
  consentCode: string
): Promise<HospitalConsentGrant> {
  const uid = requireAuthUid();
  const expiresAtMs = Date.now() + 30 * 24 * 60 * 60 * 1000;
  const grant: HospitalConsentGrant = {
    consentCode,
    patientOwnerUid: uid,
    profileId: toSafeId(profile.id),
    patientDisplayName: profile.name.trim().slice(0, 80),
    mobilityCategory: profile.category,
    rampOrLift: profile.rampOrLift,
    securingStraps: profile.securingStraps,
    wheelchairWidthCm: profile.wheelchairWidthCm ?? 0,
    wheelchairWeightKg: profile.wheelchairWeightKg ?? 0,
    status: 'active',
    expiresAtMs,
  };
  const path = `hospitalConsentGrants/${consentCode}`;
  try {
    await setDoc(doc(db, 'hospitalConsentGrants', consentCode), {
      ...grant,
      expiresAt: Timestamp.fromMillis(expiresAtMs),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return grant;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function verifyHospitalConsentCode(
  consentCode: string
): Promise<HospitalConsentGrant | null> {
  const code = consentCode.trim().toUpperCase();
  if (code.length < 8) return null;
  const path = `hospitalConsentGrants/${code}`;
  try {
    const snap = await getDoc(doc(db, 'hospitalConsentGrants', code));
    if (!snap.exists()) return null;
    const d = snap.data();
    const expiresAtMs =
      d.expiresAt instanceof Timestamp ? d.expiresAt.toMillis() : Date.now() + 1000;
    if (d.status !== 'active' || expiresAtMs <= Date.now()) return null;
    return {
      consentCode: String(d.consentCode ?? code),
      patientOwnerUid: String(d.patientOwnerUid ?? ''),
      profileId: String(d.profileId ?? ''),
      patientDisplayName: String(d.patientDisplayName ?? ''),
      mobilityCategory:
        (d.mobilityCategory as HospitalConsentGrant['mobilityCategory']) ??
        'wheelchair',
      rampOrLift:
        (d.rampOrLift as HospitalConsentGrant['rampOrLift']) ?? 'none',
      securingStraps: Boolean(d.securingStraps),
      wheelchairWidthCm: Number(d.wheelchairWidthCm ?? 0),
      wheelchairWeightKg: Number(d.wheelchairWeightKg ?? 0),
      status: 'active',
      expiresAtMs,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function fetchHospitalConsentGrantsForOwner(
  uid: string
): Promise<HospitalConsentGrant[]> {
  const path = 'hospitalConsentGrants';
  try {
    const snap = await getDocs(
      query(
        collection(db, path),
        where('patientOwnerUid', '==', uid),
        limit(25)
      )
    );
    return snap.docs.map((docSnap) => {
      const d = docSnap.data();
      const expiresAtMs =
        d.expiresAt instanceof Timestamp
          ? d.expiresAt.toMillis()
          : Number(d.expiresAtMs ?? Date.now() + 86400000);
      return {
        consentCode: String(d.consentCode ?? docSnap.id),
        patientOwnerUid: String(d.patientOwnerUid ?? uid),
        profileId: String(d.profileId ?? ''),
        patientDisplayName: String(d.patientDisplayName ?? ''),
        mobilityCategory:
          (d.mobilityCategory as HospitalConsentGrant['mobilityCategory']) ??
          'wheelchair',
        rampOrLift:
          (d.rampOrLift as HospitalConsentGrant['rampOrLift']) ?? 'none',
        securingStraps: Boolean(d.securingStraps),
        wheelchairWidthCm: Number(d.wheelchairWidthCm ?? 0),
        wheelchairWeightKg: Number(d.wheelchairWeightKg ?? 0),
        status: (d.status as 'active' | 'revoked') ?? 'active',
        expiresAtMs,
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function revokeHospitalConsentGrantInFirestore(
  consentCode: string
): Promise<void> {
  requireAuthUid();
  const code = consentCode.trim().toUpperCase();
  const path = `hospitalConsentGrants/${code}`;
  const ref = doc(db, 'hospitalConsentGrants', code);
  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) return;
    await updateDoc(ref, {
      status: 'revoked',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function fetchHospitalReferrals(
  uid: string
): Promise<HospitalReferral[]> {
  const path = 'hospitalReferrals';
  try {
    const snap = await getDocs(
      query(
        collection(db, path),
        where('hospitalOwnerUid', '==', uid),
        limit(40)
      )
    );
    return snap.docs.map((docSnap) => {
      const d = docSnap.data();
      return {
        id: String(d.id ?? docSnap.id),
        hospitalOwnerUid: String(d.hospitalOwnerUid ?? uid),
        consentCode: String(d.consentCode ?? ''),
        clinicName: String(d.clinicName ?? ''),
        clinicDropOffBay: String(d.clinicDropOffBay ?? ''),
        pickupCorridor: String(d.pickupCorridor ?? ''),
        clinicianName: 'Clinical Transport Desk',
        patientName: String(d.patientName ?? ''),
        patientProfileId: String(d.patientProfileId ?? ''),
        mobilityCategory: String(d.mobilitySummary ?? ''),
        partnerId: String(d.partnerId ?? 'partner-savanna'),
        partnerName: String(d.partnerName ?? 'Savanna Access Fleet'),
        destination: String(d.clinicName ?? ''),
        recurringSchedule: String(d.scheduleNote ?? ''),
        recurringDays: Array.isArray(d.recurringDays)
          ? d.recurringDays.map(String)
          : [],
        sessionsRemaining: Number(d.sessionsRemaining ?? 0),
        sessionsCompleted: Number(d.sessionsCompleted ?? 0),
        status: (d.status as HospitalReferral['status']) ?? 'Active',
        linkedRideIds: Array.isArray(d.linkedRideIds)
          ? d.linkedRideIds.map(String)
          : [],
        createdAt: 'Synced',
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveHospitalReferral(
  referral: HospitalReferral
): Promise<void> {
  const uid = requireAuthUid();
  const id = toSafeId(referral.id);
  const path = `hospitalReferrals/${id}`;
  const ref = doc(db, 'hospitalReferrals', id);
  try {
    const snap = await getDoc(ref);
    const payload = {
      id,
      hospitalOwnerUid: uid,
      consentCode: (referral.consentCode ?? 'NIA-MED-DEMO101').trim(),
      patientName: referral.patientName.trim().slice(0, 80),
      patientProfileId: toSafeId(referral.patientProfileId ?? 'prof-esther'),
      clinicName: referral.clinicName.trim().slice(0, 120),
      clinicDropOffBay: (
        referral.clinicDropOffBay ?? 'Main clinic step-free bay'
      )
        .trim()
        .slice(0, 120),
      pickupCorridor: (
        referral.pickupCorridor ?? 'Kilimani (Argwings Kodhek Rd)'
      )
        .trim()
        .slice(0, 120),
      mobilitySummary: referral.mobilityCategory.trim().slice(0, 200),
      partnerId: toSafeId(referral.partnerId ?? 'partner-savanna'),
      partnerName: referral.partnerName.trim().slice(0, 100),
      scheduleNote: referral.recurringSchedule.trim().slice(0, 120),
      recurringDays: (referral.recurringDays ?? ['Tue', 'Thu']).slice(0, 7),
      sessionsRemaining: Math.max(0, referral.sessionsRemaining),
      sessionsCompleted: Math.max(0, referral.sessionsCompleted ?? 0),
      status: referral.status ?? 'Active',
      linkedRideIds: (referral.linkedRideIds ?? []).slice(0, 20),
      updatedAt: serverTimestamp(),
    };
    if (snap.exists()) {
      await updateDoc(ref, {
        partnerId: payload.partnerId,
        partnerName: payload.partnerName,
        clinicDropOffBay: payload.clinicDropOffBay,
        pickupCorridor: payload.pickupCorridor,
        scheduleNote: payload.scheduleNote,
        recurringDays: payload.recurringDays,
        sessionsRemaining: payload.sessionsRemaining,
        sessionsCompleted: payload.sessionsCompleted,
        status: payload.status,
        linkedRideIds: payload.linkedRideIds,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        ...payload,
        createdAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// ---------------------------------------------------------------------------
// Accessible Places & Community Reports
// ---------------------------------------------------------------------------
export async function submitPlaceCommunityReportInFirestore(
  place: AccessiblePlace,
  report: {
    attributes: PlaceAttributes;
    dropOffPoint: string;
    comment: string;
  }
): Promise<PlaceCommunityReport> {
  const uid = requireAuthUid();
  const safePlaceId = toSafeId(place.id);
  const reportId = `rep-${Date.now()}`;
  const reportedDate = formatShortDate(new Date());
  const reportObj: PlaceCommunityReport = {
    id: reportId,
    placeId: safePlaceId,
    reporterUid: uid,
    reportedDate,
    attributes: report.attributes,
    dropOffNote: report.dropOffPoint.trim().slice(0, 200),
    comment: report.comment.trim().slice(0, 360),
  };

  const placeRef = doc(db, 'accessiblePlaces', safePlaceId);
  const reportRef = doc(
    db,
    'accessiblePlaces',
    safePlaceId,
    'reports',
    reportId
  );

  try {
    const placeSnap = await getDoc(placeRef);
    const batch = writeBatch(db);
    if (!placeSnap.exists()) {
      // Seed baseline doc before recording report
      batch.set(placeRef, {
        id: safePlaceId,
        name: place.name.slice(0, 120),
        category: place.category,
        corridor: place.neighborhood.slice(0, 80),
        verificationState:
          place.verificationState === 'confirmed' ? 'confirmed' : 'reported',
        verifiedBy: place.verifiedBy.slice(0, 120),
        officialAuditDate: (
          place.officialAuditDate ??
          (place.verificationState === 'confirmed' ? place.lastVerifiedDate : '')
        ).slice(0, 40),
        latestReportDate: reportedDate,
        reportCount: place.reportCount + 1,
        attributes:
          place.verificationState === 'confirmed'
            ? place.attributes
            : report.attributes,
        dropOffPoint:
          place.verificationState === 'confirmed'
            ? place.dropOffPoint.slice(0, 200)
            : report.dropOffPoint.trim().slice(0, 200) || place.dropOffPoint,
        notes:
          place.verificationState === 'confirmed'
            ? place.notes.slice(0, 400)
            : report.comment.trim().slice(0, 400) || place.notes,
        updatedAt: serverTimestamp(),
      });
    } else if (placeSnap.data().verificationState === 'confirmed') {
      // Confirmed partner audit attributes stay protected; only community counter/date advance
      batch.update(placeRef, {
        reportCount: Number(placeSnap.data().reportCount ?? 0) + 1,
        latestReportDate: reportedDate,
        updatedAt: serverTimestamp(),
      });
    } else {
      batch.update(placeRef, {
        verificationState: 'reported',
        latestReportDate: reportedDate,
        reportCount: Number(placeSnap.data().reportCount ?? 0) + 1,
        attributes: report.attributes,
        dropOffPoint:
          report.dropOffPoint.trim().slice(0, 200) ||
          String(placeSnap.data().dropOffPoint ?? ''),
        notes:
          report.comment.trim().slice(0, 400) ||
          String(placeSnap.data().notes ?? ''),
        updatedAt: serverTimestamp(),
      });
    }

    batch.set(reportRef, {
      id: reportId,
      placeId: safePlaceId,
      reporterUid: uid,
      reportedDate,
      attributes: report.attributes,
      dropOffNote: reportObj.dropOffNote,
      comment: reportObj.comment,
      createdAt: serverTimestamp(),
    });

    await batch.commit();
    return reportObj;
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.WRITE,
      `accessiblePlaces/${safePlaceId}/reports/${reportId}`
    );
  }
}

export async function fetchAccessiblePlacesFromFirestore(): Promise<
  Array<
    Partial<AccessiblePlace> & { id: string }
  >
> {
  const path = 'accessiblePlaces';
  try {
    const snap = await getDocs(query(collection(db, path), limit(50)));
    const results = await Promise.all(
      snap.docs.map(async (docSnap) => {
        const d = docSnap.data();
        let reports: PlaceCommunityReport[] = [];
        try {
          const repSnap = await getDocs(
            query(
              collection(db, path, docSnap.id, 'reports'),
              where('placeId', '==', docSnap.id),
              limit(50)
            )
          );
          reports = repSnap.docs
            .map((r) => {
              const rd = r.data();
              const createdMs =
                rd.createdAt instanceof Timestamp
                  ? rd.createdAt.toMillis()
                  : Number(String(r.id).replace(/^rep-/, '')) || 0;
              return {
                createdMs,
                item: {
                  id: String(rd.id ?? r.id),
                  placeId: String(rd.placeId ?? docSnap.id),
                  reporterUid: String(rd.reporterUid ?? ''),
                  reportedDate: String(rd.reportedDate ?? ''),
                  attributes: rd.attributes as PlaceAttributes,
                  dropOffNote: String(rd.dropOffNote ?? ''),
                  comment: String(rd.comment ?? ''),
                } satisfies PlaceCommunityReport,
              };
            })
            .sort((a, b) => b.createdMs - a.createdMs)
            .slice(0, 15)
            .map((entry) => entry.item);
        } catch {
          // ignore report subcollection error
        }
        const officialAuditDate = String(d.officialAuditDate ?? '');
        const latestReportDate = String(d.latestReportDate ?? '');
        return {
          id: String(d.id ?? docSnap.id),
          name: String(d.name ?? ''),
          category: d.category as AccessiblePlace['category'],
          neighborhood: String(d.corridor ?? ''),
          address: String(d.address ?? d.corridor ?? ''),
          verificationState:
            (d.verificationState as AccessiblePlace['verificationState']) ??
            'not_confirmed',
          verifiedBy: String(d.verifiedBy ?? ''),
          officialAuditDate,
          latestReportDate,
          lastVerifiedDate:
            officialAuditDate || latestReportDate || 'Pending check',
          reportCount: Number(d.reportCount ?? 0),
          attributes: d.attributes as PlaceAttributes,
          dropOffPoint: String(d.dropOffPoint ?? ''),
          notes: String(d.notes ?? ''),
          communityReports: reports,
        };
      })
    );
    return results;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

