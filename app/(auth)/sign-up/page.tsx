'use client';

import {useForm} from "react-hook-form";
import { ArrowRight } from 'lucide-react';
import InputField from "@/components/forms/InputField";
import FooterLink from "@/components/forms/FooterLink";
import {signUpWithEmail, setGuestMode} from "@/lib/actions/auth.actions";
import {useRouter} from "next/navigation";
import {toast} from "sonner";
import { useState } from 'react';
import { pushWithAuthSuccessTransition } from "@/lib/auth-transition";
import { EMAIL_VALIDATION } from "@/lib/constants";

const SignUp = () => {
    const router = useRouter()
    const [isGuestLoading, setIsGuestLoading] = useState(false);
    const {
        register,
        handleSubmit,
        formState: { errors, isSubmitting },
    } = useForm<SignUpFormData>({
        defaultValues: {
            fullName: '',
            email: '',
            password: ''
        },
        mode: 'onBlur'
    });

    const onSubmit = async (data: SignUpFormData) => {
        try {
            const result = await signUpWithEmail(data);
            
            if(result.success) {
                pushWithAuthSuccessTransition(router, 'Account created');
            } else {
                toast.error(result.error || 'Failed to create an account');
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
            <h1 className="form-title">Create account</h1>

            <form onSubmit={handleSubmit(onSubmit)} className="auth-form" noValidate>
                <InputField
                    name="fullName"
                    autoComplete="name"
                    label="Full name"
                    placeholder="John Doe"
                    register={register}
                    error={errors.fullName}
                    validation={{ required: 'Full name is required', minLength: { value: 2, message: 'Name must be at least 2 characters' } }}
                />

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
                    autoComplete="new-password"
                    label="Password"
                    placeholder="At least 8 characters"
                    type="password"
                    register={register}
                    error={errors.password}
                    validation={{ required: 'Password is required', minLength: { value: 8, message: 'Password must be at least 8 characters' } }}
                />

                <button type="submit" disabled={isSubmitting || isGuestLoading} className="btn btn-primary auth-btn">
                    {isSubmitting ? 'Creating account…' : 'Create account'}
                </button>

                <div className="auth-divider">or</div>
                <button
                    type="button"
                    onClick={handleGuestMode}
                    disabled={isGuestLoading || isSubmitting}
                    className="btn auth-btn guest-btn"
                >
                    {isGuestLoading ? 'Loading…' : 'Continue as guest'}
                    <ArrowRight size={17} aria-hidden />
                </button>

                <FooterLink text="Already have an account?" linkText="Sign in" href="/sign-in" />
            </form>
        </>
    )
}
export default SignUp;
