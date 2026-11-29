// Юнит-проверка прокси-адаптеров: подменяем fetch и вызываем handler
// с http-like запросом/ответом, проверяя нормализацию в Video-контракт.
import youtube from '/home/user/MeTab/api/youtube.js';
import rutube from '/home/user/MeTab/api/rutube.js';
import ok from '/home/user/MeTab/api/ok.js';
import vk from '/home/user/MeTab/api/vk.js';
import dailymotion from '/home/user/MeTab/api/dailymotion.js';
import peertube from '/home/user/MeTab/api/peertube.js';
import archive from '/home/user/MeTab/api/archive.js';
import commons from '/home/user/MeTab/api/commons.js';
import generic from '/home/user/MeTab/api/generic.js';

let pass = 0;
let failCount = 0;
const check = (name, cond, extra = '') => {
  if (cond) {
    pass++;
  } else {
    failCount++;
    console.log(`✗ ${name} ${extra}`);
  }
};

function mockResponse(status, body, { text = null } = {}) {
  return {
    status,
    ok: status >= 200 && status < 300,
    text: async () => text ?? JSON.stringify(body),
    json: async () => body,
  };
}

function request(query) {
  return { query };
}

function captureResponse() {
  const capture = {};
  const response = {
    statusCode: 200,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json: async (data) => {
      capture.body = data;
    },
  };
  return { response, capture };
}

// ── 1. YouTube search: реальный формат youtubei/v1/search ──────────
global.fetch = async (url) => {
  if (url.includes('youtubei/v1/search')) {
    return mockResponse(200, {
      contents: {
        tabs: [
          {
            tab: {
              title: 'Поиск',
              selected: true,
              content: {
                sectionListRenderer: {
                  contents: [
                    {
                      itemSectionRenderer: {
                        contents: [
                          {
                            videoRenderer: {
                              videoId: 'abc123def45',
                              title: { runs: [{ text: 'Первый результат' }] },
                              ownerText: { runs: [{ text: 'Автор一号' }] },
                              lengthText: { simpleText: '12:34' },
                              viewCountText: { simpleText: '1 200 000 просмотров' },
                              publishedTimeText: { simpleText: '2 дня назад' },
                              thumbnail: {
                                thumbnails: [{ url: 'https://i.ytimg.com/x.jpg', width: 480 }],
                              },
                            },
                          },
                        ],
                      },
                    },
                  ],
                },
              },
            },
          },
        ],
      },
    });
  }
  if (url.includes('youtubei/v1/browse')) {
    return mockResponse(200, {
      contents: {
        tabs: [
          {
            tab: {
              title: 'Рекомендации',
              content: {
                sectionListRenderer: {
                  contents: [
                    {
                      itemSectionRenderer: {
                        contents: [
                          {
                            videoRenderer: {
                              videoId: 'feed111',
                              title: { runs: [{ text: 'Лента: видео один' }] },
                              ownerText: { runs: [{ text: 'Канал' }] },
                              lengthText: { simpleText: '5:01' },
                              viewCountText: { simpleText: '500 000 просмотров' },
                              publishedTimeText: { simpleText: '1 неделю назад' },
                              thumbnail: { thumbnails: [{ url: 'https://i.ytimg.com/f1.jpg' }] },
                            },
                          },
                        ],
                      },
                    },
                  ],
                },
              },
            },
          },
        ],
      },
    });
  }
  if (url.includes('youtube.com/watch')) {
    return mockResponse(
      200,
      {},
      {
        text: `<title>Тест — YouTube</title>
<script>var ytInitialPlayerResponse = {"playabilityStatus":{"status":"OK"},"videoDetails":{"videoId":"abc123def45","title":"Первый результат","author":"Автор一号","lengthSeconds":"754"},"streamingData":{"adaptiveFormats":[{"mimeType":"video/mp4; codecs=avc1.42E01E","url":"https://rr1.googlevideo.com/videoplayback?ip=1.2.3.4"}]}};</script>
<script>var ytInitialData = {};</script>`,
      },
    );
  }
  return mockResponse(404, { error: 'not found' });
};

