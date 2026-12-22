import { Cat, CodeXml, Heart, Rocket } from 'lucide-react';
import type { Account } from '../lib/types';

const icons = { heart: Heart, code: CodeXml, rocket: Rocket, cat: Cat };

export function IdentityAvatar({ avatar, name }: Pick<Account, 'name' | 'avatar'>) {
    if (!avatar || !Object.hasOwn(icons, avatar)) return Array.from(name)[0]?.toUpperCase();
    const Icon = icons[avatar];
    return <Icon aria-hidden="true" className="size-5" />;
}
