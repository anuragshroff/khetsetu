// AD6 · Crop catalogue
import { Head, router, useForm } from '@inertiajs/react';
import { Plus } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import {
    Field,
    Page,
    PageHeader,
    Panel,
    StatusPill,
    Table,
    fmt,
    inputClass,
    label,
} from '@/components/admin/ui';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { cn } from '@/lib/utils';

type Crop = {
    id: string;
    name: string;
    code: string;
    category: string;
    scientific_name: string | null;
    default_unit: string;
    names: { mr: string; hi: string; bn: string };
    grades: string[];
    active: boolean;
    varieties: { id: string; name: string; active: boolean }[];
    usage: { demands: number; forecasts: number; prices: number };
};

export default function Catalogue({
    crops,
    categories,
}: {
    crops: Crop[];
    categories: string[];
}) {
    const [editing, setEditing] = useState<Crop | 'new' | null>(null);
    const [category, setCategory] = useState<string | null>(null);
    const shown = crops.filter((c) => !category || c.category === category);
    const active = crops.filter((c) => c.active).length;

    return (
        <>
            <Head title="Crop catalogue" />
            <Page>
                <PageHeader
                    title="Crop catalogue"
                    description={`${active} active crops. Names, grades and varieties here appear in the farmer app and buyer portal.`}
                    actions={
                        <Button
                            size="lg"
                            className="h-11 rounded-full px-5"
                            onClick={() => setEditing('new')}
                        >
                            <Plus className="size-4" /> Add crop
                        </Button>
                    }
                />

                <div className="flex flex-wrap gap-2">
                    {[null, ...categories].map((c) => (
                        <button
                            key={c ?? 'all'}
                            type="button"
                            onClick={() => setCategory(c)}
                            className={cn(
                                'rounded-full border px-3.5 py-1.5 text-sm',
                                category === c
                                    ? 'border-primary bg-ks-primary-subtle text-primary'
                                    : 'bg-card text-muted-foreground hover:text-foreground',
                            )}
                        >
                            {c ? label(c) + 's' : 'All'}
                            <span className="num ml-1.5 opacity-70">
                                {c
                                    ? crops.filter((x) => x.category === c)
                                          .length
                                    : crops.length}
                            </span>
                        </button>
                    ))}
                </div>

                <Panel>
                    <Table
                        head={[
                            'Crop',
                            'Local names',
                            'Grades',
                            'Varieties',
                            'In use',
                            'Status',
                            '',
                        ]}
                        empty={
                            shown.length === 0
                                ? 'No crops in this category yet.'
                                : undefined
                        }
                    >
                        {shown.map((c) => (
                            <tr
                                key={c.id}
                                className={cn(
                                    'border-b align-top last:border-0',
                                    !c.active && 'text-muted-foreground',
                                )}
                            >
                                <td className="px-5 py-4">
                                    <p className="font-medium">{c.name}</p>
                                    <p className="text-muted-foreground">
                                        {c.code} · {label(c.category)} · per{' '}
                                        {c.default_unit}
                                    </p>
                                </td>
                                <td className="px-5 py-4">
                                    <p>{c.names.mr || '—'}</p>
                                    <p className="text-muted-foreground">
                                        {c.names.hi || '—'} ·{' '}
                                        {c.names.bn || '—'}
                                    </p>
                                </td>
                                <td className="px-5 py-4">
                                    <div className="flex max-w-48 flex-wrap gap-1">
                                        {c.grades.length === 0 && '—'}
                                        {c.grades.map((g) => (
                                            <StatusPill key={g} tone="neutral">
                                                {g}
                                            </StatusPill>
                                        ))}
                                    </div>
                                </td>
                                <td className="px-5 py-4">
                                    <Varieties crop={c} />
                                </td>
                                <td className="px-5 py-4 whitespace-nowrap text-muted-foreground">
                                    <p>{fmt(c.usage.demands)} requirements</p>
                                    <p>{fmt(c.usage.forecasts)} forecasts</p>
                                    <p>{fmt(c.usage.prices)} prices</p>
                                </td>
                                <td className="px-5 py-4">
                                    <StatusPill
                                        status={
                                            c.active ? 'active' : 'inactive'
                                        }
                                    />
                                </td>
                                <td className="px-5 py-4 text-right">
                                    <Button
                                        variant="ghost"
                                        size="sm"
                                        onClick={() => setEditing(c)}
                                    >
                                        Edit
                                    </Button>
                                </td>
                            </tr>
                        ))}
                    </Table>
                </Panel>
            </Page>

            <Dialog
                open={editing !== null}
                onOpenChange={(o) => !o && setEditing(null)}
            >
                <DialogContent className="sm:max-w-xl">
                    {editing !== null && (
                        <CropForm
                            key={editing === 'new' ? 'new' : editing.id}
                            crop={editing === 'new' ? null : editing}
                            categories={categories}
                            onDone={() => setEditing(null)}
                        />
                    )}
                </DialogContent>
            </Dialog>
        </>
    );
}

