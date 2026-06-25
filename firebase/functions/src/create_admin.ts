import * as admin from 'firebase-admin';
import { Timestamp } from 'firebase-admin/firestore';

admin.initializeApp({
  credential: admin.credential.applicationDefault(),
});

const db = admin.firestore();

interface AdminInfo {
  email: string;
  password: string;
  full_name: string;
  role: string;
  nim_nip?: string;
}

// Add admins you want to ensure exist here
const admins: AdminInfo[] = [
  {
    email: 'projekfisipv@gmail.com',
    password: 'YourStrongPassword123', // replace with a secure password
    full_name: 'Admin Projek FISIPV',
    role: 'admin',
  },
  {
    email: 'hajireno49@gmail.com',
    password: 'AnotherSecurePass456', // replace with a secure password
    full_name: 'Pedro',
    role: 'admin',
    nim_nip: 'some-nip-or-id',
  },
];

async function ensureAdmin(user: AdminInfo) {
  try {
    // Try to fetch user by email; if not exist, create
    let authUser;
    try {
      authUser = await admin.auth().getUserByEmail(user.email);
    } catch (e) {
      // User does not exist, create it
      authUser = await admin.auth().createUser({
        email: user.email,
        password: user.password,
        displayName: user.full_name,
      });
      console.log(`Created Auth user for ${user.email} with uid ${authUser.uid}`);
    }

    // Write/overwrite Firestore document with correct uid and emailLower
    const userDocRef = db.doc(`users/${authUser.uid}`);
    await userDocRef.set(
      {
        uid: authUser.uid,
        email: user.email,
        emailLower: user.email.toLowerCase(),
        full_name: user.full_name,
        name: user.full_name,
        nim_nip: user.nim_nip ?? '',
        role: user.role,
        is_active: true,
        created_at: Timestamp.now(),
        updated_at: Timestamp.now(),
      },
      { merge: true }
    );

    // Also store in the dedicated admins collection (the desired structure)
    const adminDocRef = db.doc(`admins/${authUser.uid}`);
    await adminDocRef.set(
      {
        uid: authUser.uid,
        email: user.email,
        emailLower: user.email.toLowerCase(),
        name: user.full_name,
        role: user.role,
        created_at: Timestamp.now(),
        updated_at: Timestamp.now(),
        // you can add any extra fields here if needed
      },
      { merge: true }
    );

    console.log(`Firestore admin document set for ${user.email}`);
  } catch (err) {
    console.error(`Error processing admin ${user.email}:`, err);
  }
}

async function main() {
  for (const adminInfo of admins) {
    await ensureAdmin(adminInfo);
  }
  console.log('All admin accounts processed.');
}

main().catch(console.error);
