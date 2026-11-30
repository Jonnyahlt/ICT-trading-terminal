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

export const getAllUsersFromCloud = async (): Promise<AdminUserInfo[]> => {
  try {
    const usersCol = collection(db, 'users');
    const snap = await getDocs(usersCol);
    const userList: AdminUserInfo[] = [];
    snap.forEach((d) => {
      const data = d.data() as any;
      userList.push({
        uid: d.id,
        email: data.email || 'Okänd e-post',
        userApiKey: data.userApiSettings?.userApiKey,
        grantedHostApiKeyAccess: data.userApiSettings?.grantedHostApiKeyAccess || false,
        freeQueriesUsed: data.userApiSettings?.freeQueriesUsed || 0,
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
    const userDocRef = doc(db, 'users', targetUid);
    await setDoc(userDocRef, {
      userApiSettings: {
        grantedHostApiKeyAccess: granted,
      }
    }, { merge: true });
  } catch (err) {
    console.error('Error updating host access in cloud:', err);
  }
};

export const resetUserFreeQueriesInCloud = async (targetUid: string) => {
  try {
    const userDocRef = doc(db, 'users', targetUid);
    await setDoc(userDocRef, {
      userApiSettings: {
        freeQueriesUsed: 0,
      }
    }, { merge: true });
  } catch (err) {
    console.error('Error resetting free queries:', err);
  }
};
