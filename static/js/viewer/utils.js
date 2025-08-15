export function hashString(s) {
  let h = 0;
  for (let i = 0; i < s.length; i++) {
    h = ((h<<5)-h) + s.charCodeAt(i);
    h |= 0;
  }
  return Math.abs(h);
}

export function escapeHtml(str) {
  return (str || '').replace(/[&<>"']/g, (m) => (
    {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]
  ));
}
