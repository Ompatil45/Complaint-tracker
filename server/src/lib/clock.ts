export const currentTime = () => new Date();

export const overdueCutoff = (now: Date) => new Date(now.getTime() - 48 * 60 * 60 * 1000);
