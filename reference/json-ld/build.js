import { fileURLToPath } from 'url';
import { dirname, join, normalize, extname } from 'path';
import { createServer } from 'http';
import { readFile, stat } from 'fs/promises';
import metalsmith from 'metalsmith';
import layouts from '@metalsmith/layouts';
import permalinks from '@metalsmith/permalinks';
import ejs from 'ejs';
import ldschema from '../../plugin/src/index.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const SITE_DIR = join(__dirname, 'site');
const HOST = '0.0.0.0';
const PORT = 8080;

// minimal jstransformer for ejs, used by @metalsmith/layouts
const ejsTransformer = {
  name: 'ejs',
  inputFormats: ['ejs'],
  outputFormat: 'html',
  compile: (src, options) => ejs.compile(src, options),
  render: (src, options, locals) => ejs.render(src, locals, options)
};

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json',
  '.map': 'application/json',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon'
};

// minimal static file server for the generated site
function serve(dir) {
  createServer(async (req, res) => {
    const urlPath = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
    let filePath = normalize(join(dir, urlPath));
    if (!filePath.startsWith(dir)) {
      res.writeHead(403).end();
      return;
    }
    try {
      if ((await stat(filePath)).isDirectory())
        filePath = join(filePath, 'index.html');
      const body = await readFile(filePath);
      res.writeHead(200, { 'Content-Type': MIME_TYPES[extname(filePath)] || 'application/octet-stream' });
      res.end(body);
    } catch {
      res.writeHead(404).end('Not found');
    }
    console.info(`${res.statusCode} ${req.method} ${req.url}`);
  }).listen(PORT, HOST, () => console.info(`Serving ${dir} at http://localhost:${PORT}`));
}

let serving = false;

metalsmith(__dirname)
  .source('./src')
  .destination('./site')
  .watch(['src', 'layouts'])
  .use(ldschema({
    classLayout: 'class.ejs',
    propertyLayout: 'property.ejs',
    indexLayout: 'index.ejs',
    base: `http://localhost:${PORT}`
  }))
  .use(layouts({
    transform: ejsTransformer,
    pattern: '**/*.html'
  }))
  .use(permalinks({
    // class and property names can differ only by case (e.g. Bug vs. bug)
    slug: { lower: false }
  }))
  .build(function(err){
    if(err)
      return console.error(err);
    console.info('Site build successful!');
    if(!serving){
      serving = true;
      serve(SITE_DIR);
    }
  });
