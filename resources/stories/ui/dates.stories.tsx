import type { Meta, StoryObj } from '@storybook/react-vite';
import { parseDate, Time } from '@internationalized/date';
import { Calendar } from '@/components/ui/calendar';
import { CalendarYearPicker } from '@/components/ui/calendar-year-picker';
import { DateField } from '@/components/ui/date-field';
import { DatePicker } from '@/components/ui/date-picker';
import { DateRangePicker } from '@/components/ui/date-range-picker';
import { Label } from '@/components/ui/label';
import { RangeCalendar } from '@/components/ui/range-calendar';
import { TimeField } from '@/components/ui/time-field';

const meta = { title: 'Primitivos/Data e hora' } satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

const date = parseDate('2026-11-06');
const interval = { start: date, end: date.add({ days: 7 }) };
function DayGrid() {
    return (
        <>
            <Calendar.Header>
                <CalendarYearPicker.Trigger>
                    <CalendarYearPicker.TriggerHeading />
                    <CalendarYearPicker.TriggerIndicator />
                </CalendarYearPicker.Trigger>
                <Calendar.NavButton slot="previous" />
                <Calendar.NavButton slot="next" />
            </Calendar.Header>
            <Calendar.Grid>
                <Calendar.GridHeader>{(day) => <Calendar.HeaderCell>{day}</Calendar.HeaderCell>}</Calendar.GridHeader>
                <Calendar.GridBody>{(day) => <Calendar.Cell date={day} />}</Calendar.GridBody>
            </Calendar.Grid>
            <CalendarYearPicker.Grid>
                <CalendarYearPicker.GridBody>
                    {({ year }) => <CalendarYearPicker.Cell year={year} />}
                </CalendarYearPicker.GridBody>
            </CalendarYearPicker.Grid>
        </>
    );
}
function IntervalGrid() {
    return (
        <>
            <RangeCalendar.Header>
                <RangeCalendar.Heading />
                <RangeCalendar.NavButton slot="previous" />
                <RangeCalendar.NavButton slot="next" />
            </RangeCalendar.Header>
            <RangeCalendar.Grid>
                <RangeCalendar.GridHeader>
                    {(day) => <RangeCalendar.HeaderCell>{day}</RangeCalendar.HeaderCell>}
                </RangeCalendar.GridHeader>
                <RangeCalendar.GridBody>{(day) => <RangeCalendar.Cell date={day} />}</RangeCalendar.GridBody>
            </RangeCalendar.Grid>
        </>
    );
}
export const Fields: Story = {
    name: 'DateField · TimeField',
    render: () => (
        <div className="flex flex-wrap gap-4">
            <DateField defaultValue={date}>
                <Label>Data de publicação</Label>
                <DateField.Group>
                    <DateField.Input className="text-base">
                        {(segment) => <DateField.Segment segment={segment} />}
                    </DateField.Input>
                </DateField.Group>
            </DateField>
            <TimeField defaultValue={new Time(14, 30)} hourCycle={24}>
                <Label>Horário</Label>
                <TimeField.Group>
                    <TimeField.Input className="text-base">
                        {(segment) => <TimeField.Segment segment={segment} />}
                    </TimeField.Input>
                </TimeField.Group>
            </TimeField>
        </div>
    ),
};
export const Single: Story = {
    name: 'Calendar · CalendarYearPicker',
    render: () => (
        <Calendar defaultValue={date} aria-label="Data de publicação">
            <DayGrid />
        </Calendar>
    ),
};
export const Range: Story = {
    name: 'RangeCalendar · Período',
    render: () => (
        <RangeCalendar defaultValue={interval} aria-label="Período do relatório">
            <IntervalGrid />
        </RangeCalendar>
    ),
};
export const Picker: Story = {
    name: 'DatePicker · Publicação',
    render: () => (
        <DatePicker className="w-full max-w-xs" defaultValue={date}>
            <Label>Data de publicação</Label>
            <DateField.Group fullWidth>
                <DateField.Input className="text-base">
                    {(segment) => <DateField.Segment segment={segment} />}
                </DateField.Input>
                <DateField.Suffix>
                    <DatePicker.Trigger>
                        <DatePicker.TriggerIndicator />
                    </DatePicker.Trigger>
                </DateField.Suffix>
            </DateField.Group>
            <DatePicker.Popover className="max-h-[75dvh] overflow-y-auto">
                <Calendar aria-label="Data de publicação">
                    <DayGrid />
                </Calendar>
            </DatePicker.Popover>
        </DatePicker>
    ),
};
export const RangePicker: Story = {
    name: 'DateRangePicker · Relatório',
    render: () => (
        <DateRangePicker className="w-full max-w-sm" defaultValue={interval}>
            <Label>Período do relatório</Label>
            <DateField.Group fullWidth>
                <DateField.Input slot="start" className="text-base">
                    {(segment) => <DateField.Segment segment={segment} />}
                </DateField.Input>
                <DateRangePicker.RangeSeparator />
                <DateField.Input slot="end" className="text-base">
                    {(segment) => <DateField.Segment segment={segment} />}
                </DateField.Input>
                <DateField.Suffix>
                    <DateRangePicker.Trigger>
                        <DateRangePicker.TriggerIndicator />
                    </DateRangePicker.Trigger>
                </DateField.Suffix>
            </DateField.Group>
            <DateRangePicker.Popover className="max-h-[75dvh] overflow-y-auto">
                <RangeCalendar aria-label="Período do relatório">
                    <IntervalGrid />
                </RangeCalendar>
            </DateRangePicker.Popover>
        </DateRangePicker>
    ),
};
