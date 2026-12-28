'use client';

import { useState } from 'react';
import {useForm} from "react-hook-form";
import {Button} from "@/components/ui/button";
import InputField from "@/components/forms/InputField";
import PasswordField from "@/components/forms/PasswordField";
import SelectField from "@/components/forms/SelectField";
import {INVESTMENT_GOALS, PREFERRED_INDUSTRIES, RISK_TOLERANCE_OPTIONS} from "@/lib/constants";
import {CountrySelectField} from "@/components/forms/CountrySelectField";
import FooterLink from "@/components/forms/FooterLink";
import {useRouter} from "next/navigation";
import {resendVerificationEmail, signUpWithEmail} from "@/lib/actions/auth.actions";
import {toast} from "sonner";

const SignUp = () => {
    const router = useRouter()
    const [verificationEmail, setVerificationEmail] = useState<string | null>(null);
    const [isResendingVerification, setIsResendingVerification] = useState(false);
    const {
        register,
        handleSubmit,
        control,
        formState: { errors, isSubmitting },
    } = useForm<SignUpFormData>({
        defaultValues: {
            fullName: '',
            email: '',
            password: '',
            country: 'US',
            investmentGoals: 'Growth',
            riskTolerance: 'Medium',
            preferredIndustry: 'Technology'
        },
        mode: 'onBlur'
    }, );

    const onSubmit = async (data: SignUpFormData): Promise<void> => {
        try {
            const result = await signUpWithEmail(data);
            if (!result.success) {
                toast.error('Sign up failed', {description: result.error});
                return;
            }

            if (!result.emailQueued) {
                toast.warning('Account created, but welcome email was not queued', {
                    description: 'You can continue using your account. Check that the Inngest Dev Server is running to enable welcome emails.',
                });
            }

            setVerificationEmail(data.email.trim());
            toast.success('Account created', {
                description: 'Check your inbox for the verification email. You can request another one here if needed.',
            });
        } catch (e) {
            console.error('Sign up failed', e);
            toast.error('Sign up failed', {
                description: e instanceof Error ? e.message : 'Failed to create an account',
            });
        }
    }

    const onInvalidSubmit = () => {
        toast.error('Please check your information', {
            description: 'Complete the required fields and enter a valid email address before continuing.',
        });
    };

    const handleResendVerification = async () => {
        if (!verificationEmail || isResendingVerification) return;

        setIsResendingVerification(true);
        try {
            const result = await resendVerificationEmail(verificationEmail);
            if (!result.success) {
                toast.error('Could not request a verification email', { description: result.error });
                return;
            }
            toast.success('Verification request submitted', {
                description: 'If email delivery is available, a fresh link should arrive shortly. Check your spam folder too.',
            });
        } catch {
            toast.error('Could not request a verification email', {
                description: 'Please try again in a moment.',
            });
        } finally {
            setIsResendingVerification(false);
        }
    };

    if (verificationEmail) {
        return (
            <section aria-live="polite" className="space-y-6">
                <div className="space-y-3">
                    <h1 className="form-title mb-0">Check your email</h1>
                    <p className="text-gray-300">
                        We started sending a verification link to <span className="font-semibold text-white">{verificationEmail}</span>.
                        Open it to confirm that you own this email address.
                    </p>
                    <p className="text-sm text-gray-400">
                        You can continue using your account before verification.
                    </p>
                </div>

                <Button
                    type="button"
                    variant="outline"
                    disabled={isResendingVerification}
                    onClick={() => void handleResendVerification()}
                    className="w-full"
                >
                    {isResendingVerification ? 'Sending verification email…' : 'Resend verification email'}
                </Button>

                <Button type="button" className="yellow-btn w-full" onClick={() => router.push('/')}>
                    Continue to Signalist
                </Button>
            </section>
        );
    }

    return (
        <>
            <h1 className="form-title">Sign Up & Personalize</h1>

            <form noValidate onSubmit={handleSubmit(onSubmit, onInvalidSubmit)} className="space-y-5">
                <InputField
                    name="fullName"
                    label="Full Name"
                    placeholder="John Doe"
                    register={register}
                    error={errors.fullName}
                    validation={{
                        required: 'Full name is required',
                        minLength: {value: 2, message: 'Full name must be at least 2 characters'},
                    }}
                />

                <InputField
                    name="email"
                    label="Email"
                    placeholder="contact@jsmastery.com"
                    type="email"
                    register={register}
                    error={errors.email}
                    validation={{
                        required: 'Email is required',
                        pattern: {
                            value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
                            message: 'Enter a valid email address',
                        },
                    }}
                />

                <PasswordField
                    name="password"
                    label="Password"
                    placeholder="Enter a strong password"
                    register={register}
                    error={errors.password}
                    validation={{
                        required: 'Password is required',
                        minLength: {value: 8, message: 'Password must be at least 8 characters'},
                    }}
                />

                <CountrySelectField
                    name="country"
                    label="Country"
                    control={control}
                    error={errors.country}
                    required
                />

                <SelectField
                    name="investmentGoals"
                    label="Investment Goals"
                    placeholder="Select your investment goal"
                    options={INVESTMENT_GOALS}
                    control={control}
                    error={errors.investmentGoals}
                    required
                />

                <SelectField
                    name="riskTolerance"
                    label="Risk Tolerance"
                    placeholder="Select your risk level"
                    options={RISK_TOLERANCE_OPTIONS}
                    control={control}
                    error={errors.riskTolerance}
                    required
                />

                <SelectField
                    name="preferredIndustry"
                    label="Preferred Industry"
                    placeholder="Select your preferred industry"
                    options={PREFERRED_INDUSTRIES}
                    control={control}
                    error={errors.preferredIndustry}
                    required
                />

                <Button type="submit" disabled={isSubmitting} className="yellow-btn w-full mt-5">
                    {isSubmitting ? 'Creating Account' : 'Start Your Investing Journey'}
                </Button>

                <FooterLink text="Already have an account?" linkText="Sign in" href="/sign-in" />
            </form>
        </>
    )
}
export default SignUp;