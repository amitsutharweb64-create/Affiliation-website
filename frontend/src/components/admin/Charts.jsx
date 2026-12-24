'use client';
import { useReducedMotion } from 'framer-motion';
import { Bar, BarChart, CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { number } from '@/lib/format';

const short = (day) => new Date(`${day}T00:00:00`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
const axis = { stroke: 'var(--color-line)', tick: { fill: 'var(--color-muted)', fontSize: 14 }, tickLine: false };
const box = { contentStyle: { borderRadius: 8, border: '1px solid var(--color-line)', fontFamily: 'inherit' }, labelFormatter: short, formatter: (v) => number(v) };

/** Store clicks per day. Stacked, so the full height is the day's total. */
export function ClicksChart({ series }) {
  const still = useReducedMotion();
  return <div className="h-72"><ResponsiveContainer width="100%" height="100%"><BarChart data={series} margin={{ left: -22, right: 4, top: 6 }}><CartesianGrid vertical={false} stroke="var(--color-line)" /><XAxis dataKey="day" tickFormatter={short} minTickGap={28} {...axis} /><YAxis allowDecimals={false} {...axis} axisLine={false} /><Tooltip {...box} cursor={{ fill: 'var(--color-mist)' }} /><Legend iconType="square" wrapperStyle={{ paddingTop: 8 }} formatter={(v) => <span style={{ color: 'var(--color-ink)' }}>{v}</span>} /><Bar isAnimationActive={!still} dataKey="amazon" name="Amazon" stackId="a" fill="var(--color-marigold)" /><Bar isAnimationActive={!still} dataKey="flipkart" name="Flipkart" stackId="a" fill="var(--color-leaf)" radius={[3, 3, 0, 0]} /></BarChart></ResponsiveContainer></div>;
}
export function ViewsChart({ series }) {
  const still = useReducedMotion();
  return <div className="h-60"><ResponsiveContainer width="100%" height="100%"><LineChart data={series} margin={{ left: -22, right: 8, top: 6 }}><CartesianGrid vertical={false} stroke="var(--color-line)" /><XAxis dataKey="day" tickFormatter={short} minTickGap={28} {...axis} /><YAxis allowDecimals={false} {...axis} axisLine={false} /><Tooltip {...box} /><Line isAnimationActive={!still} dataKey="views" name="Product views" type="monotone" stroke="var(--color-leaf)" strokeWidth={2.5} dot={false} activeDot={{ r: 5 }} /></LineChart></ResponsiveContainer></div>;
}
