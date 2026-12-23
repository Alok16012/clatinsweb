// Creates a new blog API token. Run: node scripts/new-blog-token.mjs
// The token is shown once and stored nowhere. Only its hash goes on the server.
import { createHash, randomBytes } from 'node:crypto';

const token = `clt_blog_${randomBytes(32).toString('base64url')}`;
const hash = createHash('sha256').update(token).digest('hex');

console.log(`
TOKEN (give this to the blog automation, keep it secret):
${token}

HASH (hosting environment variable BLOG_API_TOKEN_HASH):
${hash}
`);
