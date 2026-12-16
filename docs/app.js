const tiers = { SS: ['인생 맛집', '오래 기억에 남을 한 접시'], S: ['추천합니다', '취향이 맞는다면 꼭 한 번'], A: ['맛있어요', '즐겁게 플레이했습니다'], B: ['먹을만해요', '나름의 재미가 있어요'], C: ['취향 타요', '입맛 맞는 사람만 드세요'], D: ['맛없어요', '아쉬움이 많이 남았어요'], F: ['절대 먹지 마세요', '제가 대신 먹었습니다…'] };
const tierOrder = Object.keys(tiers);
const scoreLabels = { fun: '재미', quality: '완성도', stream: '방송각', value: '가격값' };
const app = document.querySelector('main');
const tooltip = document.querySelector('#tooltip');
const esc = value => String(value ?? '').replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
const safeUrl = value => { try { const url = new URL(value); return url.protocol === 'https:' ? url.href : ''; } catch { return ''; } };
const image = (game, className = '', eager = false) => game.image ? `<img class="${className}" src="${esc(safeUrl(game.image))}" alt="" loading="${eager ? 'eager' : 'lazy'}" referrerpolicy="no-referrer">` : `<span class="image-fallback ${className}">${esc(game.title.slice(0, 1))}</span>`;
const badge = tier => `<span class="tier-badge" data-tier="${esc(tier)}">${esc(tier || '미배치')}</span>`;
const reviewOf = game => game.reviews[0];
const isVideo = game => game.recordType === 'video';
const gameBadge = game => isVideo(game) ? '<span class="video-badge">영상 기록</span>' : badge(game.tier);
const score = review => review.score === null ? '—' : Number(review.score).toFixed(1);
const date = raw => raw ? raw.replaceAll('-', '.') : '날짜 미기록';
const gameHref = game => `#game/${encodeURIComponent(game.id)}`;
const recommend = review => review.recommend.includes('비추천') ? '비추천' : review.recommend.includes('추천') ? '추천' : '미기록';
const time = raw => /^\d+(\.\d+)?$/.test(raw) ? `${raw}시간` : raw || '미기록';
let data;
let profile = { name: "포포", description: "똥겜 대신 먹어주는 여자", avatar: "./assets/logo.png", stationUrl: "https://www.sooplive.com/station/sunza1122" };
let filter = { q: '', tier: '', genre: '', recommend: '', type: '', sort: 'latest' };
let listReturn = '#games';
let toastTimer;

