// Choose once per load. Attaching a mouse must not rebuild GPU resources.
export const handheld = globalThis.matchMedia?.('(pointer: coarse)').matches ?? false
