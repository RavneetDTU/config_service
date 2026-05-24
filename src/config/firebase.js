import dotenv from 'dotenv';
import admin from 'firebase-admin';
import { readFileSync } from 'fs';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

let serviceAccount;

try {
    const serviceAccountPath = join(__dirname, '../../firebase-service-account.json');
    serviceAccount = JSON.parse(readFileSync(serviceAccountPath, 'utf8'));
    console.log('✅ Firebase credentials loaded from JSON file');
} catch (fileError) {
    if (process.env.FIREBASE_SERVICE_ACCOUNT) {
        try {
            const cleanedJson = process.env.FIREBASE_SERVICE_ACCOUNT.replace(/\r?\n/g, '').trim();
            serviceAccount = JSON.parse(cleanedJson);
            console.log('✅ Firebase credentials loaded from environment variable');
        } catch (parseError) {
            console.error('❌ Failed to parse FIREBASE_SERVICE_ACCOUNT:', parseError.message);
            process.exit(1);
        }
    } else {
        console.error('❌ Firebase credentials not found. Add firebase-service-account.json or set FIREBASE_SERVICE_ACCOUNT env var.');
        process.exit(1);
    }
}

try {
    admin.initializeApp({ credential: admin.credential.cert(serviceAccount) });
    console.log('✅ Firebase Admin initialized');
} catch (error) {
    console.error('❌ Failed to initialize Firebase Admin:', error);
    process.exit(1);
}

export const db = admin.firestore();
db.settings({ ignoreUndefinedProperties: true });
export default admin;
