import { betterAuth } from "better-auth";
import { mongodbAdapter} from "better-auth/adapters/mongodb";
import { connectToDatabase} from "@/database/mongoose";
import { nextCookies} from "better-auth/next-js";
import { sendVerificationEmail as sendSignalistVerificationEmail } from '@/lib/nodemailer';

const createAuth = (db: Parameters<typeof mongodbAdapter>[0]) => betterAuth({
    database: mongodbAdapter(db),
    secret: process.env.BETTER_AUTH_SECRET,
    baseURL: process.env.BETTER_AUTH_URL,
    emailAndPassword: {
        enabled: true,
        disableSignUp: false,
        requireEmailVerification: false,
        minPasswordLength: 8,
        maxPasswordLength: 128,
        autoSignIn: true,
    },
    emailVerification: {
        sendOnSignUp: true,
        sendVerificationEmail: async ({ user, url }) => {
            try {
                await sendSignalistVerificationEmail({ email: user.email, name: user.name, url });
            } catch {
                console.error('Could not send account verification email.');
            }
        },
    },
    plugins: [nextCookies()],
});

type AuthInstance = ReturnType<typeof createAuth>;
let authInstance: AuthInstance | null = null;

export const getAuth = async () => {
    if(authInstance) return authInstance;

    const mongoose = await connectToDatabase();
    const db = mongoose.connection.db;

    if(!db) throw new Error('MongoDB connection not found');

    authInstance = createAuth(db);

    return authInstance;
}