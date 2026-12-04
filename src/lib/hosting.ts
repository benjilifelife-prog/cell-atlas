/**
 * Whether the atlas is running under its own dev server. Two things need that server: the
 * tutor, which keeps the API key there, and the review screen's button, which writes to
 * the data files. A built copy on a web host has neither.
 */
export const hasLocalServer = import.meta.env.DEV
