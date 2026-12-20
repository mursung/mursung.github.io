import crypto from 'node:crypto';

export function createStudioAuth({token, port}) {
  const origin = `http://127.0.0.1:${port}`;
  const cookieName = `studio-session-${port}`;
  const sessionToken = crypto.randomBytes(32).toString('hex');
  const matches = (value, expected) => typeof value === 'string' &&
    Buffer.byteLength(value) === Buffer.byteLength(expected) &&
    crypto.timingSafeEqual(Buffer.from(value), Buffer.from(expected));
  function checkSource(req) {
    if (req.headers.host !== `127.0.0.1:${port}`) throw new Error('请求 Host 不匹配。');
    if (req.headers.origin && req.headers.origin !== origin) throw new Error('请求来源不匹配。');
    if (req.headers['sec-fetch-site'] === 'cross-site') throw new Error('拒绝跨站请求。');
  }
  function authorize(req) {
    checkSource(req);
    const header = req.headers['x-studio-token'];
    const cookies = (req.headers.cookie || '').split(';').map(item => item.trim());
    const cookie = cookies.find(item => item.startsWith(cookieName + '='))?.slice(cookieName.length + 1);
    if (!(header ? matches(header, token) : matches(cookie, sessionToken))) {
      throw new Error('本地登录已失效，请重新运行启动器，或粘贴终端显示的完整启动地址。');
    }
  }
  function establish(res, value) {
    if (!matches(value, token)) throw new Error('启动地址或访问令牌无效，请重新运行 npm run studio。');
    res.setHeader('Set-Cookie', `${cookieName}=${sessionToken}; HttpOnly; SameSite=Strict; Path=/api/`);
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('Referrer-Policy', 'no-referrer');
  }
  return {authorize, establish};
}