{
  const { response, capture } = captureResponse();
  await youtube(request({ action: 'search', q: 'тест' }), response);
  const v = capture.body.videos[0];
  check('youtube.search id', v.id === 'youtube_abc123def45');
  check('youtube.search title', v.title === 'Первый результат');
  check('youtube.search author', v.author === 'Автор一号');
  check('youtube.search duration', v.duration === 754, JSON.stringify(v.duration));
  check('youtube.search views', v.views === 1200000);
  check('youtube.search daysAgo', v.daysAgo === 2);
  check('youtube.search thumb', v.thumbnail === 'https://i.ytimg.com/x.jpg');
  check('youtube.search provider', v.provider === 'youtube');
}
{
  const { response, capture } = captureResponse();
  await youtube(request({ action: 'browse', page: 0 }), response);
  check('youtube.browse feed', capture.body.videos[0].id === 'youtube_feed111');
}
{
  const { response, capture } = captureResponse();
  await youtube(request({ action: 'stream', id: 'abc123def45' }), response);
  check('youtube.stream url', capture.body.url.includes('rr1.googlevideo.com'));
  check('youtube.stream type', capture.body.type === 'mp4');
  check('youtube.stream title', capture.body.title === 'Первый результат');
}

// ── 2. RuTube search + stream ────────────────────────────────────────
global.fetch = async (url) => {
  if (url.includes('rutube.ru/search')) {
    return mockResponse(
      200,
      {},
      {
        text: `<html><script>window.__INITIAL_STATE__ = {"videos":[{"video_id":"91520043","title":"RuTube видео","channel_name":"RuTube Канал","duration":600,"views":250000,"date_added":"2026-11-20T00:00:00Z"}]};</script></html>`,
      },
    );
  }
  if (url.includes('rutube.ru/video')) {
    return mockResponse(
      200,
      {},
      {
        text: `<html><title>RuTube видео — RuTube</title><script>window.__INITIAL_STATE__ = {"videoUrl":"https://cdn.rutube.ru/video/abc.mp4"};</script></html>`,
      },
    );
  }
  return mockResponse(404, {});
};
{
  const { response, capture } = captureResponse();
  await rutube(request({ action: 'search', q: 'тест' }), response);
  const v = capture.body.videos[0];
  check('rutube.search id', v.id === 'rutube_91520043');
  check('rutube.search title', v.title === 'RuTube видео');
  check('rutube.search views', v.views === 250000);
}
{
  const { response, capture } = captureResponse();
  await rutube(request({ action: 'browse', page: 2 }), response);
  check('rutube.browse works', capture.body.videos.length === 1);
}
{
  const { response, capture } = captureResponse();
  await rutube(request({ action: 'stream', id: '91520043' }), response);
  check('rutube.stream url', capture.body.url === 'https://cdn.rutube.ru/video/abc.mp4');
  check('rutube.stream type', capture.body.type === 'mp4');
}

// ── 3. OK.ru search + stream ────────────────────────────────────────
global.fetch = async (url) => {
  if (url.includes('ok.ru/search/video')) {
    return mockResponse(
      200,
      {},
      {
        text: `<html><script>window.__INITIAL_STATE__ = {"videos":[{"video_id":"12345678901","title":"OK видео","author":"Одноклассники","duration":300,"views":89000}]};</script></html>`,
      },
    );
  }
  if (url.includes('ok.ru/video')) {
    return mockResponse(
      200,
      {},
      {
        text: `<html><title>OK видео — OK</title><script>{"mp4":"https://video.ok.ru/mp4/abcdef.mp4"}</script></html>`,
      },
    );
  }
  return mockResponse(404, {});
};
{
  const { response, capture } = captureResponse();
  await ok(request({ action: 'search', q: 'тест' }), response);
  check('ok.search id', capture.body.videos[0].id === 'ok_12345678901');
  check('ok.search title', capture.body.videos[0].title === 'OK видео');
}
{
  const { response, capture } = captureResponse();
  await ok(request({ action: 'stream', id: '12345678901' }), response);
  check('ok.stream url', capture.body.url.includes('video.ok.ru'));
}

