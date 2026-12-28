'use client';

import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Button } from '@/components/ui/button';
import InputField from '@/components/forms/InputField';
import PasswordField from '@/components/forms/PasswordField';
import FooterLink from '@/components/forms/FooterLink';
import {useRouter} from "next/navigation";
import {toast} from "sonner";
import { resendVerificationEmail, signInWithEmail } from '@/lib/actions/auth.actions';

const SignIn = () => {
    const router = useRouter()
    const [isSendingVerification, setIsSendingVerification] = useState(false);
    const {
        register,
        handleSubmit,
        getValues,
        setError,
        clearErrors,
        formState: { errors, isSubmitting },
    } = useForm<SignInFormData>({
        defaultValues: {
            email: '',
            password: '',
        },
        mode: 'onBlur',
    });

    useEffect(() => {
        const searchParams = new URLSearchParams(window.location.search);
        if (searchParams.get('verified') === 'true') {
            toast.success('Email verified', { description: 'Your email is verified and eligible for admin access.' });
            window.history.replaceState({}, '', window.location.pathname);
        }
    }, []);

    const onSubmit = async (data: SignInFormData): Promise<void> => {
        clearErrors('root');
        try {
            const result = await signInWithEmail(data);
            if (!result.success) {
                setError('root.server', { type: 'server', message: result.error });
                return;
            }
            router.push('/');
            router.refresh();
        } catch {
            toast.error('Sign in failed', {
                description: 'Please check your details and try again. If you are new to Signalist, create an account first.',
            })
        }
    }

    const onInvalidSubmit = () => {
        toast.error('Please complete the required fields', {
            description: 'Enter a valid email address and your password to continue.',
        });
    };

    const handleResendVerification = async () => {
        const email = getValues('email').trim();
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
            setError('email', { type: 'validate', message: 'Enter a valid email address first' });
            return;
        }

        setIsSendingVerification(true);
        try {
            const result = await resendVerificationEmail(email);
            if (!result.success) {
                setError('email', { type: 'validate', message: result.error });
                return;
            }
            toast.success('Check your inbox', {
                description: 'If an account exists for this address, a verification link has been sent.',
            });
        } catch {
            toast.error('Could not request a verification email', {
                description: 'Please try again in a moment.',
            });
        } finally {
            setIsSendingVerification(false);
        }
    };

    return (
        <>
            <h1 className="form-title">Welcome back</h1>

            <form noValidate onSubmit={handleSubmit(onSubmit, onInvalidSubmit)} className="space-y-5">
                <InputField
                    name="email"
                    label="Email"
                    placeholder="contact@jsmastery.com"
                    register={register}
                    error={errors.email}
                    validation={{
                        required: 'Email is required',
                        pattern: { value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/, message: 'Enter a valid email address' },
                    }}
                />

                <PasswordField
                    name="password"
                    label="Password"
                    placeholder="Enter your password"
                    register={register}
                    error={errors.password}
                    validation={{ required: 'Password is required' }}
                />

                <Button
                    type="button"
                    variant="link"
                    disabled={isSendingVerification}
                    onClick={() => void handleResendVerification()}
                    className="h-auto p-0 text-sm text-yellow-400 hover:text-yellow-300"
                >
                    {isSendingVerification ? 'Sending verification email…' : 'Resend verification email'}
                </Button>

                {errors.root?.server && (
                    <p role="alert" className="rounded-lg border border-red-400/20 bg-red-400/5 p-3 text-sm text-red-300">
                        {errors.root.server.message}
                    </p>
                )}

                <Button type="submit" disabled={isSubmitting} className="yellow-btn w-full mt-5">
                    {isSubmitting ? 'Signing In' : 'Sign In'}
                </Button>

                <FooterLink text="Don't have an account?" linkText="Create an account" href="/sign-up" />
            </form>
        </>
    );
};
export default SignIn;