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
    document.write(new TextDecoder().decode(html));
    document.close();
  } catch {
    status.textContent = 'Презентация не загрузилась. Откройте полную ссылку ещё раз в браузере.';
  }
})();
