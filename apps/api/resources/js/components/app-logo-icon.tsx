import type { SVGAttributes } from 'react';

/** KhetSetu mark: a bridge (setu) carrying a sprout (khet). Exported from khetsetu.figcraft "Logo / Mark". */
export default function AppLogoIcon(props: SVGAttributes<SVGElement>) {
    return (
        <svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" {...props}>
            <rect width="64" height="64" rx="16" fill="#327B35" />
            <path d="M12 52C25.333 30.667 38.667 30.667 52 52" stroke="#fff" strokeWidth="4" strokeLinecap="round" />
            <path d="M9 36H55" stroke="#fff" strokeWidth="4" strokeLinecap="round" />
            <path d="M32 36V21" stroke="#fff" strokeWidth="3" strokeLinecap="round" />
            <path d="M47 13C39 13 33 18 32 26C40 26 46 21 47 13Z" fill="#fff" />
            <path d="M19 20C26 20 31 24 32 30C25 30 20 27 19 20Z" fill="#fff" />
        </svg>
    );
}
