'use client';

import { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';

const PasswordField = ({ name, label, placeholder, register, error, validation, disabled }: FormInputProps) => {
    const [isVisible, setIsVisible] = useState(false);

    return (
        <div className="space-y-2">
            <Label htmlFor={name} className="form-label">{label}</Label>
            <div className="relative">
                <Input
                    id={name}
                    type={isVisible ? 'text' : 'password'}
                    placeholder={placeholder}
                    disabled={disabled}
                    aria-invalid={Boolean(error)}
                    aria-describedby={error ? `${name}-error` : undefined}
                    className={cn('form-input pr-12', { 'opacity-50 cursor-not-allowed': disabled })}
                    {...register(name, validation)}
                />
                <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label={isVisible ? 'Hide password' : 'Show password'}
                    aria-pressed={isVisible}
                    className="absolute inset-y-0 right-1 my-auto text-gray-400 hover:text-gray-100 active:!translate-y-0"
                    onClick={() => setIsVisible((visible) => !visible)}
                >
                    {isVisible ? <EyeOff aria-hidden="true" /> : <Eye aria-hidden="true" />}
                </Button>
            </div>
            {error && <p id={`${name}-error`} role="alert" className="text-sm text-red-400">{error.message}</p>}
        </div>
    );
};

export default PasswordField;