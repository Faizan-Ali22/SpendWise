// Dates in SpendWise are local days. Pin a time zone so tests mean the same thing on every computer.
declare const process: { env: Record<string, string | undefined> }
process.env.TZ = 'Asia/Karachi'
