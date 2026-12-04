const fs = require('node:fs/promises');
const path = require('node:path');

const assetsUrl = new URL('https://conzar-s.github.io/fortnitewidget/assets/');
const imageTypes = {
  '.webp': 'image/webp',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.avif': 'image/avif',
};

function parseMetadata(endstamp, currentevent) {
  const timestamp = endstamp.trim();
  const name = currentevent.trim();
  const seconds = Number(timestamp);
  if (!/^\d{1,12}$/.test(timestamp) || seconds <= 0) {
    throw new Error('Invalid Unix timestamp in endstamp.txt');
  }
  if (!/^[a-z\d_-]+(?:\.[a-z\d]+)?$/i.test(name)) {
    throw new Error('Invalid image name in currentevent.txt');
  }
  const filename = path.extname(name) ? name : name + '.webp';
  const mime = imageTypes[path.extname(filename).toLowerCase()];
  if (!mime) throw new Error('Unsupported event image type');
  return { deadline: seconds * 1000, filename, mime };
}

function toWidgetData(snapshot) {
  const { deadline, mime } = parseMetadata(snapshot.endstamp, snapshot.currentevent);
  if (!snapshot.image) throw new Error('Missing event image');
  return { deadline, imageUrl: 'data:' + mime + ';base64,' + snapshot.image };
}

async function readInitialEvent(cacheFile) {
  try {
    return toWidgetData(JSON.parse(await fs.readFile(cacheFile, 'utf8')));
  } catch {
    const assets = path.join(__dirname, 'assets');
    const [endstamp, currentevent] = await Promise.all([
      fs.readFile(path.join(assets, 'endstamp.txt'), 'utf8'),
      fs.readFile(path.join(assets, 'currentevent.txt'), 'utf8'),
    ]);
    const { filename } = parseMetadata(endstamp, currentevent);
    const image = await fs.readFile(path.join(assets, 'img', filename), 'base64');
    return toWidgetData({ endstamp, currentevent, image });
  }
}

async function download(fetchAsset, relativePath) {
  const response = await fetchAsset(new URL(relativePath, assetsUrl), {
    cache: 'no-store',
    redirect: 'error',
    signal: AbortSignal.timeout(12000),
  });
  if (!response.ok) throw new Error(relativePath + ' returned HTTP ' + response.status);
  return response;
}

async function refreshEvent(cacheFile, fetchAsset) {
  const [endstamp, currentevent] = await Promise.all(
    ['endstamp.txt', 'currentevent.txt'].map(async (filename) => {
      return (await download(fetchAsset, filename)).text();
    }),
  );
  const { filename, mime } = parseMetadata(endstamp, currentevent);
  const response = await download(fetchAsset, 'img/' + filename);
  const contentType = response.headers.get('content-type')?.split(';')[0].trim();
  if (contentType !== mime && contentType !== 'application/octet-stream') {
    throw new Error('Unexpected event image content type');
  }
  const image = Buffer.from(await response.arrayBuffer()).toString('base64');
  const snapshot = { endstamp, currentevent, image };
  const widgetData = toWidgetData(snapshot);
  await fs.mkdir(path.dirname(cacheFile), { recursive: true });
  const pendingFile = cacheFile + '.tmp';
  await fs.writeFile(pendingFile, JSON.stringify(snapshot));
  await fs.rename(pendingFile, cacheFile);
  return widgetData;
}

module.exports = { readInitialEvent, refreshEvent };
