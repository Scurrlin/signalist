'use server';

import {auth} from "@/lib/better-auth/auth";
import { isAPIError } from "better-auth/api";
import {headers, cookies} from "next/headers";

export const signUpWithEmail = async ({ email, password, fullName }: SignUpFormData) => {
    try {
        const response = await auth.api.signUpEmail({
            headers: await headers(),
            body: { email, password, name: fullName },
        })

        return { success: true, data: response }
    } catch (e: unknown) {
        if (!isAPIError(e)) console.error('Sign up failed', e)
        
        // Extract the specific error message from Better Auth
        const error = e as { body?: { message?: string } };
        const errorMessage = error?.body?.message || 'Failed to create an account';
        
        // Check for common error scenarios
        if (errorMessage.toLowerCase().includes('already') || errorMessage.toLowerCase().includes('exists')) {
            return { success: false, error: 'An account with this email already exists' }
        }
        
        return { success: false, error: errorMessage }
    }
}

export const signInWithEmail = async ({ email, password }: SignInFormData) => {
    try {
        const response = await auth.api.signInEmail({
            headers: await headers(),
            body: { email, password },
        })

        return { success: true, data: response }
    } catch (e: unknown) {
        if (!isAPIError(e)) console.error('Sign in failed', e)
        
        // Extract the specific error message from Better Auth
        const error = e as { body?: { message?: string } };
        const errorMessage = error?.body?.message || 'Failed to sign in';
        
        return { success: false, error: errorMessage }
    }
}

export const signOut = async () => {
    try {
        const cookieStore = await cookies();
        cookieStore.delete('guest_mode');
        await auth.api.signOut({ headers: await headers() });

        return { success: true };
    } catch (e) {
        console.log('Sign out failed', e)
        return { success: false, error: 'Failed to log out' }
    }
}

export const deleteAccount = async () => {
    try {
        await auth.api.deleteUser({
            body: {},
            headers: await headers(),
        });

        const cookieStore = await cookies();
        cookieStore.delete('guest_mode');

        return { success: true };
    } catch (e: unknown) {
        console.log('Delete account failed', e);

        const error = e as { body?: { message?: string } };
        const errorMessage = error?.body?.message || 'Failed to delete account';

        return { success: false, error: errorMessage };
    }
}

export async function setGuestMode() {
    try {
        const cookieStore = await cookies();
        // Set a guest cookie that expires in 1 hour
        cookieStore.set('guest_mode', 'true', {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: 'lax',
            maxAge: 3600,
            path: '/',
        });
        
        return { success: true };
    } catch (error: unknown) {
        console.error('Guest mode error:', error);
        const err = error as { message?: string };
        return { success: false, error: err.message || 'Failed to set guest mode' };
    }
}
