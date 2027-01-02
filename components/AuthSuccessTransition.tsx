'use client';

import { createContext, type ReactNode, useContext, useLayoutEffect, useRef, useTransition } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { toast } from 'sonner';

const AuthSuccess = createContext<((message: ReactNode) => void) | null>(null);

export function useAuthSuccess() {
    const openDashboard = useContext(AuthSuccess);
    if (!openDashboard) throw new Error('Missing AuthSuccessTransition');
    return openDashboard;
}

export default function AuthSuccessTransition({ children }: { children: ReactNode }) {
    const router = useRouter();
    const pathname = usePathname();
    const [pending, startTransition] = useTransition();
    const message = useRef<ReactNode>(null);
    const content = useRef<HTMLDivElement>(null);

    function openDashboard(successToast: ReactNode) {
        message.current = successToast;
        startTransition(() => router.push('/', { scroll: false }));
    }

    useLayoutEffect(() => {
        if (pathname !== '/' || !message.current) return;

        // Reset a scrolled mobile form before the first dashboard paint.
        window.scrollTo({ top: 0, behavior: 'instant' });
        if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
            content.current?.animate([{ opacity: 0.6 }, { opacity: 1 }], { duration: 240, easing: 'ease-out' });
        }
        toast.success(message.current);
        message.current = null;
    }, [pathname]);

    return (
        <AuthSuccess.Provider value={openDashboard}>
            <div ref={content} inert={pending} className="motion-safe:inert:opacity-60 motion-safe:inert:transition-opacity motion-safe:inert:duration-150">
                {children}
            </div>
        </AuthSuccess.Provider>
    );
}
