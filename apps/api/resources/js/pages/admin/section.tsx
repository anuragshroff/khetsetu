import { Head } from '@inertiajs/react';

export default function AdminSection({
    title,
    frame,
}: {
    title: string;
    frame: string;
}) {
    return (
        <>
            <Head title={title} />
            <div className="mx-auto w-full max-w-7xl space-y-6 px-4 py-8">
                <h1 className="font-heading text-4xl">{title}</h1>
                <div className="rounded-xl border bg-card p-8 text-muted-foreground">
                    To implement from FigCraft frame{' '}
                    <span className="font-mono text-foreground">{frame}</span>.
                </div>
            </div>
        </>
    );
}
