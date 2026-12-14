import AppLogoIcon from '@/components/app-logo-icon';

export default function AppLogo() {
    return (
        <>
            <AppLogoIcon className="size-8 shrink-0" />
            <div className="ml-1 grid flex-1 text-left">
                <span className="truncate font-heading text-lg leading-tight">
                    KhetSetu Admin
                </span>
            </div>
        </>
    );
}
