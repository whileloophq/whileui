import { runAgentCli } from './agent';

describe('whileui agent CLI', () => {
  it('prints help when called with no arguments', async () => {
    const out: string[] = [];
    const code = await runAgentCli([], { stdout: (line) => out.push(line) });
    expect(code).toBe(0);
    expect(out.join('\n')).toContain('snapshot');
    expect(out.join('\n')).toContain('audit');
  });

  it('audits controls and exits non-zero on unnamed, shared, or trapped controls', async () => {
    const out: string[] = [];
    const code = await runAgentCli(['audit', '--server', 'localhost:8081'], {
      stdout: (line) => out.push(line),
      ask: async () => [
        {
          platform: 'web',
          result: [
            { ref: 'c1', kind: 'button', label: 'Save' },
            { ref: 'c2', kind: 'button' },
          ],
        },
      ],
    });
    expect(code).toBe(1);
    expect(JSON.parse(out[0]!)).toMatchObject({
      platform: 'web',
      controls: 2,
      unnamed: [{ ref: 'c2', kind: 'button' }],
      shared: [],
      trapped: false,
    });
  });

  it('collects answers from all connected platforms with --all', async () => {
    const out: string[] = [];
    const code = await runAgentCli(['audit', '--all'], {
      stdout: (line) => out.push(line),
      ask: async () => [
        { platform: 'ios', result: [{ ref: 'c1', kind: 'button', label: 'Continue' }] },
        { platform: 'web', result: [{ ref: 'c1', kind: 'button', label: 'Continue' }] },
      ],
    });
    expect(code).toBe(0);
    expect(JSON.parse(out[0]!)).toHaveLength(2);
  });

  it('returns exit code 2 on invalid act JSON', async () => {
    const err: string[] = [];
    const code = await runAgentCli(['act', '{not json'], { stderr: (line) => err.push(line) });
    expect(code).toBe(2);
    expect(err.join('\n')).toContain('Invalid steps JSON');
  });

  it('returns exit code 1 when no app answers', async () => {
    const err: string[] = [];
    const code = await runAgentCli(['snapshot', '--server', 'localhost:9999'], {
      stderr: (line) => err.push(line),
      ask: async () => [],
    });
    expect(code).toBe(1);
    expect(err.join('\n')).toContain('No app answered on localhost:9999');
  });
});
