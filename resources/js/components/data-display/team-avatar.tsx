import { Avatar } from '@/components/ui/avatar';

export const teamColors = {
    blue: 'Azul',
    violet: 'Violeta',
    rose: 'Rosa',
    orange: 'Laranja',
    green: 'Verde',
    teal: 'Turquesa',
};

export function TeamAvatar({ team }: { team: { name: string; color: string } }) {
    const initials = team.name
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map((word) => Array.from(word)[0])
        .join('')
        .toLocaleUpperCase('pt-BR');
    return (
        <Avatar aria-hidden="true" className="size-9 shrink-0 rounded-xl">
            <Avatar.Fallback data-team-color={team.color} className="team-color text-sm font-semibold">
                {initials || 'E'}
            </Avatar.Fallback>
        </Avatar>
    );
}
