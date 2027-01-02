'use client';

import { useForm } from 'react-hook-form';
import { ArrowRight } from 'lucide-react';
import InputField from '@/components/forms/InputField';
import FooterLink from '@/components/forms/FooterLink';
import {signInWithEmail, setGuestMode} from "@/lib/actions/auth.actions";
import {toast} from "sonner";
import {useRouter} from "next/navigation";
import { useState } from 'react';
import { pushWithAuthSuccessTransition } from "@/lib/auth-transition";
import { EMAIL_VALIDATION } from "@/lib/constants";

const SignIn = () => {
    const router = useRouter()
    const [isGuestLoading, setIsGuestLoading] = useState(false);
    const {
        register,
        handleSubmit,
        formState: { errors, isSubmitting },
    } = useForm<SignInFormData>({
        defaultValues: {
            email: '',
            password: '',
        },
        mode: 'onBlur',
    });

    const onSubmit = async (data: SignInFormData) => {
        try {
            const result = await signInWithEmail(data);
            
            if(result.success) {
                pushWithAuthSuccessTransition(router, 'Welcome back');
            } else {
                toast.error(result.error || 'Invalid email or password');
            }
        } catch (e) {
            console.error(e);
            toast.error(<>Something went wrong. <br className="toast-break" />Please try again</>);
        }
    }

    const handleGuestMode = async () => {
        try {
            setIsGuestLoading(true);
            const result = await setGuestMode();
            
            if (result.success) {
                pushWithAuthSuccessTransition(
                    router,
                    <>Welcome! Feel free to <br className="toast-break" />take a look around</>,
                );
            } else {
                toast.error('Failed to enter guest mode');
            }
        } catch (e) {
            console.error(e);
            toast.error(<>Something went wrong. <br className="toast-break" />Please try again</>);
        } finally {
            setIsGuestLoading(false);
        }
    }

    return (
        <>
            <h1 className="form-title">Welcome back</h1>

            <form onSubmit={handleSubmit(onSubmit)} className="auth-form" noValidate>
                <InputField
                    name="email"
                    autoComplete="email"
                    label="Email address"
                    type="email"
                    placeholder="you@example.com"
                    register={register}
                    error={errors.email}
                    validation={EMAIL_VALIDATION}
                />

                <InputField
                    name="password"
                    autoComplete="current-password"
                    label="Password"
                    placeholder="••••••••••"
                    type="password"
                    register={register}
                    error={errors.password}
                    validation={{ required: 'Password is required', minLength: { value: 8, message: 'Password must be at least 8 characters' } }}
                />

                <button type="submit" disabled={isSubmitting || isGuestLoading} className="btn btn-primary auth-btn">
                    {isSubmitting ? 'Signing in…' : 'Sign in'}
                </button>

                <div className="auth-divider">OR</div>
                <button
                    type="button"
                    onClick={handleGuestMode}
                    disabled={isGuestLoading || isSubmitting}
                    className="btn auth-btn guest-btn"
                >
                    {isGuestLoading ? 'Loading…' : 'Continue as guest'}
                    <ArrowRight size={17} aria-hidden />
                </button>

                <FooterLink text="New to Signalist?" linkText="Create account" href="/sign-up" />
            </form>
        </>
    );
};
export default SignIn;
