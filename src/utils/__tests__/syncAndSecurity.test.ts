import { describe, expect, it } from 'vitest';
import {
  computeExpectedPosition,
  estimateClockOffsetMs,
  evaluatePlaybackDrift,
} from '../syncClock';
import { generateRoomCode, normalizeRoomCode } from '../roomCode';
import { formatDuration, validateMp3File } from '../audioMetadata';

describe('SyncTune Sync Clock', () => {
  it('estimates clock offset accounting for half RTT', () => {
    // localSend=1000, serverTime=2050, localReceive=1100 => RTT=100, serverAtReceive=2100 => offset=+1000
    expect(estimateClockOffsetMs(1000, 2050, 1100)).toBe(1000);
  });

  it('computes expected playback position when playing vs paused', () => {
    expect(computeExpectedPosition(12.5, false, 1000, 0, 5000)).toBe(12.5);
    expect(computeExpectedPosition(10, true, 1000, 0, 3500)).toBeCloseTo(12.5, 5);
  });

  it('ignores drift within 400ms tolerance and seeks when exceeded', () => {
    expect(evaluatePlaybackDrift(10.0, 10.35).action).toBe('none');
    expect(evaluatePlaybackDrift(10.0, 10.55).action).toBe('seek');
  });
});

describe('Room Code & Validation', () => {
  it('generates 6-character unambiguous room codes', () => {
    const code = generateRoomCode();
    expect(code).toMatch(/^[A-Z2-9]{6}$/);
    expect(normalizeRoomCode('ab-c123xyz')).toBe('ABC123');
  });

  it('formats durations cleanly', () => {
    expect(formatDuration(0)).toBe('0:00');
    expect(formatDuration(125)).toBe('2:05');
  });

  it('rejects empty or non-audio files and accepts supported audio formats', async () => {
    const emptyFile = new File([], 'empty.mp3', { type: 'audio/mpeg' });
    const res1 = await validateMp3File(emptyFile);
    expect(res1.valid).toBe(false);

    const textFile = new File(['hello world'], 'notes.txt', { type: 'text/plain' });
    const res2 = await validateMp3File(textFile);
    expect(res2.valid).toBe(false);

    const id3Bytes = new Uint8Array([0x49, 0x44, 0x33, 0x03, 0x00, 0x00]);
    const validMp3 = new File([id3Bytes], 'song.mp3', { type: 'audio/mpeg' });
    expect((await validateMp3File(validMp3)).valid).toBe(true);

    const validM4a = new File([id3Bytes], 'song.m4a', { type: 'audio/mp4' });
    expect((await validateMp3File(validM4a)).valid).toBe(true);
  });
});
