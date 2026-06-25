"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
const admin = __importStar(require("firebase-admin"));
const firestore_1 = require("firebase-admin/firestore");
admin.initializeApp({
    credential: admin.credential.applicationDefault(),
});
const db = admin.firestore();
// Add admins you want to ensure exist here
const admins = [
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
async function ensureAdmin(user) {
    try {
        // Try to fetch user by email; if not exist, create
        let authUser;
        try {
            authUser = await admin.auth().getUserByEmail(user.email);
        }
        catch (e) {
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
        await userDocRef.set({
            uid: authUser.uid,
            email: user.email,
            emailLower: user.email.toLowerCase(),
            full_name: user.full_name,
            name: user.full_name,
            nim_nip: user.nim_nip ?? '',
            role: user.role,
            is_active: true,
            created_at: firestore_1.Timestamp.now(),
            updated_at: firestore_1.Timestamp.now(),
        }, { merge: true });
        // Also store in the dedicated admins collection (the desired structure)
        const adminDocRef = db.doc(`admins/${authUser.uid}`);
        await adminDocRef.set({
            uid: authUser.uid,
            email: user.email,
            emailLower: user.email.toLowerCase(),
            name: user.full_name,
            role: user.role,
            created_at: firestore_1.Timestamp.now(),
            updated_at: firestore_1.Timestamp.now(),
            // you can add any extra fields here if needed
        }, { merge: true });
        console.log(`Firestore admin document set for ${user.email}`);
    }
    catch (err) {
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
//# sourceMappingURL=create_admin.js.map