import { router } from '@inertiajs/react';
import { ChevronDown, ExternalLink, LogOut, ShieldUser } from 'lucide-react';
import { useState } from 'react';
import { Avatar } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Dropdown } from '@/components/ui/dropdown';
import { Typography } from '@/components/ui/typography';
import type { Account } from '../lib/types';
import { panelUrls } from '../lib/urls';
import { IdentityAvatar } from './identity-avatar';

export function UserMenu({ account }: { account: Account }) {
    const [pending, setPending] = useState(false);

    function logout() {
        router.post(
            panelUrls.logout(),
            {},
            {
                onStart: () => setPending(true),
                onSuccess: () => router.flushAll(),
                onFinish: () => setPending(false),
            },
        );
    }

    return (
        <Dropdown>
            <Button variant="ghost" isDisabled={pending} className="min-h-11 min-w-0 gap-2 rounded-xl px-1.5">
                <span className="sr-only">Menu da conta, </span>
                <Avatar aria-hidden="true" color="accent" className="size-8 shrink-0">
                    <Avatar.Fallback>
                        <IdentityAvatar avatar={account.avatar} name={account.name} />
                    </Avatar.Fallback>
                </Avatar>
                <span className="sr-only sm:not-sr-only sm:max-w-36 sm:truncate sm:text-sm" title={account.name}>
                    {account.name}
                </span>
                <ChevronDown aria-hidden="true" className="size-4 shrink-0 text-muted" />
            </Button>
            <Dropdown.Popover placement="bottom end" className="w-64 max-w-[calc(100vw-2rem)]">
                <div className="min-w-0 border-b border-border px-4 py-3">
                    <Typography.Paragraph size="sm" weight="semibold" truncate title={account.name}>
                        {account.name}
                    </Typography.Paragraph>
                    {account.email !== account.name && (
                        <Typography.Paragraph size="xs" color="muted" truncate title={account.email}>
                            {account.email}
                        </Typography.Paragraph>
                    )}
                </div>
                <Dropdown.Menu aria-label="Conta">
                    {account.canAdmin && (
                        <Dropdown.Item
                            id="admin"
                            href={panelUrls.identityAdmin()}
                            textValue="Admin"
                            className="min-h-11 gap-2"
                        >
                            <ShieldUser aria-hidden="true" className="size-4" />
                            <span className="flex-1">Admin</span>
                            <ExternalLink aria-hidden="true" className="size-4 text-muted" />
                        </Dropdown.Item>
                    )}
                    <Dropdown.Item id="logout" textValue="Sair" className="min-h-11 gap-2" onAction={logout}>
                        <LogOut aria-hidden="true" className="size-4" /> Sair
                    </Dropdown.Item>
                </Dropdown.Menu>
            </Dropdown.Popover>
        </Dropdown>
    );
}
