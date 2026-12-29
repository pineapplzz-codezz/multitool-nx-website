const API = 'https://api.github.com/repos/pineapplzz-codezz/multitool-nx/releases?per_page=100';
const $ = id => document.getElementById(id);

document.querySelector('.h').textContent = '-'.repeat(200);
document.querySelectorAll('.v').forEach(el => { el.textContent = '|\n'.repeat(100); });

const title = r => r.name || r.tag_name;
// version number from the tag or title, else from the file names
const number = r => (`${r.tag_name} ${r.name || ''} ${r.assets.map(a => a.name).join(' ')}`.match(/\d+(\.\d+)+/) || [r.tag_name])[0];

function element(tag, text, props) {
  const el = document.createElement(tag);
  el.textContent = text;
  return Object.assign(el, props);
}

function show(releases, latest, selected) {
  $('list').replaceChildren(...releases.map(r => {
    const mark = r === latest ? ' (Latest)' : r.prerelease ? ' (Pre-release)' : '';
    const button = element('button', '', { type: 'button', onclick: () => {
      show(releases, latest, r);
      $('list').querySelector('[aria-current="true"]').focus();
    } });
    button.setAttribute('aria-current', r === selected);
    button.append(element('span', r === selected ? '>' : ' '), element('span', title(r) + mark));
    const li = element('li', '');
    li.append(button);
    return li;
  }));

  // body_html is rendered and sanitized by GitHub
  if (selected.body_html) $('notes').innerHTML = selected.body_html;
  else $('notes').textContent = 'No release notes.';
  $('notes').scrollTop = 0;

  $('files').replaceChildren(...(selected.assets.length ? selected.assets.map(a => {
    const li = element('li', '');
    li.append(element('a', a.name, { href: a.browser_download_url }));
    return li;
  }) : [element('li', 'No files.')]));
}

async function load() {
  try {
    const res = await fetch(API, { headers: { Accept: 'application/vnd.github.full+json' } });
    if (!res.ok) {
      const limited = (res.status === 403 || res.status === 429) && res.headers.get('x-ratelimit-remaining') === '0';
      throw new Error(limited ? 'GitHub API limit reached. Try again later.' : `GitHub API error ${res.status}.`);
    }
    const releases = (await res.json()).filter(r => !r.draft);
    const latest = releases.filter(r => !r.prerelease)
      .sort((a, b) => b.published_at.localeCompare(a.published_at))[0];
    $('stable').textContent = latest ? number(latest) : '-';
    if (!releases.length) {
      $('list').replaceChildren(element('li', 'No releases yet.'));
      $('notes').textContent = '';
      return;
    }
    show(releases, latest, latest || releases[0]);
  } catch (err) {
    const text = err instanceof TypeError ? 'Cannot reach GitHub.' : err.message;
    $('stable').textContent = '-';
    $('list').replaceChildren(element('li', 'Error'));
    $('notes').textContent = text;
  }
}
load();
