import type { Meta, StoryObj } from '@storybook/react-vite';
import { CircleHelp, Mail, ShieldCheck } from 'lucide-react';
import { useState } from 'react';
import { expect, waitFor, within } from 'storybook/test';
import { AlertDialog } from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { Drawer } from '@/components/ui/drawer';
import { Modal } from '@/components/ui/modal';
import { Popover } from '@/components/ui/popover';
import { Sheet } from '@/components/ui/sheet';
import { Switch } from '@/components/ui/switch';
import { Toast, toast } from '@/components/ui/toast';
import { Tooltip } from '@/components/ui/tooltip';
import { Typography } from '@/components/ui/typography';

const meta = { title: 'Primitivos/Sobreposições' } satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

export const Confirm: Story = {
    name: 'AlertDialog · Revogar convite',
    render: function ConfirmInvitation() {
        const [revoked, setRevoked] = useState(false);
        if (revoked)
            return (
                <div className="flex items-center gap-4">
                    <Button variant="secondary" onPress={() => setRevoked(false)}>
                        Restaurar convite
                    </Button>
                    <Typography.Paragraph>
                        <output>Convite revogado.</output>
                    </Typography.Paragraph>
                </div>
            );
        return (
            <AlertDialog>
                <Button variant="danger">Revogar convite</Button>
                <AlertDialog.Backdrop>
                    <AlertDialog.Container>
                        <AlertDialog.Dialog className="max-h-[90dvh] max-w-sm">
                            <AlertDialog.Header>
                                <AlertDialog.Icon status="danger" />
                                <AlertDialog.Heading>Revogar convite?</AlertDialog.Heading>
                            </AlertDialog.Header>
                            <AlertDialog.Body className="overflow-y-auto">
                                <Typography.Paragraph>
                                    O link enviado para Lia Martins vai perder a validade.
                                </Typography.Paragraph>
                            </AlertDialog.Body>
                            <AlertDialog.Footer>
                                <Button slot="close" variant="tertiary">
                                    Cancelar
                                </Button>
                                <Button slot="close" variant="danger" onPress={() => setRevoked(true)}>
                                    Revogar
                                </Button>
                            </AlertDialog.Footer>
                        </AlertDialog.Dialog>
                    </AlertDialog.Container>
                </AlertDialog.Backdrop>
            </AlertDialog>
        );
    },
};
export const Security: Story = {
    name: 'Modal · Segurança',
    render: () => (
        <Modal>
            <Button>Ver detalhes de segurança</Button>
            <Modal.Backdrop>
                <Modal.Container>
                    <Modal.Dialog className="max-h-[90dvh] max-w-sm">
                        <Modal.CloseTrigger aria-label="Fechar" />
                        <Modal.Header>
                            <Modal.Icon>
                                <ShieldCheck />
                            </Modal.Icon>
                            <Modal.Heading>Conta protegida</Modal.Heading>
                        </Modal.Header>
                        <Modal.Body className="overflow-y-auto">
                            <Typography.Paragraph>
                                A verificação em duas etapas está ativa. Ao entrar em um novo dispositivo, informe o
                                código do aplicativo autenticador.
                            </Typography.Paragraph>
                        </Modal.Body>
                        <Modal.Footer>
                            <Button slot="close">Entendi</Button>
                        </Modal.Footer>
                    </Modal.Dialog>
                </Modal.Container>
            </Modal.Backdrop>
        </Modal>
    ),
    play: async ({ canvas, userEvent, canvasElement }) => {
        const page = within(canvasElement.ownerDocument.body);
        const trigger = canvas.getByRole('button', { name: 'Ver detalhes de segurança' });
        await userEvent.click(trigger);
        await waitFor(() => expect(page.getByRole('dialog')).toBeVisible());
        await userEvent.keyboard('{Escape}');
        await waitFor(() => expect(page.queryByRole('dialog')).toBeNull());
    },
};
export const Preferences: Story = {
    name: 'Drawer · Preferências',
    render: function PreferencesPanel() {
        const [active, setActive] = useState(true);
        return (
            <Drawer>
                <Button variant="secondary">Notificações por e-mail</Button>
                <Drawer.Backdrop>
                    <Drawer.Content placement="right">
                        <Drawer.Dialog className="max-h-dvh">
                            <Drawer.Header>
                                <Drawer.Heading>Notificações</Drawer.Heading>
                            </Drawer.Header>
                            <Drawer.Body className="overflow-y-auto">
                                <Switch isSelected={active} onChange={setActive}>
                                    <Switch.Content>
                                        <Switch.Control>
                                            <Switch.Thumb />
                                        </Switch.Control>
                                        Resumo semanal
                                    </Switch.Content>
                                </Switch>
                                <Typography.Paragraph size="sm" color="muted" className="mt-2">
                                    Receba as novidades da equipe toda segunda-feira.
                                </Typography.Paragraph>
                            </Drawer.Body>
                            <Drawer.Footer>
                                <Button slot="close">Concluir</Button>
                            </Drawer.Footer>
                        </Drawer.Dialog>
                    </Drawer.Content>
                </Drawer.Backdrop>
            </Drawer>
        );
    },
};
export const Details: Story = {
    name: 'Popover · Permissões',
    render: () => (
        <Popover>
            <Button variant="outline">
                <CircleHelp />O que um editor pode fazer?
            </Button>
            <Popover.Content className="max-h-[70dvh] max-w-64 overflow-y-auto">
                <Popover.Dialog>
                    <Popover.Heading>Perfil de editor</Popover.Heading>
                    <Typography.Paragraph size="sm" color="muted" className="mt-2">
                        Pode criar e editar publicações. Só administradores gerenciam acessos.
                    </Typography.Paragraph>
                </Popover.Dialog>
            </Popover.Content>
        </Popover>
    ),
};
export const Sharing: Story = {
    name: 'Sheet · Compartilhamento',
    render: function ShareOptions() {
        const [access, setAccess] = useState('Equipe');
        return (
            <Sheet>
                <Sheet.Trigger>
                    <Button variant="secondary">Acesso · {access}</Button>
                </Sheet.Trigger>
                <Sheet.Backdrop>
                    <Sheet.Content className="mx-auto max-h-[90dvh] max-w-md">
                        <Sheet.Dialog>
                            <Sheet.Handle />
                            <Sheet.CloseTrigger aria-label="Fechar" />
                            <Sheet.Header>
                                <Sheet.Heading>Quem pode ver o relatório?</Sheet.Heading>
                            </Sheet.Header>
                            <Sheet.Body className="grid gap-2 overflow-y-auto">
                                {['Somente eu', 'Equipe', 'Qualquer pessoa com o link'].map((label) => (
                                    <Sheet.Close key={label}>
                                        <Button
                                            variant={access === label ? 'primary' : 'tertiary'}
                                            onPress={() => setAccess(label)}
                                        >
                                            {label}
                                        </Button>
                                    </Sheet.Close>
                                ))}
                            </Sheet.Body>
                        </Sheet.Dialog>
                    </Sheet.Content>
                </Sheet.Backdrop>
            </Sheet>
        );
    },
};
export const Messages: Story = {
    name: 'Toast · Feedback temporário',
    render: () => (
        <div className="flex flex-wrap gap-3">
            <Toast.Provider />
            <Button
                onPress={() => toast.success('Convite enviado', { description: 'Lia tem sete dias para aceitar.' })}
            >
                Sucesso
            </Button>
            <Button variant="secondary" onPress={() => toast.warning('Convite prestes a expirar')}>
                Aviso
            </Button>
            <Button variant="danger-soft" onPress={() => toast.danger('Não foi possível enviar o convite')}>
                Erro
            </Button>
        </div>
    ),
};
export const Hint: Story = {
    name: 'Tooltip · Ação com ícone',
    render: () => (
        <Tooltip delay={150}>
            <Button
                isIconOnly
                aria-label="Reenviar convite"
                variant="secondary"
                onPress={() => toast.success('Convite reenviado')}
            >
                <Mail />
            </Button>
            <Tooltip.Content>Reenviar convite</Tooltip.Content>
        </Tooltip>
    ),
    decorators: [
        (Story) => (
            <>
                <Toast.Provider />
                <Story />
            </>
        ),
    ],
};
