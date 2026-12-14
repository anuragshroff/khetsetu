import { Head, Link, usePage } from '@inertiajs/react';
import AppLogoIcon from '@/components/app-logo-icon';
import { Button } from '@/components/ui/button';
import { login } from '@/routes';

export default function Welcome() {
    const { auth } = usePage().props;

    return (
        <>
            <Head title="KhetSetu Admin" />
            <div className="flex min-h-screen flex-col items-center justify-center gap-8 bg-background p-6 text-center">
                <AppLogoIcon className="size-20" />
                <div className="space-y-2">
                    <h1 className="font-heading text-5xl">KhetSetu Admin</h1>
                    <p className="text-lg text-muted-foreground">
                        Verify accounts, review disputes and keep the farm-to-buyer
                        bridge running.
                    </p>
                </div>
                <Button size="lg" className="h-12 rounded-full px-8" asChild>
                    <Link href={auth.user ? '/admin' : login()}>
                        {auth.user ? 'Open admin console' : 'Sign in'}
                    </Link>
                </Button>
            </div>
        </>
    );
}
