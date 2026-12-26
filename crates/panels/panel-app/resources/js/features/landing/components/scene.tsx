import { LayoutGrid, Lock, Mail, Pause, Play, RotateCcw } from 'lucide-react';
import { useEffect, useRef, useState, type CSSProperties, type FocusEvent, type ReactNode } from 'react';
import { HeartMark } from '@/components/heart-mark';
import { Button } from '@/components/ui/button';
import { Chip } from '@/components/ui/chip';
import { Button as PlainButton } from '@/components/ui/headless';
import { Typography } from '@/components/ui/typography';
import { ConsentDetails, consentText } from '../../../components/consent-details';
import { IdentityAvatar } from '../../../components/identity-avatar';
import { apps, member, received, story, type Step } from '../demonstration';
import { PassCard } from './pass-card';
import './scene.css';

const refusal = 'Você recusou. O app não recebeu nenhum dado da conta.';

const signUpFields = [
    { label: 'Nome', value: member.name },
    { label: 'E-mail', value: member.email },
    { label: 'Senha', value: '••••••••••••' },
];

const onlyIdentifier = { name: null, email: null };

const indexOf = (step: Step) => story.findIndex((frame) => frame.step === step);

function Panel({ active, className = '', children }: { active: boolean; className?: string; children: ReactNode }) {
    return (
        <div inert={!active} data-active={active} className={'scene-panel min-w-0 ' + className}>
            {children}
        </div>
    );
}

function AppRow({ name, children }: { name: string; children: ReactNode }) {
    return (
        <div className="flex min-w-0 items-center gap-3">
            <LayoutGrid aria-hidden="true" className="size-9 shrink-0 rounded-lg bg-accent/10 p-2 text-accent" />
            <div className="min-w-0 flex-1">
                <Typography.Paragraph weight="semibold" size="sm" truncate title={name}>
                    {name}
                </Typography.Paragraph>
                {children}
            </div>
        </div>
    );
}

function Landing({ children }: { children: string }) {
    return (
        <div className="scene-landing flex items-center">
            <Typography.Paragraph size="sm" weight="semibold">
                {children}
            </Typography.Paragraph>
        </div>
    );
}

