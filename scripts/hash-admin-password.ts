// 生成后台管理员密码哈希：在终端输入两次密码（不回显），哈希输出到 stdout，可直接管道给 wrangler：
//   node --experimental-strip-types scripts/hash-admin-password.ts | npx wrangler pages secret put ADMIN_PASSWORD_HASH --project-name handsomefashion
// 提示文字走 stderr，密码本身不落盘、不显示。
import { hashPassword } from '../functions/lib/admin-auth.ts';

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
process.stdout.write(await hashPassword(password));
console.error('已生成密码哈希。');
