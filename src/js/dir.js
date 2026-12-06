// Reading direction of the UI. layout.html sets <html dir="rtl"> for right-to-left languages
// (Roundcube itself only sets lang); everything that positions by coordinates asks here.
export const isRtl = () => document.documentElement.dir === 'rtl';
