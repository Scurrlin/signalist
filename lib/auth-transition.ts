import type { ReactNode } from 'react';

export const AUTH_SUCCESS_TRANSITION_EVENT = 'signalist:auth-success-transition';
export const AUTH_SUCCESS_TRANSITION_MEDIA_QUERY = '(max-width: 1023px)';
export const AUTH_SUCCESS_TRANSITION_NAV_DELAY_MS = 100;
export const AUTH_SUCCESS_TRANSITION_REVEAL_MS = 650;

// A success toast waiting for the next page. AuthSuccessTransition shows it once the
// new page has rendered, so the toast isn't moved when that page's scrollbar appears.
let pendingSuccessToast: ReactNode = null;

export const takePendingSuccessToast = () => {
    const message = pendingSuccessToast;
    pendingSuccessToast = null;
    return message;
};

type AuthTransitionRouter = {
    push: (href: string, options?: { scroll?: boolean }) => void;
};

export const shouldUseAuthSuccessTransition = () => {
    return (
        typeof window !== 'undefined' &&
        typeof window.matchMedia === 'function' &&
        window.matchMedia(AUTH_SUCCESS_TRANSITION_MEDIA_QUERY).matches
    );
};

export const pushWithAuthSuccessTransition = (
    router: AuthTransitionRouter,
    successToast?: ReactNode,
    href = '/',
) => {
    pendingSuccessToast = successToast ?? null;

    if (!shouldUseAuthSuccessTransition()) {
        router.push(href);
        return;
    }

    window.dispatchEvent(new Event(AUTH_SUCCESS_TRANSITION_EVENT));

    window.setTimeout(() => {
        router.push(href, { scroll: false });
    }, AUTH_SUCCESS_TRANSITION_NAV_DELAY_MS);
};
