import type { Meta, StoryObj } from '@storybook/react-vite';
import { ChevronDown } from 'lucide-react';
import { useState } from 'react';

import { Autocomplete, useFilter } from '@/components/ui/autocomplete';
import { Button } from '@/components/ui/button';
import { ComboBox } from '@/components/ui/combo-box';
import { Dropdown } from '@/components/ui/dropdown';
import { EmptyState } from '@/components/ui/empty-state';
import { ErrorMessage } from '@/components/ui/error-message';
import { Header } from '@/components/ui/header';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ListBox, type Selection } from '@/components/ui/list-box';
import { ListBoxItem } from '@/components/ui/list-box-item';
import { ListBoxSection } from '@/components/ui/list-box-section';
import { Menu } from '@/components/ui/menu';
import { MenuItem } from '@/components/ui/menu-item';
import { MenuSection } from '@/components/ui/menu-section';
import { SearchField } from '@/components/ui/search-field';
import { Select } from '@/components/ui/select';
import { Tag } from '@/components/ui/tag';
import { TagGroup } from '@/components/ui/tag-group';

const meta = { title: 'Primitivos/Seleção' } satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

const groups = {
    'Minhas equipes': ['Produto', 'Criação'],
    'Outras equipes': ['Administração', 'Engenharia', 'Operações', 'Suporte'],
};
const teams = Object.values(groups).flat();
const options = teams.map((team) => (
    <ListBox.Item key={team} id={team} textValue={team}>
        {team}
        <ListBox.ItemIndicator />
    </ListBox.Item>
));
export const Single: Story = {
    name: 'Select · Equipe',
    render: () => (
        <Select className="w-full max-w-xs" placeholder="Escolha a equipe">
            <Label>Equipe</Label>
            <Select.Trigger>
                <Select.Value />
                <Select.Indicator />
            </Select.Trigger>
            <Select.Popover className="max-h-[50dvh] overflow-y-auto">
                <ListBox>{options}</ListBox>
            </Select.Popover>
        </Select>
    ),
};
export const Suggestions: Story = {
    name: 'ComboBox · Sugestões',
    render: () => (
        <ComboBox className="w-full max-w-xs">
            <Label>Encaminhar para</Label>
            <ComboBox.InputGroup>
                <Input placeholder="Digite uma equipe" className="min-w-0 text-base" />
                <ComboBox.Trigger />
            </ComboBox.InputGroup>
            <ComboBox.Popover className="max-h-[50dvh] overflow-y-auto">
                <ListBox>{options}</ListBox>
            </ComboBox.Popover>
        </ComboBox>
    ),
};
export const Filter: Story = {
    name: 'Autocomplete · EmptyState',
    render: function TeamSearch() {
        const { contains } = useFilter({ sensitivity: 'base' });
        return (
            <Autocomplete className="w-full max-w-xs" placeholder="Selecione uma equipe">
                <Label>Responsável</Label>
                <Autocomplete.Trigger>
                    <Autocomplete.Value />
                    <Autocomplete.ClearButton aria-label="Limpar seleção" />
                    <Autocomplete.Indicator />
                </Autocomplete.Trigger>
                <Autocomplete.Popover className="max-h-[50dvh] overflow-y-auto">
                    <Autocomplete.Filter filter={contains}>
                        <SearchField autoFocus aria-label="Filtrar equipes">
                            <SearchField.Group>
                                <SearchField.SearchIcon />
                                <SearchField.Input placeholder="Filtrar equipes" className="min-w-0 text-base" />
                                <SearchField.ClearButton />
                            </SearchField.Group>
                        </SearchField>
                        <ListBox renderEmptyState={() => <EmptyState>Equipe não encontrada</EmptyState>}>
                            {options}
                        </ListBox>
                    </Autocomplete.Filter>
                </Autocomplete.Popover>
            </Autocomplete>
        );
    },
};
export const List: Story = {
    name: 'ListBox · Seleção múltipla',
    render: () => (
        <ListBox
            aria-label="Equipes do projeto"
            className="max-w-sm rounded-lg bg-surface p-2"
            selectionMode="multiple"
            defaultSelectedKeys={groups['Minhas equipes']}
        >
            {Object.entries(groups).map(([category, items]) => (
                <ListBoxSection key={category}>
                    <Header>{category}</Header>
                    {items.map((team) => (
                        <ListBoxItem key={team} id={team} textValue={team}>
                            {team}
                            <ListBox.ItemIndicator />
                        </ListBoxItem>
                    ))}
                </ListBoxSection>
            ))}
        </ListBox>
    ),
};
export const Tags: Story = {
    name: 'TagGroup · Tag e ErrorMessage',
    render: function TeamTags() {
        const [selection, setSelection] = useState<Selection>(new Set());
        return (
            <TagGroup selectedKeys={selection} selectionMode="multiple" onSelectionChange={setSelection}>
                <Label>Equipes convidadas</Label>
                <TagGroup.List className="flex flex-wrap gap-2">
                    {teams.map((team) => (
                        <Tag key={team} id={team}>
                            {team}
                        </Tag>
                    ))}
                </TagGroup.List>
                <div className="min-h-6" aria-live="polite">
                    <ErrorMessage>
                        {selection !== 'all' && selection.size === 0 && 'Escolha pelo menos uma equipe.'}
                    </ErrorMessage>
                </div>
            </TagGroup>
        );
    },
};
export const Sorting: Story = {
    name: 'Dropdown · Menu',
    render: function SortingMenu() {
        const [order, setOrder] = useState('Mais recentes');
        return (
            <Dropdown>
                <Button variant="secondary" aria-label={'Ordenar por ' + order}>
                    {order}
                    <ChevronDown />
                </Button>
                <Dropdown.Popover className="max-h-[50dvh] overflow-y-auto">
                    <Menu aria-label="Ordenação" onAction={(key) => setOrder(String(key))}>
                        <MenuSection>
                            <Header>Ordenar por</Header>
                            {['Mais recentes', 'Mais antigos', 'Nome'].map((label) => (
                                <MenuItem key={label} id={label} textValue={label}>
                                    <Label>{label}</Label>
                                </MenuItem>
                            ))}
                        </MenuSection>
                    </Menu>
                </Dropdown.Popover>
            </Dropdown>
        );
    },
};
