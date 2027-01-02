import React, { useState } from 'react'
import { Eye, EyeOff } from "lucide-react";
import {Label} from "@/components/ui/label";
import {Input} from "@/components/ui/input";
import {cn} from "@/lib/utils";

const InputField = ({ name, label, placeholder, type = "text", register, error, validation, autoComplete, disabled, value }: FormInputProps) => {
    const [isRevealed, setIsRevealed] = useState(false);
    const isPassword = type === 'password';
    const RevealIcon = isRevealed ? EyeOff : Eye;

    return (
        <div className="space-y-2">
            <Label htmlFor={name} className="form-label">
                {label}
            </Label>
            <div className="relative">
                <Input
                    type={isRevealed ? 'text' : type}
                    id={name}
                    placeholder={placeholder}
                    autoComplete={autoComplete}
                    disabled={disabled}
                    value={value}
                    aria-invalid={!!error}
                    aria-describedby={error ? `${name}-error` : undefined}
                    className={cn('form-input', isPassword && 'pr-12', { 'opacity-50 cursor-not-allowed': disabled })}
                    {...register(name, validation)}
                />
                {isPassword && (
                    <button
                        type="button"
                        onClick={() => setIsRevealed(!isRevealed)}
                        aria-label={isRevealed ? 'Hide password' : 'Show password'}
                        className="form-reveal"
                    >
                        <RevealIcon className="size-5" aria-hidden="true" />
                    </button>
                )}
            </div>
            {error && <p id={`${name}-error`} className="text-sm text-destructive">{error.message}</p>}
        </div>
    )
}
export default InputField
