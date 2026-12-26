// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { crc32, createZipArchive } from '../src/core/zip';

describe('crc32 and createZipArchive', () => {
  it('computes the IEEE 802.3 standard CRC32 check value 0xcbf43926 for "123456789"', () => {
    const bytes = new TextEncoder().encode('123456789');
    expect(crc32(bytes)).toBe(0xcbf43926);
  });

  it('writes a valid multi-file PKZIP archive with nested directories and EOCD record', () => {
    const archive = createZipArchive([
      { path: 'AGENTS.md', content: '# Agents\nRun tests.' },
      { path: 'CLAUDE.md', content: '# Claude\nUse strict TS.' },
      { path: '.cursor/rules/project.mdc', content: '---\nalwaysApply: true\n---\nRules' },
      { path: '.github/copilot-instructions.md', content: '# Copilot' },
      { path: 'skills/project-workflow/SKILL.md', content: '---\nname: workflow\n---' }
    ]);

    // Local File Header magic PK\x03\x04
    expect(archive[0]).toBe(0x50);
    expect(archive[1]).toBe(0x4b);
    expect(archive[2]).toBe(0x03);
    expect(archive[3]).toBe(0x04);

    // End of Central Directory magic PK\x05\x06 sits 22 bytes from end (no comment)
    const eocdOffset = archive.length - 22;
    expect(archive[eocdOffset]).toBe(0x50);
    expect(archive[eocdOffset + 1]).toBe(0x4b);
    expect(archive[eocdOffset + 2]).toBe(0x05);
    expect(archive[eocdOffset + 3]).toBe(0x06);

    const view = new DataView(archive.buffer, archive.byteOffset, archive.byteLength);
    const totalEntries = view.getUint16(eocdOffset + 10, true);
    expect(totalEntries).toBe(5);

    const decodedAscii = new TextDecoder().decode(archive);
    expect(decodedAscii).toContain('.cursor/rules/project.mdc');
    expect(decodedAscii).toContain('skills/project-workflow/SKILL.md');
  });
});
