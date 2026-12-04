function upgradePresentation(html) {
  const phoneControls = `
  @media (pointer: coarse) and (hover: none) and (max-width: 760px),
         (pointer: coarse) and (hover: none) and (max-height: 520px) {
    .controls {
      gap: 7px;
      padding: 0 10px max(4px, env(safe-area-inset-bottom));
      margin-top: 3px;
    }
    html.js { overscroll-behavior-x: none }
    .js :is(.masthead, .story) { touch-action: pan-y pinch-zoom }
    .controls button { touch-action: manipulation }
  }
  @media (pointer: coarse) and (hover: none) and (max-width: 760px) and (orientation: portrait) {
    .stage { height: clamp(255px, 58svh, 625px) }
    .story { padding-top: clamp(175px, calc(51svh - 47px), 550px) }
  }
`;
  return html
    .replace(/\n  @media \(pointer: coarse\)[\s\S]*?(?=  @media \(prefers-reduced-motion: reduce\))/, '')
    .replace('  @media (prefers-reduced-motion: reduce)', phoneControls + '  @media (prefers-reduced-motion: reduce)')
    .replace(/^  let (?:touchStart|swipe);\r?\n/m, '')
    .replace(/  deck\.addEventListener\('(?:touchstart|pointerdown)',[\s\S]*?(?=  document\.querySelector\('\.camera'\))/, '');
}

(async () => {
  const status = document.querySelector('#status');
  const fragment = location.hash.slice(1);
  if (!/^[A-Za-z0-9_-]{43}$/.test(fragment)) {
    status.textContent = 'Откройте полную ссылку, которую вам прислали.';
    return;
  }

  try {
    const rawKey = Uint8Array.from(atob(fragment.replaceAll('-', '+').replaceAll('_', '/') + '='), (char) => char.charCodeAt(0));
    const key = await crypto.subtle.importKey('raw', rawKey, 'AES-GCM', false, ['decrypt']);
    const response = await fetch('presentation.bin');
    if (!response.ok) throw new Error('Presentation unavailable');
    const data = new Uint8Array(await response.arrayBuffer());
    const html = await crypto.subtle.decrypt({name: 'AES-GCM', iv: data.subarray(0, 12)}, key, data.subarray(12));
    document.open();
    document.write(upgradePresentation(new TextDecoder().decode(html)));
    document.close();
  } catch {
    status.textContent = 'Презентация не загрузилась. Откройте полную ссылку ещё раз в браузере.';
  }
})();
