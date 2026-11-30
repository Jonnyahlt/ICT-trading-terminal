import {
  db,
  doc,
  getDoc,
  setDoc,
  collection,
  getDocs,
  User
} from '../firebase';
import { Trade, RiskSettings, GoalMilestone, WeeklyReport, ChatMessage, TradingAccount, MentorProfile, UserApiSettings } from '../types';

export interface UserCloudData {
  trades?: Trade[];
  riskSettings?: RiskSettings;
  accounts?: TradingAccount[];
  mentorProfile?: MentorProfile;
  goals?: GoalMilestone[];
  weeklyReports?: WeeklyReport[];
  chatMessages?: ChatMessage[];
  userApiSettings?: UserApiSettings;
  email?: string;
  uid?: string;
  updatedAt?: string;
}

export const loadUserDataFromCloud = async (user: User): Promise<UserCloudData | null> => {
  try {
    const userDocRef = doc(db, 'users', user.uid);
    const snap = await getDoc(userDocRef);
    if (snap.exists()) {
      return snap.data() as UserCloudData;
    }
  } catch (err) {
    console.error('Error loading data from Firestore:', err);
  }
  return null;
};

export const syncUserDataToCloud = async (
  user: User,
  data: Partial<UserCloudData>
) => {
  try {
    const userDocRef = doc(db, 'users', user.uid);
    await setDoc(userDocRef, {
      ...data,
      email: user.email || '',
      uid: user.uid,
      updatedAt: new Date().toISOString(),
    }, { merge: true });
  } catch (err) {
    console.error('Error saving data to Firestore:', err);
  }
};

export interface AdminUserInfo {
  uid: string;
  email: string;
  userApiKey?: string;
  grantedHostApiKeyAccess?: boolean;
  freeQueriesUsed?: number;
  updatedAt?: string;
}

// Host-key grants live in /grants/{uid} (only the admin can write) and the
// free-query counter in /quota/{uid} (Firestore rules only allow +1, admin can
// reset). The server reads both, so nothing in the user's own document can
// unlock the host key.

export const getAllUsersFromCloud = async (): Promise<AdminUserInfo[]> => {
  try {
    const [usersSnap, grantsSnap, quotaSnap] = await Promise.all([
      getDocs(collection(db, 'users')),
      getDocs(collection(db, 'grants')).catch(() => null),
      getDocs(collection(db, 'quota')).catch(() => null),
    ]);
    const grants = new Map<string, boolean>();
    grantsSnap?.forEach((d) => grants.set(d.id, (d.data() as any).hostAccess === true));
    const quota = new Map<string, number>();
    quotaSnap?.forEach((d) => quota.set(d.id, Number((d.data() as any).used) || 0));

    const userList: AdminUserInfo[] = [];
    usersSnap.forEach((d) => {
      const data = d.data() as any;
      userList.push({
        uid: d.id,
        email: data.email || 'Okänd e-post',
        userApiKey: data.userApiSettings?.userApiKey,
        grantedHostApiKeyAccess: grants.get(d.id) || false,
        freeQueriesUsed: quota.get(d.id) || 0,
        updatedAt: data.updatedAt,
      });
    });
    return userList;
  } catch (err) {
    console.error('Error fetching user list for admin:', err);
    return [];
  }
};

export const updateUserHostAccessInCloud = async (targetUid: string, granted: boolean) => {
  try {
    await setDoc(doc(db, 'grants', targetUid), { hostAccess: granted }, { merge: true });
  } catch (err) {
    console.error('Error updating host access in cloud:', err);
  }
};

export const resetUserFreeQueriesInCloud = async (targetUid: string) => {
  try {
    await setDoc(doc(db, 'quota', targetUid), { used: 0 });
  } catch (err) {
    console.error('Error resetting free queries:', err);
  }
};

/** The signed-in user's own grant and quota, for display in Settings. */
export const loadMyAccessFromCloud = async (
  user: User
): Promise<{ grantedHostApiKeyAccess: boolean; freeQueriesUsed: number }> => {
  const [grantSnap, quotaSnap] = await Promise.all([
    getDoc(doc(db, 'grants', user.uid)).catch(() => null),
    getDoc(doc(db, 'quota', user.uid)).catch(() => null),
  ]);
  return {
    grantedHostApiKeyAccess: grantSnap?.exists() ? (grantSnap.data() as any).hostAccess === true : false,
    freeQueriesUsed: quotaSnap?.exists() ? Number((quotaSnap.data() as any).used) || 0 : 0,
  };
};
