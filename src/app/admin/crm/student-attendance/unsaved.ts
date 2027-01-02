/** Set by the day's form while it has marks that are not saved, so the filters above it can ask before leaving. */
let dirty = false;
export const setUnsaved = (v: boolean) => { dirty = v; };
export const mayLeave = () => !dirty || confirm('Leave without saving this day?');
