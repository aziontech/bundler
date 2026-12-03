import { jest } from '@jest/globals';
import inferPreset from './infer-preset';
import fs from 'fs';
import frameworks from '../frameworks';

describe('inferPreset', () => {
  let spyListFrameworks: jest.SpiedFunction<typeof frameworks.listFrameworks>;

  beforeEach(() => {
    jest.spyOn(process, 'cwd').mockReturnValue('./');
    spyListFrameworks = jest.spyOn(frameworks, 'listFrameworks');
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('should detect framework using @netlify/framework-info', async () => {
    spyListFrameworks.mockResolvedValue([{ id: 'react' }]);

    const result = await inferPreset.inferPreset();

    expect(spyListFrameworks).toHaveBeenCalledWith({
      projectDir: './',
    });
    expect(result).toBe('react');
  });

  it('should detect TypeScript from tsconfig.json', async () => {
    jest.spyOn(fs, 'existsSync').mockReturnValue(true);

    const result = await inferPreset.inferPreset();

    expect(result).toBe('typescript');
  });

  it('should detect TypeScript from .ts files', async () => {
    jest.spyOn(fs, 'existsSync').mockReturnValue(false);
    jest
      .spyOn(fs, 'readdirSync')
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      .mockReturnValue(['index.ts', 'app.ts'] as any);

    const result = await inferPreset.inferPreset();

    expect(result).toBe('typescript');
  });

  it('should default to JavaScript when no specific technology is detected', async () => {
    jest.spyOn(fs, 'existsSync').mockReturnValue(false);
    jest
      .spyOn(fs, 'readdirSync')
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      .mockReturnValue(['index.js', 'app.js'] as any);

    const result = await inferPreset.inferPreset();

    expect(result).toBe('javascript');
  });

  it('should default to JavaScript on error', async () => {
    jest.spyOn(frameworks, 'listFrameworks').mockRejectedValue(new Error('Test error'));

    const result = await inferPreset.inferPreset();

    expect(result).toBe('javascript');
  });

  describe('TanStack Start', () => {
    const mockProject = (files: Record<string, string>) => {
      jest
        .spyOn(fs, 'existsSync')
        .mockImplementation((file) => String(file).replace(/^\.\//, '') in files);
      jest
        .spyOn(fs, 'readFileSync')
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        .mockImplementation(((file: string) => files[String(file).replace(/^\.\//, '')]) as any);
    };

    it('infers tanstack-start from @tanstack/react-start before framework detection', async () => {
      mockProject({
        'package.json': JSON.stringify({ dependencies: { '@tanstack/react-start': '^1.170.0' } }),
        'vite.config.ts': "import { tanstackStart } from '@tanstack/react-start/plugin/vite'",
      });
      spyListFrameworks.mockResolvedValue([{ id: 'vite' }]);

      expect(await inferPreset.inferPreset()).toBe('tanstack-start');
      expect(spyListFrameworks).not.toHaveBeenCalled();
    });

    it('keeps the nitro preset when the vite config uses the Nitro plugin', async () => {
      mockProject({
        'package.json': JSON.stringify({
          devDependencies: { '@tanstack/solid-start': '^1.170.0' },
        }),
        'vite.config.ts': "import { nitro } from 'nitro/vite'",
      });

      expect(await inferPreset.inferPreset()).toBe('nitro');
    });

    it('ignores projects without a Start package', async () => {
      mockProject({ 'package.json': JSON.stringify({ dependencies: { react: '^19.0.0' } }) });
      spyListFrameworks.mockResolvedValue([{ id: 'react' }]);

      expect(await inferPreset.inferPreset()).toBe('react');
    });
  });
});
