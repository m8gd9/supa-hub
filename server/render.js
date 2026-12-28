import {readFileSync} from 'node:fs';

const catalog = JSON.parse(readFileSync(new URL('./catalog.json',import.meta.url)));
const esc = s => s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
function row([path,name,group,description,color,icon,keywords]) {
  const host = new URL('https://' + path).hostname;
  const paths = {game:'M6 8h12a4 4 0 0 1 4 4v3a3 3 0 0 1-5.2 2L15 15H9l-1.8 2A3 3 0 0 1 2 15v-3a4 4 0 0 1 4-4ZM8 10.5v3M6.5 12h3M15.2 11.3l1.4 1.4M16.6 11.3l-1.4 1.4',tools:'M14 6a5 5 0 0 0-6 6L3 17a2.8 2.8 0 0 0 4 4l5-5a6 6 0 0 0 7-8l-4 4-3-3 4-4Z',music:'M9 18V6l12-3v12M9 18a3.5 3 0 1 1-7 0 3.5 3 0 1 1 7 0M21 15a3.5 3 0 1 1-7 0 3.5 3 0 1 1 7 0'};
  paths.id='M16 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0M4 21a8 7 0 0 1 16 0';
  const glyph = Object.hasOwn(paths,icon)
    ? `<svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="${paths[icon]}"/></svg>`
    : icon === 'watch'
    ? '<svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="5"/><path d="M10 8.5 15.5 12 10 15.5Z" fill="currentColor"/></svg>'
    : `<span class="material-symbols-rounded">${esc(icon)}</span>`;
  return `<div class="service" data-host="${esc(host)}" data-group="${esc(group)}" data-keys="${esc(keywords)}">
      <a class="proj-item" href="https://${esc(path)}" target="_blank" rel="noopener">
        <div class="proj-icon ${esc(color)}" aria-hidden="true">${glyph}</div>
        <div class="proj-body">
          <div class="proj-name"><span class="name">${esc(name)}</span><span class="health" hidden></span></div>
          <div class="proj-desc">${esc(description)}</div>
          <div class="domain">${esc(host)}</div>
        </div>
        <span class="material-symbols-rounded ext-arr" aria-hidden="true">arrow_outward</span>
      </a>
      <button type="button" class="pin" hidden aria-pressed="false" aria-label="Закрепить: ${esc(name)}">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" aria-hidden="true"><path d="M6 4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v17l-6-4-6 4z"/></svg>
      </button>
    </div>`;
}
export function render(template) {
  return template.replace('<!-- catalog -->', catalog.map(row).join('\n'));
}
