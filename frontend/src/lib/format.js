const rupees = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 });
const whole = new Intl.NumberFormat('en-IN');
const stamp = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', hour12: true, timeZone: 'Asia/Kolkata' });
const day = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Kolkata' });

export const price = (value) => rupees.format(value);
export const number = (value) => whole.format(value ?? 0);
export const dateTime = (value) => stamp.format(new Date(value));
export const date = (value) => day.format(new Date(value));
/** Keeps "8 GB RAM" on one line. */
export const tidyName = (name) => name.replace(/(\d) (GB|TB)( RAM)?/g, (_, n, unit, ram) => `${n}\u00a0${unit}${ram ? '\u00a0RAM' : ''}`);
export const plural = (count, one, many = `${one}s`) => `${number(count)} ${count === 1 ? one : many}`;