// ── 4. VK stream ─────────────────────────────────────────────────────
global.fetch = async (url) => {
  if (url.includes('vk.com/video')) {
    return mockResponse(
      200,
      {},
      {
        text: `<html><script>var o = {"files":[{"mp4_2":"https://vk.com/video_play.mp4?codec=avc1"}]};var i = {"duration":100};</script></html>`,
      },
    );
  }
  return mockResponse(404, {});
};
{
  const { response, capture } = captureResponse();
  await vk(request({ action: 'stream', id: '456_789' }), response);
  check('vk.stream url', capture.body.url.includes('vk.com/video_play.mp4'));
  check('vk.stream type', capture.body.type === 'mp4');
}

// ── 5. Dailymotion ───────────────────────────────────────────────────
global.fetch = async (url) => {
  if (url.includes('dailymotion.com/search')) {
    return mockResponse(
      200,
      {},
      {
        text: `<html><script>window.__PRELOADED_STATE__ = {"props":{"page":{"videos":[{"id":"x12345","title":"Dailymotion клип","owner":{"screenname":"DmChannel"},"duration":3661,"nb_views":420000,"created_time":1733000000,"thumbnail_url":"https://www.dmcdn.net/thumb.jpg"}]}}};</script></html>`,
      },
    );
  }
  if (url.includes('dailymotion.com/video')) {
    return mockResponse(
      200,
      {},
      {
        text: `<html><title>Dailymotion клип — Dailymotion</title><script>window.__PRELOADED_STATE__ = {"props":{"player":{"streamUrl":"https://www.dmcdn.net/dm/abc.mp4"}}};</script></html>`,
      },
    );
  }
  return mockResponse(404, {});
};
{
  const { response, capture } = captureResponse();
  await dailymotion(request({ action: 'search', q: 'clip' }), response);
  const v = capture.body.videos[0];
  check('dm.search id', v.id === 'dailymotion_x12345');
  check('dm.search author', v.author === 'DmChannel');
  check('dm.search duration', v.duration === 3661);
  check('dm.search views', v.views === 420000);
}
{
  const { response, capture } = captureResponse();
  await dailymotion(request({ action: 'stream', id: 'x12345' }), response);
  check('dm.stream url', capture.body.url.includes('dmcdn.net'));
}

// ── 6. PeerTube API ─────────────────────────────────────────────────
const ptVideo = {
  uuid: 'f2e2ca6a-1',
  name: 'PeerTube документалка',
  channel: { name: 'PeerTubeHub' },
  duration: 1800,
  views: 12300,
  createdAt: '2026-11-01T00:00:00Z',
  thumbnailPath: '/static/thumbnails/f2e2ca6a.jpg',
  files: [
    { quality: 720, mp4Url: 'https://peertube.laquadrature.net/static/storage/f2e2ca6a-720.mp4' },
  ],
};
global.fetch = async (url) => {
  if (url.includes('/api/v1/search/videos')) {
    return mockResponse(200, { data: [ptVideo], total: 1 });
  }
  if (url.includes('/api/v1/videos/')) {
    return mockResponse(200, ptVideo);
  }
  return mockResponse(404, {});
};
{
  const { response, capture } = captureResponse();
  await peertube(request({ action: 'search', q: 'doc' }), response);
  const v = capture.body.videos[0];
  check('pt.search id', v.id === 'peertube_f2e2ca6a-1');
  check('pt.search author', v.author === 'PeerTubeHub');
  check('pt.search duration', v.duration === 1800);
  check('pt.search views', v.views === 12300);
  check('pt.search thumb', v.thumbnail.includes('f2e2ca6a.jpg'));
}
{
  const { response, capture } = captureResponse();
  await peertube(request({ action: 'stream', id: 'f2e2ca6a-1' }), response);
  check('pt.stream url', capture.body.url.includes('720.mp4'));
}

