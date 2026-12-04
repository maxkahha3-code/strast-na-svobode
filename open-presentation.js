function upgradePresentation(html) {
  if (!html.includes("  let touchStart;")) return html;

  const media = "\n  @media (pointer: coarse) and (hover: none) {\n    .js :is(.masthead, .story) { touch-action: pan-y pinch-zoom }\n    .controls .step { touch-action: manipulation }\n  }\n  @media (pointer: coarse) and (hover: none) and (max-width: 760px),\n         (pointer: coarse) and (hover: none) and (max-height: 520px) {\n    .controls .arrow { display: none }\n    .controls {\n      padding-top: 0;\n      padding-bottom: max(4px, env(safe-area-inset-bottom));\n      margin-top: 3px;\n    }\n    .step span { font-size: 11px }\n  }\n  @media (pointer: coarse) and (hover: none) and (max-width: 760px) and (orientation: portrait) {\n    .stage { height: clamp(255px, 58svh, 625px) }\n    .story { padding-top: clamp(175px, calc(51svh - 47px), 550px) }\n  }\n";
  const swipe = "  deck.addEventListener('pointerdown', (event) => {\n    if (event.pointerType !== 'touch') return;\n    const step = event.target.closest('button[data-go]');\n    if (!event.isPrimary || (!step && event.target.closest('button, a'))) {\n      swipe = null;\n      return;\n    }\n    swipe = {id: event.pointerId, x: event.clientX, y: event.clientY, step};\n  });\n  deck.addEventListener('pointercancel', (event) => {\n    if (swipe?.id === event.pointerId) swipe = null;\n  });\n  deck.addEventListener('pointerup', (event) => {\n    if (swipe?.id !== event.pointerId) return;\n    const dx = event.clientX - swipe.x;\n    const dy = event.clientY - swipe.y;\n    const step = swipe.step;\n    swipe = null;\n    if (step) {\n      if (Math.hypot(dx, dy) < 10) show(Number(step.dataset.go));\n      return;\n    }\n    if (Math.abs(dx) >= 38 && Math.abs(dx) > 1.35 * Math.abs(dy)) {\n      show(current + Math.sign(-dx));\n    }\n  });";
  return html
    .replace("  @media (prefers-reduced-motion: reduce)", media + "  @media (prefers-reduced-motion: reduce)")
    .replace("  let touchStart;", "  let swipe;")
    .replace(/  deck\.addEventListener\('touchstart',[\s\S]*?(?=\n\n  document\.querySelector\('\.camera'\))/, swipe);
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
