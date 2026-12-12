// 设置后台管理员密码：在终端输入两次密码（不回显），生成 PBKDF2 哈希后直接交给 wrangler 存为 Pages Secret。
//   node --experimental-strip-types scripts/hash-admin-password.ts <Pages 项目名>
// 只有两次输入一致且长度达标才会上传，避免把空值写进 Secret；密码本身不落盘、不显示。
import { spawnSync } from 'node:child_process';
import { hashPassword } from '../functions/lib/admin-auth.ts';

const project = process.argv[2];
if (!project) {
  console.error('用法：node --experimental-strip-types scripts/hash-admin-password.ts <Pages 项目名>');
  process.exit(1);
}

const MIN_LENGTH = 12;

function readHidden(prompt: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const input = process.stdin;
    if (!input.isTTY) return reject(new Error('请在终端里直接运行（需要交互输入密码）'));
    process.stderr.write(prompt);
    input.setRawMode(true);
    input.resume();
    input.setEncoding('utf8');
    let value = '';
    const onData = (chunk: string) => {
      for (const ch of chunk) {
        if (ch === '\r' || ch === '\n') {
          input.setRawMode(false);
          input.pause();
          input.off('data', onData);
          process.stderr.write('\n');
          return resolve(value);
        }
        if (ch === '\u0003') {
          input.setRawMode(false);
          process.stderr.write('\n');
          process.exit(130);
        }
        if (ch === '\u007f' || ch === '\b') value = value.slice(0, -1);
        else value += ch;
      }
    };
    input.on('data', onData);
  });
}

const password = await readHidden('输入后台密码：');
if (password.length < MIN_LENGTH) {
  console.error(`密码至少 ${MIN_LENGTH} 位，未生成。`);
  process.exit(1);
}
if ((await readHidden('再输入一次：')) !== password) {
  console.error('两次输入不一致，未生成。');
  process.exit(1);
}
const hash = await hashPassword(password);
const result = spawnSync('npx', ['wrangler', 'pages', 'secret', 'put', 'ADMIN_PASSWORD_HASH', '--project-name', project], {
  input: hash,
  stdio: ['pipe', 'inherit', 'inherit'],
});
process.exit(result.status ?? 1);