// ── 7. Internet Archive ─────────────────────────────────────────────
global.fetch = async (url) => {
  if (url.includes('advancedsearch.php')) {
    return mockResponse(200, {
      response: {
        docs: [
          { identifier: 'bigbuckbunnymovie', title: 'Big Buck Bunny (1984)', downloads: 5000000, created: '2020-01-01T00:00:00Z' },
        ],
        total: 1,
      },
    });
  }
  if (url.includes('/metadata/')) {
    return mockResponse(200, {
      metadata: { title: 'Big Buck Bunny (1984)', creator: 'Blender Foundation' },
      files: [
        { name: 'trailer_1080p.mp4' },
        { name: '480p.mp4' },
      ],
    });
  }
  return mockResponse(404, {});
};
{
  const { response, capture } = captureResponse();
  await archive(request({ action: 'search', q: 'bunny' }), response);
  const v = capture.body.videos[0];
  check('ia.search id', v.id === 'archive_bigbuckbunnymovie');
  check('ia.search title', v.title === 'Big Buck Bunny (1984)');
  check('ia.search views', v.views === 5000000);
  check('ia.search cat', v.category === 'movies');
  check('ia.search thumb', v.thumbnail === 'https://archive.org/services/img/bigbuckbunnymovie');
}
{
  const { response, capture } = captureResponse();
  await archive(request({ action: 'stream', id: 'bigbuckbunnymovie' }), response);
  check('ia.stream url', capture.body.url.includes('archive.org/download/bigbuckbunnymovie/480p.mp4'));
}

// ── 8. Wikimedia Commons ─────────────────────────────────────────────
global.fetch = async (url) => {
  if (url.includes('commons.wikimedia.org/w/api.php')) {
    return mockResponse(200, {
      query: {
        pages: {
          '1234': {
            title: 'File:Big Buck Bunny 1.ogv',
            imageinfo: [
              { url: 'https://upload.wikimedia.org/wikipedia/commons/x/Big_Buck_Bunny_1.ogv', mime: 'video/ogg' },
            ],
          },
        },
      },
    });
  }
  return mockResponse(404, {});
};
{
  const { response, capture } = captureResponse();
  await commons(request({ action: 'search', q: 'bunny' }), response);
  const v = capture.body.videos[0];
  check('wm.search id', v.id === 'commons_File:Big Buck Bunny 1.ogv');
  check('wm.search playback', v.playback.type === 'proxy');
  check('wm.search playback url', v.playback.url.includes('upload.wikimedia.org'));
}

// ── 9. Generic hostings ─────────────────────────────────────────────
global.fetch = async (url) => {
  if (url.includes('vidoza.net/search.html')) {
    return mockResponse(
      200,
      {},
      {
        text: `<html><a href="/video/998877">Сериал Город утром</a><a href="/video/112233">Фильм Тьма</a></html>`,
      },
    );
  }
  if (url.includes('/video/998877')) {
    return mockResponse(
      200,
      {},
      {
        text: `<html><title>Сериал Город утром</title><script>{"videoUrl":"https://cdn.vidoza.net/stream/998877.mp4"}</script></html>`,
      },
    );
  }
  return mockResponse(404, {});
};
{
  const { response, capture } = captureResponse();
  await generic(request({ action: 'search', site: 'vidoza', q: 'сериал' }), response);
  check('gen.search count', capture.body.videos.length === 2);
  check('gen.search title', capture.body.videos[0].title === 'Сериал Город утром');
  check('gen.search pageUrl', capture.body.videos[0].pageUrl.includes('/video/998877'));
}
{
  const { response, capture } = captureResponse();
  await generic(
    request({ action: 'stream', site: 'vidoza', url: 'https://vidoza.net/video/998877' }),
    response,
  );
  check('gen.stream url', capture.body.url.includes('cdn.vidoza.net'));
  check('gen.stream type', capture.body.type === 'mp4');
}

// ── 10. Ошибки не роняют ленту: хостинг 404 → fail() ───────────────
global.fetch = async () => mockResponse(503, {});
{
  const { response, capture } = captureResponse();
  await archive(request({ action: 'search', q: 'x' }), response);
  check('ia.error status', response.statusCode === 502, 'statusCode=' + response.statusCode);
  check('ia.error message', typeof capture.body.error === 'string' && capture.body.error.length > 0);
}

console.log(`\nПроверки: ${pass} пройдено, ${failCount} провалено`);
process.exit(failCount > 0 ? 1 : 0);