export function Scene() {
    const [current, setCurrent] = useState(0);
    const [playing, setPlaying] = useState(true);
    const [visible, setVisible] = useState(false);
    const [started, setStarted] = useState(false);
    const [refused, setRefused] = useState(false);
    const root = useRef<HTMLElement>(null);
    const continuesByKeyboard = useRef(false);

    const { step, caption, seconds } = story[current];
    const ended = current === story.length - 1 && !playing;

    useEffect(() => {
        const observer = new IntersectionObserver(
            ([entry]) => {
                setVisible(entry.isIntersecting);
                if (entry.isIntersecting) setStarted(true);
            },
            { threshold: 0.5 },
        );
        if (root.current) observer.observe(root.current);
        return () => observer.disconnect();
    }, []);

    // The pressed control leaves the scene, so keyboard users continue at the next one.
    useEffect(() => {
        if (!continuesByKeyboard.current) return;
        continuesByKeyboard.current = false;
        root.current?.querySelector<HTMLElement>(`[data-focus-on~="${step}"]`)?.focus({ preventScroll: true });
    }, [step]);

    function show(index: number) {
        setRefused(false);
        setCurrent(index);
    }

    function press(next: Step) {
        continuesByKeyboard.current = !playing;
        show(indexOf(next));
    }

    function refuse() {
        press(step === 'consent' ? 'login' : 'returned');
        setPlaying(false);
        setRefused(true);
    }

    function finishFrame() {
        if (current === story.length - 1) setPlaying(false);
        else show(current + 1);
    }

    function pauseForKeyboard(event: FocusEvent) {
        if (event.target.matches(':focus-visible')) setPlaying(false);
    }

    function togglePlayback() {
        if (ended) show(0);
        setPlaying(!playing);
    }

    const { main, other } = apps;
    const app = step === 'second-consent' || step === 'linked' ? other : main;
    const asking = step === 'consent' || step === 'second-consent';
    const consent = consentText(app.name, onlyIdentifier);
    const PlaybackIcon = ended ? RotateCcw : playing ? Pause : Play;

    return (
        <section
            ref={root}
            aria-label="Demonstração do login com He4rt ID"
            data-step={step}
            data-started={started}
            data-running={playing && visible}
            style={{ '--frame-duration': `${seconds}s` } as CSSProperties}
            data-testid="scene"
            className="scene mx-auto w-full max-w-lg min-w-0 md:max-w-none"
        >
            <div className="scene-stage relative grid min-w-0 pt-16" onFocus={pauseForKeyboard}>
                <div className="scene-window flex min-w-0 flex-col overflow-hidden rounded-2xl border border-border bg-surface">
                    <div className="flex min-h-16 items-center scene-header border-b border-border ps-5">
                        <AppRow name={app.name}>
                            <Typography.Paragraph size="xs" color="muted" truncate>
                                {app.host}
                            </Typography.Paragraph>
                        </AppRow>
                    </div>
                    <div className="grid min-w-0 flex-1 p-5">
                        <Panel active={step === 'before' || step === 'login'} className="scene-entry relative">
                            <span className="sr-only">
                                {step === 'before' && 'O app pede nome, e-mail, senha e confirmação por e-mail.'}
                            </span>
                            <div aria-hidden="true" className="grid gap-4">
                                {signUpFields.map(({ label, value }) => (
                                    <div key={label} className="scene-field">
                                        <Typography.Paragraph size="xs" color="muted">
                                            {label}
                                        </Typography.Paragraph>
                                        <div className="mt-1 flex h-11 items-center rounded-lg border border-border bg-background px-3 text-sm">
                                            <span className="scene-typed">{value}</span>
                                        </div>
                                    </div>
                                ))}
                                <div className="scene-field scene-confirmation flex min-h-9 items-center gap-2 text-sm text-muted">
                                    <Mail className="size-4 shrink-0" /> <span>Confirme seu e-mail para continuar</span>
                                </div>
                            </div>
                            <div
                                inert={step !== 'login'}
                                className="scene-login absolute inset-0 grid place-content-center justify-items-center gap-4"
                            >
                                <Typography.Paragraph className="text-center">
                                    Entre para participar
                                </Typography.Paragraph>
                                <Button
                                    size="lg"
                                    className="scene-pressed min-h-12"
                                    data-focus-on="login"
                                    onPress={() => press('consent')}
                                >
                                    <HeartMark className="h-4 w-5 fill-current" /> Entrar com He4rt ID
                                </Button>
                            </div>
                        </Panel>
                        <Panel active={step === 'arrived' || step === 'returned'} className="grid content-start gap-4">
                            <Landing>O app recebeu este identificador</Landing>
                            <Typography.Code
                                data-testid="received"
                                className="block bg-background p-3 text-xs leading-relaxed whitespace-pre-wrap wrap-anywhere"
                            >
                                {JSON.stringify(received, null, 2)}
                            </Typography.Code>
                            <div className="grid min-w-0">
                                <Panel active={step === 'arrived'}>
                                    <Typography.Paragraph size="sm" color="muted">
                                        Como a gente chama você por aqui?
                                    </Typography.Paragraph>
                                    <div className="mt-1 flex h-10 items-center rounded-lg border border-border bg-background px-3">
                                        <span className="scene-typed">{member.nickname}</span>
                                    </div>
                                </Panel>
                                <Panel active={step === 'returned'} className="flex items-center gap-3">
                                    <span className="grid size-11 shrink-0 place-items-center rounded-full bg-accent/10 font-semibold text-accent">
                                        <IdentityAvatar avatar={null} name={member.nickname} />
                                    </span>
                                    <div className="min-w-0">
                                        <Typography.Paragraph weight="semibold">
                                            Oi de novo, {member.nickname}.
                                        </Typography.Paragraph>
                                        <Typography.Paragraph size="sm" color="muted">
                                            Seus 3 votos continuam aqui.
                                        </Typography.Paragraph>
                                    </div>
                                </Panel>
                            </div>
                        </Panel>
                        <Panel active={step === 'linked'} className="grid content-start gap-4">
                            <Landing>A mesma pessoa nos dois apps</Landing>
                            {[main, other].map(({ name }, index) => (
                                <div key={index === 0 ? 'main' : 'other'} className="rounded-lg bg-background p-4">
                                    <AppRow name={name}>
                                        <Typography.Code
                                            data-testid="shared-identifier"
                                            className="block bg-transparent p-0 text-xs wrap-anywhere text-accent"
                                        >
                                            {received.sub}
                                        </Typography.Code>
                                    </AppRow>
                                </div>
                            ))}
                        </Panel>
                    </div>
                </div>

                <Panel
                    active={asking}
                    className="scene-consent flex flex-col justify-center rounded-2xl border border-accent/40 bg-surface p-5"
                >
                    <div className="mb-3 flex items-center gap-2 font-semibold">
                        <HeartMark className="h-5 w-6" /> He4rt ID
                    </div>
                    <Typography.Paragraph
                        weight="semibold"
                        tabIndex={-1}
                        data-focus-on="consent second-consent"
                        className="text-lg wrap-anywhere outline-none"
                    >
                        {consent.title}
                    </Typography.Paragraph>
                    <Typography.Paragraph size="sm" color="muted" className="mt-1 mb-4 text-pretty">
                        {consent.description}
                    </Typography.Paragraph>
                    <ConsentDetails email={member.email} destination={app.host} shared={onlyIdentifier} />
                    <div className="flex flex-wrap-reverse gap-2">
                        <Button variant="secondary" className="min-h-11 grow" onPress={refuse}>
                            Recusar
                        </Button>
                        <Button
                            className="scene-pressed min-h-11 grow"
                            onPress={() => press(step === 'consent' ? 'arrived' : 'linked')}
                        >
                            Permitir acesso
                        </Button>
                    </div>
                </Panel>

                <div aria-hidden="true" className="scene-pass pointer-events-none absolute inset-0">
                    <PassCard className="scene-pass-card absolute" />
                </div>
                <Chip size="sm" className="scene-kept pointer-events-none absolute">
                    <Lock aria-hidden="true" className="size-3" /> Nome e e-mail ficam no ID
                </Chip>
            </div>

            <Typography.Paragraph
                size="sm"
                aria-live={playing ? 'off' : 'polite'}
                className="mt-4 min-h-10.5 text-pretty"
            >
                {refused ? refusal : caption}
            </Typography.Paragraph>
            <div role="group" aria-label="Quadros da demonstração" className="my-2 flex min-w-0 items-center gap-1.5">
                <Button
                    isIconOnly
                    variant="ghost"
                    className="scene-playback -ms-2 size-11 shrink-0"
                    aria-label={ended ? 'Ver de novo' : playing ? 'Pausar' : 'Continuar'}
                    onPress={togglePlayback}
                >
                    <PlaybackIcon aria-hidden="true" className="size-4" />
                </Button>
                {story.map((frame, index) => (
                    <PlainButton
                        key={frame.step}
                        aria-label={`Quadro ${index + 1} de ${story.length}: ${frame.label}`}
                        aria-current={index === current ? 'step' : undefined}
                        data-focus-on={index === current && !asking && step !== 'login' ? step : undefined}
                        onPress={() => show(index)}
                        className="scene-segment flex h-11 min-w-0 flex-1 cursor-pointer items-center rounded-sm focus-visible:outline-2 focus-visible:outline-focus"
                    >
                        <span className="h-1 w-full overflow-hidden rounded-full bg-foreground/20">
                            <span
                                data-fill={index < current ? 'done' : index === current ? 'current' : 'next'}
                                className="scene-fill block h-full rounded-full bg-accent"
                                onAnimationEnd={finishFrame}
                            />
                        </span>
                    </PlainButton>
                ))}
            </div>
            <Typography.Paragraph size="xs" color="muted">
                Demonstração com pessoa e apps fictícios.
            </Typography.Paragraph>
        </section>
    );
}