function Varieties({ crop }: { crop: Crop }) {
    const [adding, setAdding] = useState(false);
    const form = useForm({ name: '' });

    return (
        <div className="space-y-1.5">
            <div className="flex max-w-64 flex-wrap gap-1">
                {crop.varieties.map((v) => (
                    <button
                        key={v.id}
                        type="button"
                        title={
                            v.active
                                ? 'Click to hide this variety'
                                : 'Click to show this variety again'
                        }
                        onClick={() =>
                            router.patch(
                                `/admin/catalogue/varieties/${v.id}`,
                                { active: !v.active },
                                {
                                    preserveScroll: true,
                                    onSuccess: () =>
                                        toast.success(
                                            `${v.name} ${v.active ? 'hidden' : 'shown'}`,
                                        ),
                                },
                            )
                        }
                        className={cn(
                            'rounded-full border px-2.5 py-0.5 text-xs',
                            v.active
                                ? 'bg-card'
                                : 'border-dashed text-muted-foreground line-through',
                        )}
                    >
                        {v.name}
                    </button>
                ))}
            </div>
            {adding ? (
                <form
                    onSubmit={(e) => {
                        e.preventDefault();
                        form.post(
                            `/admin/catalogue/crops/${crop.id}/varieties`,
                            {
                                preserveScroll: true,
                                onSuccess: () => {
                                    toast.success(
                                        `${form.data.name} added to ${crop.name}`,
                                    );
                                    form.reset();
                                    setAdding(false);
                                },
                            },
                        );
                    }}
                    className="flex gap-1"
                >
                    <input
                        autoFocus
                        value={form.data.name}
                        onChange={(e) => form.setData('name', e.target.value)}
                        placeholder="Variety name"
                        className={inputClass + ' h-8 w-36 text-xs'}
                    />
                    <Button
                        type="submit"
                        size="sm"
                        variant="outline"
                        className="h-8"
                        disabled={form.processing}
                    >
                        Add
                    </Button>
                    {form.errors.name && (
                        <span className="text-xs text-destructive">
                            {form.errors.name}
                        </span>
                    )}
                </form>
            ) : (
                <button
                    type="button"
                    className="text-xs text-primary"
                    onClick={() => setAdding(true)}
                >
                    + Add variety
                </button>
            )}
        </div>
    );
}

