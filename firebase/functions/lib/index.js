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
exports.setAdminClaim = exports.assignAdminRole = void 0;
const functions = __importStar(require("firebase-functions"));
const admin = __importStar(require("firebase-admin"));
admin.initializeApp();
const db = admin.firestore();
/**
 * When a new Auth user is created, check if there is a matching admin document
 * (by uid) in the `admins` collection. If so, set a custom claim `role` based on
 * that document. This works for both password‑based sign‑up and Google OAuth.
 */
exports.assignAdminRole = functions.auth.user().onCreate(async (user) => {
    const uid = user.uid;
    // Look for an admin record with the same uid
    const adminSnap = await db.doc(`admins/${uid}`).get();
    if (!adminSnap.exists) {
        // Not an admin – nothing to do
        return null;
    }
    const adminData = adminSnap.data();
    const role = adminData.role ?? 'admin';
    // Set the custom claim so the client can read it via getIdTokenResult()
    await admin.auth().setCustomUserClaims(uid, { role });
    console.log(`Custom claim 'role: ${role}' set for uid ${uid}`);
    return null;
});
/**
 * Callable function to manually set or update a role claim. Useful when you
 * create an admin from the UI and want the claim applied immediately without
 * waiting for the onCreate trigger (e.g., when you update an existing user).
 */
exports.setAdminClaim = functions.https.onCall(async (data, context) => {
    // Only allow calls from authenticated super admins
    if (!context.auth) {
        throw new functions.https.HttpsError('unauthenticated', 'Request not authenticated');
    }
    const callerUid = context.auth.uid;
    const callerSnap = await db.doc(`admins/${callerUid}`).get();
    const callerData = callerSnap.data();
    if (!callerData || callerData.role !== 'super_admin') {
        throw new functions.https.HttpsError('permission-denied', 'Only super admins can set claims');
    }
    const targetUid = data.uid;
    const role = data.role;
    if (!targetUid || !role) {
        throw new functions.https.HttpsError('invalid-argument', 'uid and role are required');
    }
    await admin.auth().setCustomUserClaims(targetUid, { role });
    console.log(`Manually set role '${role}' for uid ${targetUid}`);
    return { success: true };
});
//# sourceMappingURL=index.js.map