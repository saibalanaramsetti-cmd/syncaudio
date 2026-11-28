/**
 * Synchronization clock and drift correction helpers.
 * Supports standard 400ms tolerance as well as tight speaker-array sync
 * (60ms playbackRate micro-nudging + 350ms hard seek) for side-by-side devices.
 */

export const SYNC_DRIFT_TOLERANCE_SEC = 0.4; // 400 ms standard
export const SPEAKER_NUDGE_THRESHOLD_SEC = 0.04; // 40 ms for automatic unison speaker playback
export const SPEAKER_SEEK_THRESHOLD_SEC = 0.25; // 250 ms hard seek

export interface SyncEvaluation {
  expectedPosition: number;
  actualPosition: number;
  driftSeconds: number;
  action: 'none' | 'seek';
}

export interface SpeakerSyncEvaluation {
  expectedPosition: number;
  actualPosition: number;
  driftSeconds: number;
  action: 'none' | 'nudge' | 'seek';
  playbackRate: number;
}

/**
 * Estimate clock offset (serverNowMs - localNowMs) from an RTT measurement.
 */
export function estimateClockOffsetMs(
  localSendMs: number,
  serverTimeMs: number,
  localReceiveMs: number
): number {
  const rtt = Math.max(0, localReceiveMs - localSendMs);
  const estimatedServerAtReceive = serverTimeMs + rtt / 2;
  return estimatedServerAtReceive - localReceiveMs;
}

/**
 * Compute expected playback position in seconds at the current moment.
 */
export function computeExpectedPosition(
  playbackPosition: number,
  isPlaying: boolean,
  serverTimestampMs: number,
  clockOffsetMs = 0,
  nowMs = Date.now(),
  deviceLatencyOffsetMs = 0
): number {
  if (!isPlaying) {
    return Math.max(0, playbackPosition);
  }
  const alignedNowMs = nowMs + clockOffsetMs + deviceLatencyOffsetMs;
  const elapsedSec = Math.max(0, (alignedNowMs - serverTimestampMs) / 1000);
  return Math.max(0, playbackPosition + elapsedSec);
}

/**
 * Standard drift check (400ms tolerance).
 */
export function evaluatePlaybackDrift(
  actualPosition: number,
  expectedPosition: number,
  toleranceSec = SYNC_DRIFT_TOLERANCE_SEC
): SyncEvaluation {
  const driftSeconds = expectedPosition - actualPosition;
  const absDrift = Math.abs(driftSeconds);
  return {
    expectedPosition,
    actualPosition,
    driftSeconds,
    action: absDrift > toleranceSec ? 'seek' : 'none',
  };
}

/**
 * Precision speaker-array drift evaluation:
 * - <= 60ms: locked in unison (rate = 1.0)
 * - 60ms..350ms: smooth playbackRate micro-nudge (0.97x or 1.03x) without audio stutter
 * - > 350ms: hard seek to catch up immediately
 */
export function evaluateSpeakerDrift(
  actualPosition: number,
  expectedPosition: number
): SpeakerSyncEvaluation {
  const driftSeconds = expectedPosition - actualPosition;
  const absDrift = Math.abs(driftSeconds);

  if (absDrift > SPEAKER_SEEK_THRESHOLD_SEC) {
    return {
      expectedPosition,
      actualPosition,
      driftSeconds,
      action: 'seek',
      playbackRate: 1.0,
    };
  }

  if (absDrift > SPEAKER_NUDGE_THRESHOLD_SEC) {
    return {
      expectedPosition,
      actualPosition,
      driftSeconds,
      action: 'nudge',
      playbackRate: driftSeconds > 0 ? 1.05 : 0.95,
    };
  }

  return {
    expectedPosition,
    actualPosition,
    driftSeconds,
    action: 'none',
    playbackRate: 1.0,
  };
}