function CropForm({
    crop,
    categories,
    onDone,
}: {
    crop: Crop | null;
    categories: string[];
    onDone: () => void;
}) {
    const form = useForm({
        name: crop?.name ?? '',
        code: crop?.code ?? '',
        category: crop?.category ?? 'vegetable',
        scientific_name: crop?.scientific_name ?? '',
        default_unit: crop?.default_unit ?? 'kg',
        names: crop?.names ?? { mr: '', hi: '', bn: '' },
        grades: (crop?.grades ?? []).join(', '),
        active: crop?.active ?? true,
    });

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        form.transform((d) => ({
            ...d,
            grades: d.grades
                .split(',')
                .map((g) => g.trim())
                .filter(Boolean),
        }));
        const opts = {
            preserveScroll: true,
            onSuccess: () => (
                toast.success(
                    crop
                        ? `${form.data.name} saved`
                        : `${form.data.name} added`,
                ),
                onDone()
            ),
        };
        if (crop) form.put(`/admin/catalogue/crops/${crop.id}`, opts);
        else form.post('/admin/catalogue/crops', opts);
    };
    const e = form.errors as Record<string, string | undefined>;

    return (
        <form onSubmit={submit} className="space-y-4">
            <DialogHeader>
                <DialogTitle>
                    {crop ? `Edit ${crop.name}` : 'Add crop'}
                </DialogTitle>
            </DialogHeader>
            <div className="grid gap-4 sm:grid-cols-[1fr_120px]">
                <Field label="Name (English)" error={e.name}>
                    <input
                        value={form.data.name}
                        onChange={(ev) => form.setData('name', ev.target.value)}
                        className={inputClass}
                        required
                    />
                </Field>
                <Field label="Code" error={e.code}>
                    <input
                        value={form.data.code}
                        onChange={(ev) =>
                            form.setData('code', ev.target.value.toUpperCase())
                        }
                        maxLength={5}
                        className={inputClass + ' uppercase'}
                        placeholder="TOM"
                        required
                    />
                </Field>
            </div>
            <div className="grid gap-4 sm:grid-cols-3">
                <Field label="मराठी" error={e['names.mr']}>
                    <input
                        value={form.data.names.mr}
                        onChange={(ev) =>
                            form.setData('names', {
                                ...form.data.names,
                                mr: ev.target.value,
                            })
                        }
                        className={inputClass}
                    />
                </Field>
                <Field label="हिंदी" error={e['names.hi']}>
                    <input
                        value={form.data.names.hi}
                        onChange={(ev) =>
                            form.setData('names', {
                                ...form.data.names,
                                hi: ev.target.value,
                            })
                        }
                        className={inputClass}
                    />
                </Field>
                <Field label="বাংলা" error={e['names.bn']}>
                    <input
                        value={form.data.names.bn}
                        onChange={(ev) =>
                            form.setData('names', {
                                ...form.data.names,
                                bn: ev.target.value,
                            })
                        }
                        className={inputClass}
                    />
                </Field>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Category" error={e.category}>
                    <select
                        value={form.data.category}
                        onChange={(ev) =>
                            form.setData('category', ev.target.value)
                        }
                        className={inputClass}
                    >
                        {categories.map((c) => (
                            <option key={c} value={c}>
                                {label(c)}
                            </option>
                        ))}
                    </select>
                </Field>
                <Field label="Sold per" error={e.default_unit}>
                    <select
                        value={form.data.default_unit}
                        onChange={(ev) =>
                            form.setData('default_unit', ev.target.value)
                        }
                        className={inputClass}
                    >
                        {['kg', 'quintal', 'tonne', 'crate', 'dozen'].map(
                            (u) => (
                                <option key={u}>{u}</option>
                            ),
                        )}
                    </select>
                </Field>
            </div>
            <Field
                label="Grades"
                error={e.grades}
                hint="Separate with commas, e.g. A, B, mixed or 45 mm+, 35–45 mm"
            >
                <input
                    value={form.data.grades}
                    onChange={(ev) => form.setData('grades', ev.target.value)}
                    className={inputClass}
                />
            </Field>
            <Field label="Scientific name (optional)" error={e.scientific_name}>
                <input
                    value={form.data.scientific_name}
                    onChange={(ev) =>
                        form.setData('scientific_name', ev.target.value)
                    }
                    className={inputClass}
                />
            </Field>
            <label className="flex items-center gap-2 text-sm">
                <input
                    type="checkbox"
                    checked={form.data.active}
                    onChange={(ev) => form.setData('active', ev.target.checked)}
                    className="size-4 accent-primary"
                />
                Active — farmers and buyers can pick this crop
            </label>
            <DialogFooter>
                <Button type="button" variant="outline" onClick={onDone}>
                    Cancel
                </Button>
                <Button type="submit" disabled={form.processing}>
                    {crop ? 'Save' : 'Add crop'}
                </Button>
            </DialogFooter>
        </form>
    );
}