function card(game, { compact = false } = {}) {
  const review = reviewOf(game);
  if (compact) return `<a class="tier-game" href="${gameHref(game)}" data-game="${esc(game.id)}" aria-label="${esc(game.title)} 상세 리뷰">${image(game)}<span>${esc(game.title)}</span><b>${score(review)}</b></a>`;
  return `<article class="game-card"><a href="${gameHref(game)}" aria-label="${esc(game.title)} 상세 리뷰"><div class="card-art">${image(game)}${gameBadge(game)}${isVideo(game) ? '' : `<span class="card-score">${score(review)}<small> / 10</small></span>`}</div><div class="card-body"><div class="card-meta">${esc(game.genres.slice(0, 2).join(' · ') || '장르 미기록')}<span>${date(review.date)}</span></div><h3>${esc(game.title)}</h3><p class="card-quote">${esc(review.oneLine || game.tagline || '플레이 기록을 확인해보세요.')}</p><div class="card-bottom">${isVideo(game) ? `<span class="video-note">평가 없이 영상으로 남겼어요</span>` : `<span class="recommend ${recommend(review) === '비추천' ? 'negative' : ''}">${recommend(review)}</span><span>${esc(time(review.playTime))}</span>`}<span class="card-read">${game.videos?.length ? '다시보기' : '리뷰 보기'}</span></div></div></a></article>`;
}
function setNav(page) {
  document.querySelectorAll('[data-nav]').forEach(link => {
    if (link.dataset.nav === page) link.setAttribute('aria-current', 'page'); else link.removeAttribute('aria-current');
  });
}
function heading(kicker, title, description) { return `<div class="page-heading"><span class="eyebrow">${kicker}</span><h1>${title}</h1><p>${description}</p></div>`; }
function renderTier() {
  const games = data.games;
  const recent = games.slice(0, 3);
  const reviewedCount = games.filter(game => game.reviews.some(review => review.body)).length;
  const hero = games[0];
  app.innerHTML = `<section class="hero"><div class="hero-copy"><div class="eyebrow"><span class="pink-line"></span>POPO'S GAME ARCHIVE</div><h1>게임은 제가 먹고,<br><em>선택은 여러분이.</em></h1><p>직접 해보고, 솔직하게 남겼습니다.<br>인생 맛집부터 수상한 한 접시까지. 포포의 게임 기록.</p><div class="hero-actions"><a class="button primary" href="#games">내 취향의 게임 찾기</a><a class="text-link" href="#tier-list">티어표 둘러보기</a></div><div class="hero-stats"><div><b>${games.length}<span>개</span></b><small>플레이한 게임</small></div><div><b>${reviewedCount}<span>개</span></b><small>직접 쓴 리뷰</small></div><div><b>${games.filter(game => ['SS', 'S'].includes(game.tier)).length}<span>개</span></b><small>S 이상 추천작</small></div></div></div><div class="hero-feature latest-feature"><a class="creator-profile" href="${esc(safeUrl(profile.stationUrl))}" target="_blank" rel="noopener noreferrer" aria-label="포포 SOOP 방송국 열기"><span class="creator-avatar-frame"><img class="creator-avatar" src="${esc(profile.avatar)}" alt="${esc(profile.name)} 프로필" width="216" height="216"></span><div><span class="eyebrow">PLAYED BY POPO</span><strong>${esc(profile.name)}</strong><p>${esc(profile.description)}</p></div><span class="creator-signature">포포 방송국<span>SOOP에서 만나기</span></span></a><a class="latest-game-link" href="${gameHref(hero)}"><div class="feature-image">${image(hero, '', true)}<span class="feature-pick">가장 최근에 플레이했어요</span></div><div class="feature-copy">${gameBadge(hero)}<div><small>${date(reviewOf(hero).date)}${reviewOf(hero).episode ? ` · EP.${esc(reviewOf(hero).episode)}` : ''}</small><h2>${esc(hero.title)}</h2><p>${reviewOf(hero).oneLine ? `“${esc(reviewOf(hero).oneLine)}”` : '다시보기로 남긴 플레이 기록'}</p></div>${isVideo(hero) ? '<span class="video-badge">평가 없음</span>' : `<strong>${score(reviewOf(hero))}<small>/ 10</small></strong>`}</div></a></div></section>
  <section id="tier-list" class="tier-section"><div class="section-heading"><div><span class="eyebrow">THE TIER LIST</span><h2>한눈에 보는 포포의 입맛</h2><p>게임을 누르면 평점과 전체 리뷰를 볼 수 있어요.</p></div><span class="small-note">티어는 포포의 주관적인 평가입니다.</span></div><div class="tier-board">${tierOrder.map(tier => {
    const entries = games.filter(game => game.tier === tier);
    return `<div class="tier-row" data-tier="${tier}"><a class="tier-label" href="#games?tier=${tier}" aria-label="${tier} 등급 게임 모두 보기"><strong>${tier}</strong><span>${tiers[tier][0]}<small>${entries.length} GAMES</small></span></a><div class="tier-content">${entries.length ? entries.map(game => card(game, { compact: true })).join('') : '<span class="tier-empty">아직 이 등급의 게임은 없어요.</span>'}</div></div>`;
  }).join('')}</div><div class="tier-foot"><span>티어는 현재 기준, 평점은 리뷰 작성 당시의 4개 항목 평균입니다.</span><a href="#about">평가 기준 보기</a></div></section>
  <section class="recent-section"><div class="section-heading"><div><span class="eyebrow">FRESH FROM THE STREAM</span><h2>가장 최근에 먹어봤어요</h2></div><a class="text-link" href="#games">모든 게임 보기</a></div><div class="game-grid">${recent.map(game => card(game)).join('')}</div></section>`;
}
function filterValues() {
  const q = filter.q.normalize('NFKC').toLocaleLowerCase().replace(/\s+/g, ' ').trim();
  return data.games.filter(game => (!q || `${game.title} ${game.tagline} ${game.genres.join(' ')} ${reviewOf(game).oneLine}`.normalize('NFKC').toLocaleLowerCase().includes(q)) && (!filter.type || game.recordType === filter.type) && (!filter.tier || game.tier === filter.tier) && (!filter.genre || game.genres.includes(filter.genre)) && (!filter.recommend || recommend(reviewOf(game)) === filter.recommend)).sort((a, b) => {
    if (filter.sort === 'score') return (reviewOf(b).score ?? -1) - (reviewOf(a).score ?? -1);
    if (filter.sort === 'title') return a.title.localeCompare(b.title, 'ko');
    if (filter.sort === 'tier') return (tierOrder.indexOf(a.tier) < 0 ? 99 : tierOrder.indexOf(a.tier)) - (tierOrder.indexOf(b.tier) < 0 ? 99 : tierOrder.indexOf(b.tier));
    return reviewOf(b).date.localeCompare(reviewOf(a).date);
  });
}
function renderResults() {
  const games = filterValues();
  document.querySelector('#result-count').textContent = games.length;
  document.querySelector('#game-results').innerHTML = games.length ? games.map(game => card(game)).join('') : `<div class="empty-state"><b>아직 맞는 게임이 없네요.</b><p>검색어나 필터를 바꿔 다른 한 접시를 찾아보세요.</p><button class="button secondary" data-reset>필터 초기화</button></div>`;
  const params = new URLSearchParams(Object.entries(filter).filter(([key, value]) => value && !(key === 'sort' && value === 'latest')));
  listReturn = '#games' + (params.size ? `?${params}` : '');
  history.replaceState(null, '', listReturn);
}
function renderGames(params) {
  filter = { q: params.get('q') || '', tier: params.get('tier') || '', genre: params.get('genre') || '', recommend: params.get('recommend') || '', type: params.get('type') || '', sort: params.get('sort') || 'latest' };
  const genres = [...new Set(data.games.flatMap(game => game.genres))].sort((a, b) => a.localeCompare(b, 'ko'));
  app.innerHTML = `${heading('FIND YOUR NEXT GAME', '오늘은 어떤 게임이 당기세요?', '포포가 직접 플레이한 게임 중에서 내 취향의 한 접시를 찾아보세요.')}<section class="library"><div class="search-box"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/></svg><input id="search" type="search" aria-label="게임 검색" placeholder="게임 이름, 장르, 한줄평으로 검색" value="${esc(filter.q)}"><kbd>/</kbd></div><div class="filter-row"><div class="tier-filters" role="group" aria-label="티어 필터"><button data-tier-filter="" class="${!filter.tier ? 'selected' : ''}" aria-pressed="${!filter.tier}">전체</button>${tierOrder.map(tier => `<button data-tier-filter="${tier}" data-tier="${tier}" class="${filter.tier === tier ? 'selected' : ''}" aria-pressed="${filter.tier === tier}">${tier}</button>`).join('')}</div><div class="select-filters"><label><span class="sr-only">기록 종류</span><select id="type"><option value="">모든 기록</option value="review" ${filter.type === 'review' ? 'selected' : ''}>평가 리뷰</option><option value="video" ${filter.type === 'video' ? 'selected' : ''}>영상 기록</option></select></label><label><span class="sr-only">장르</span><select id="genre"><option value="">모든 장르</option>${genres.map(genre => `<option ${filter.genre === genre ? 'selected' : ''} value="${esc(genre)}">${esc(genre)}</option>`).join('')}</select></label><label><span class="sr-only">추천 여부</span><select id="recommend"><option value="">추천 여부</option><option ${filter.recommend === '추천' ? 'selected' : ''}>추천</option><option ${filter.recommend === '비추천' ? 'selected' : ''}>비추천</option></select></label><button class="reset-button" data-reset>초기화</button></div></div><div class="results-heading"><p>총 <b id="result-count">0</b>개의 게임</p><label><span class="sr-only">정렬</span><select id="sort">${[['latest', '최신 플레이순'], ['score', '평점 높은순'], ['tier', '티어 높은순'], ['title', '이름순']].map(([key, title]) => `<option value="${key}" ${filter.sort === key ? 'selected' : ''}>${title}</option>`).join('')}</select></label></div><div class="game-grid" id="game-results" aria-live="polite"></div></section>`;
  renderResults();
}
function videoSection(game) {
  const videos = game.videos || [];
  return `<section class="vod-section"><div class="review-heading"><span class="eyebrow">WATCH THE PLAYTHROUGH</span><span>${videos.length ? `${videos.length}개 영상` : '다시보기'}</span></div><h2>포포의 다시보기</h2>${videos.length ? `<div class="vod-links">${videos.map((video, index) => {
    const url = safeUrl(video.url);
    if (!url) return '';
    const host = new URL(url).hostname;
    const platform = /(^|\.)(youtube\.com|youtu\.be)$/.test(host) ? 'YouTube' : /sooplive\.co\.kr|afreecatv\.com/.test(host) ? 'SOOP' : /twitch\.tv/.test(host) ? 'Twitch' : /naver\.com/.test(host) ? '치지직' : host;
    return `<a class="vod-link" href="${esc(url)}" target="_blank" rel="noopener noreferrer"><span class="play-icon" aria-hidden="true">▶</span><span><small>${esc(platform)} · 다시보기 ${index + 1}</small><strong>${esc(video.title || '플레이 다시보기')}</strong></span><b>영상 보기</b></a>`;
  }).join('')}</div>` : '<p class="vod-empty">아직 등록된 다시보기 링크가 없습니다.</p>'}</section>`;
}
function tierUpdateNotice(game) {
  const original = reviewOf(game).tier;
  if (!tierOrder.includes(original) || !tierOrder.includes(game.tier) || original === game.tier) return '';
  const promoted = tierOrder.indexOf(game.tier) < tierOrder.indexOf(original);
  return `<aside class="tier-update-note"><div><span class="tier-update-label">${promoted ? '리뷰 작성 후 승급' : '리뷰 작성 후 티어 조정'}</span><strong>${badge(original)}<span>에서</span>${badge(game.tier)}<span>${promoted ? '로 승급했어요' : '로 변경했어요'}</span></strong></div><p>현재 티어는 <b>${game.tier}</b>입니다. 아래 평점과 리뷰 본문은 <b>${original} 등급으로 평가했던 당시 기록</b>을 그대로 남겼어요.</p></aside>`;
}
function reviewBlock(review, index) {
  return `<article class="review-article"><div class="review-heading"><span class="eyebrow">${index ? 'PREVIOUS PLAYTHROUGH' : 'POPO’S REVIEW'}</span><span>${date(review.date)} · EP.${esc(review.episode || '—')}</span></div><h2>${esc(review.oneLine || '포포의 플레이 리뷰')}</h2>${tierOrder.includes(review.tier) ? `<div class="review-original-tier"><span>리뷰 작성 당시</span>${badge(review.tier)}<span>${tiers[review.tier][0]}</span></div>` : ''}<div class="review-text">${review.body ? review.body.split(/\n\s*\n/).map(paragraph => `<p>${esc(paragraph).replaceAll('\n', '<br>')}</p>`).join('') : '<p class="muted">아직 작성된 본문 리뷰가 없습니다. 평점과 한줄평으로 만나보세요.</p>'}</div>${index ? `<div class="previous-summary">${badge(review.tier)}<span>평점 ${score(review)} / 10</span><span>${esc(time(review.playTime))}</span></div>` : ''}</article>`;
}
function renderDetail(id) {
  const game = data.games.find(game => game.id === id);
  if (!game) { app.innerHTML = `${heading('GAME NOT FOUND', '게임 기록을 찾지 못했어요.', '주소를 확인하거나 전체 게임에서 다시 찾아주세요.')}<a class="button primary" href="#games">전체 게임 보기</a>`; return; }
  const review = reviewOf(game);
  document.title = `${game.title} · 포포의 리뷰 | 똥겜녀 아카이브`;
  const related = data.games.filter(other => other.id !== game.id && (other.tier === game.tier || other.genres.some(genre => game.genres.includes(genre)))).slice(0, 3);
  app.innerHTML = `<div class="detail-top"><a class="text-link" href="${esc(listReturn)}">전체 게임으로</a><button class="button small secondary" data-share>이 게임 공유하기</button></div><section class="detail-hero"><div class="detail-art">${image(game, '', true)}</div><div class="detail-intro"><div class="detail-kicker">${gameBadge(game)}<span>${esc(game.genres.join(' · '))}</span></div><h1>${esc(game.title)}</h1><p>${esc(game.tagline)}</p><div class="detail-byline"><span>포포의 직접 플레이</span><span>${date(review.date)}</span>${review.episode ? `<span>EP.${esc(review.episode)}</span>` : ''}</div>${game.steamUrl ? `<a class="button primary" href="${esc(game.steamUrl)}" target="_blank" rel="noopener noreferrer">Steam에서 보기</a>` : ''}</div></section><div class="detail-columns"><div class="review-column">${tierUpdateNotice(game)}${videoSection(game)}${isVideo(game) ? '<section class="video-only-note"><span class="eyebrow">BEFORE THE TIER LIST</span><h2>평점 대신, 플레이 영상으로.</h2><p>똥겜녀 평가 이전에 플레이한 게임입니다. 별도의 평점이나 티어 없이 다시보기 영상으로 기록을 남겼어요.</p></section>' : reviewBlock(review, 0)}${game.reviews.length > 1 ? `<section class="previous-reviews"><h2>이전 플레이 기록 <span>${game.reviews.length - 1}</span></h2>${game.reviews.slice(1).map((item, index) => `<details><summary>${date(item.date)} · EP.${esc(item.episode)} · ${score(item)} / 10</summary>${reviewBlock(item, index + 1)}</details>`).join('')}</section>` : ''}<section class="game-about"><h2>어떤 게임인가요?</h2><div class="summary-text">${game.summary.split(/\n\s*\n/).filter(Boolean).map(text => `<p>${esc(text).replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')}</p>`).join('') || '<p class="muted">등록된 게임 소개가 없습니다.</p>'}</div>${game.media.length > 1 ? `<div class="screenshots">${game.media.slice(1, 4).map(url => `<a href="${esc(safeUrl(url))}" target="_blank" rel="noopener noreferrer" aria-label="스크린샷 크게 보기"><img src="${esc(safeUrl(url))}" alt="${esc(game.title)} 스크린샷" loading="lazy" referrerpolicy="no-referrer"></a>`).join('')}</div>` : ''}</section></div><aside class="rating-panel"><span class="eyebrow">REVIEW SCORE</span><div class="total-score"><strong>${score(review)}</strong><span>/ 10</span></div><p>리뷰 작성 당시 · 4개 항목 평균</p><div class="score-bars">${Object.entries(scoreLabels).map(([key, title]) => `<div><span>${title}</span><div class="score-track"><i style="width:${review.scores ? review.scores[key] * 10 : 0}%"></i></div><b>${review.scores ? review.scores[key].toFixed(1) : '—'}</b></div>`).join('')}</div><dl class="detail-meta"><div><dt>현재 티어</dt><dd>${badge(game.tier)} ${game.tier ? tiers[game.tier][0] : '미배치'}</dd></div>${tierOrder.includes(review.tier) ? `<div><dt>리뷰 작성 당시</dt><dd>${badge(review.tier)} ${tiers[review.tier][0]}</dd></div>` : ''}<div><dt>포포의 판단</dt><dd class="recommend ${recommend(review) === '비추천' ? 'negative' : ''}">${recommend(review)}</dd></div><div><dt>플레이 시간</dt><dd>${esc(time(review.playTime))}</dd></div><div><dt>플레이 방식</dt><dd>${esc(game.players || '미기록')}</dd></div><div><dt>Steam 평가</dt><dd>${esc(game.steamRating || '미기록')}</dd></div><div><dt>기록 당시 가격</dt><dd>${esc(game.price || '미기록')}</dd></div><div><dt>출시일</dt><dd>${esc(game.releaseDate || '미기록')}</dd></div></dl><small>평점·추천·플레이 시간은 리뷰 작성 당시 기록입니다. 현재 티어는 이후 조정될 수 있습니다. Steam 평가는 기록 당시의 정보입니다.</small></aside></div>${related.length ? `<section class="related-section"><div class="section-heading"><div><span class="eyebrow">ANOTHER BITE</span><h2>이 게임도 살펴보세요</h2></div></div><div class="game-grid">${related.map(game => card(game)).join('')}</div></section>` : ''}`;
  if (isVideo(game)) document.querySelector('.rating-panel').outerHTML = `<aside class="rating-panel video-info-panel"><span class="eyebrow">VIDEO ARCHIVE</span><h2>영상으로 남긴 기록</h2><p>이 게임에는 별도의 평점과 티어가 없습니다.</p><dl class="detail-meta"><div><dt>플레이 날짜</dt><dd>${date(review.date)}</dd></div><div><dt>다시보기</dt><dd>${game.videos?.length || 0}개 영상</dd></div><div><dt>장르</dt><dd>${esc(game.genres.join(' · ') || '미기록')}</dd></div></dl><small>평가를 진행한 게임의 점수와 구분해 표시합니다.</small></aside>`;
}
function renderAbout() {
  app.innerHTML = `${heading('ABOUT THE ARCHIVE', '게임은 제가 대신 먹어드립니다.', '직접 해본 게임의 재미도, 아쉬움도 솔직하게 남기는 곳.')}<section class="about-layout"><div class="about-copy"><img src="./assets/logo.png" alt="똥겜녀 로고"><h2>안녕하세요, 똥겜녀 포포입니다.</h2><p>방송에서 직접 플레이한 게임들을 모았습니다. 무엇을 할지 고민될 때, 내 취향에 맞는 게임을 고를 수 있도록 평점과 리뷰를 함께 남깁니다.</p><p>티어는 점수로 자동 계산하지 않습니다. 포포가 직접 느낀 재미와 전체 경험을 바탕으로 정한 주관적인 평가입니다. 점수가 같아도 티어는 다를 수 있어요.</p><div class="about-note">평가 없이 영상만 남은 게임은 전체 게임에서 ‘영상 기록’으로 구분됩니다. 게임 이미지 아래의 숫자는 포포의 평점입니다. Steam 사용자 평가와는 구분해서 봐주세요.</div></div><div class="criteria"><h2>네 가지를 보고 평가해요</h2>${[['재미', '실제로 플레이하는 동안 재미있었는가?'], ['완성도', '구성과 조작, 진행이 잘 만들어졌는가?'], ['방송각', '방송에서 시청자와 함께 즐기기 좋은가?'], ['가격값', '가격만큼의 경험과 만족을 주는가?']].map(([title, body]) => `<div><h3>${title}<small>10점 만점</small></h3><p>${body}</p></div>`).join('')}</div></section><section class="tier-guide"><h2>티어별 의미</h2>${tierOrder.map(tier => `<div>${badge(tier)}<b>${tiers[tier][0]}</b><span>${tiers[tier][1]}</span></div>`).join('')}</section>`;
}
function route() {
  hideTooltip();
  const [path, search = ''] = location.hash.slice(1).split('?');
  if (path === 'content') { app.focus(); return; }
  if (path === 'tier-list') { if (!document.querySelector('#tier-list')) renderTier(); document.querySelector('#tier-list').scrollIntoView({ behavior: 'smooth' }); setNav('tier'); return; }
  document.title = '똥겜녀 아카이브 · 포포의 게임 티어표와 리뷰';
  if (path.startsWith('game/')) { let id; try { id = decodeURIComponent(path.slice(5)); } catch { id = ''; } renderDetail(id); setNav('games'); }
  else if (path === 'games') { renderGames(new URLSearchParams(search)); setNav('games'); }
  else if (path === 'about') { renderAbout(); setNav('about'); }
  else { renderTier(); setNav('tier'); }
  window.scrollTo({ top: 0 });
}
function hideTooltip() { tooltip.hidden = true; document.querySelectorAll('[aria-describedby="tooltip"]').forEach(el => el.removeAttribute('aria-describedby')); }
function showTooltip(target) {
  const game = data.games.find(game => game.id === target.dataset.game);
  if (!game) return;
  const review = reviewOf(game);
  tooltip.innerHTML = `<div class="tooltip-title">${badge(game.tier)}<strong>${esc(game.title)}</strong></div><div class="tooltip-score">리뷰 작성 당시 평점 <b>${score(review)} <small>/ 10</small></b></div><p>“${esc(review.oneLine || game.tagline)}”</p><div class="tooltip-meta"><span>${esc(time(review.playTime))}</span><span>${recommend(review)}</span></div>${review.tier && game.tier !== review.tier ? `<div class="tooltip-tier-change">작성 당시 ${esc(review.tier)} · 현재 ${esc(game.tier || '미배치')}</div>` : ''}<small>클릭해서 전체 리뷰 보기</small>`;
  tooltip.hidden = false;
  target.setAttribute('aria-describedby', 'tooltip');
  const rect = target.getBoundingClientRect();
  const width = tooltip.offsetWidth, height = tooltip.offsetHeight;
  tooltip.style.left = `${Math.max(12, Math.min(rect.left, innerWidth - width - 12))}px`;
  tooltip.style.top = `${rect.top > height + 16 ? rect.top - height - 10 : Math.max(12, Math.min(rect.bottom + 10, innerHeight - height - 12))}px`;
}
function toast(message) { const node = document.querySelector('#toast'); node.textContent = message; node.classList.add('visible'); clearTimeout(toastTimer); toastTimer = setTimeout(() => node.classList.remove('visible'), 2600); }
document.addEventListener('click', async event => {
  const tierButton = event.target.closest('[data-tier-filter]');
  if (tierButton) { filter.tier = tierButton.dataset.tierFilter; document.querySelectorAll('[data-tier-filter]').forEach(button => { const selected = button === tierButton; button.classList.toggle('selected', selected); button.setAttribute('aria-pressed', selected); }); renderResults(); }
  if (event.target.closest('[data-reset]')) { location.hash = '#games'; if (Object.values(filter).some(value => value && value !== 'latest')) renderGames(new URLSearchParams()); }
  if (event.target.closest('[data-share]')) {
    try { await navigator.clipboard.writeText(location.href); toast('이 게임의 리뷰 주소를 복사했어요.'); }
    catch { const url = document.createElement('input'); url.value = location.href; url.setAttribute('aria-label', '복사할 리뷰 주소'); event.target.closest('[data-share]').after(url); url.focus(); url.select(); toast('주소를 선택했어요. 복사해서 공유해주세요.'); }
  }
});
document.addEventListener('input', event => { if (event.target.id === 'search') { filter.q = event.target.value; renderResults(); } });
document.addEventListener('change', event => { if (['genre', 'recommend', 'sort', 'type'].includes(event.target.id)) { filter[event.target.id] = event.target.value; renderResults(); } });
document.addEventListener('pointerover', event => { const target = event.target.closest('[data-game]'); if (target && event.pointerType !== 'touch' && !target.contains(event.relatedTarget)) showTooltip(target); });
document.addEventListener('pointerout', event => { const target = event.target.closest('[data-game]'); if (target && !target.contains(event.relatedTarget)) hideTooltip(); });
document.addEventListener('focusin', event => { const target = event.target.closest('[data-game]'); if (target) showTooltip(target); });
document.addEventListener('focusout', hideTooltip);
document.addEventListener('keydown', event => { if (event.key === 'Escape') hideTooltip(); if (event.key === '/' && !/INPUT|TEXTAREA|SELECT/.test(event.target.tagName) && document.querySelector('#search')) { event.preventDefault(); document.querySelector('#search').focus(); } });
window.addEventListener('scroll', hideTooltip, { passive: true });
window.addEventListener('resize', hideTooltip);
document.addEventListener('error', event => { if (event.target.tagName === 'IMG') { event.target.classList.add('image-unavailable'); event.target.alt = '이미지를 불러오지 못했습니다'; } }, true);
window.addEventListener('hashchange', () => { if (data) route(); });
try {
  const response = await fetch('./archive.json');
  if (!response.ok) throw new Error('게임 기록을 불러오지 못했습니다.');
  data = await response.json();
  try { const config = await fetch('./profile.json').then(response => response.ok ? response.json() : {}); profile = { ...profile, ...config }; if (!/^\.\/assets\/[\w.-]+$/.test(profile.avatar)) profile.avatar = './assets/logo.png'; } catch {}
  document.querySelector('#nav-count').textContent = data.games.length;
  document.querySelector('#update-date').textContent = `업데이트 ${date(new Date(data.updatedAt).toLocaleDateString('sv-SE', { timeZone: 'Asia/Seoul' }))}`;
  route();
} catch {
  app.innerHTML = `<div class="empty-state"><h1>게임 기록을 불러오지 못했어요.</h1><p>잠시 후 다시 시도해주세요.</p><button class="button primary" onclick="location.reload()">다시 불러오기</button></div>`;
}
