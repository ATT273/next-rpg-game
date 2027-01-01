"use server";

import { createHmac } from "crypto";
import { cookies, headers } from "next/headers";
import { prisma } from "@/lib/prisma";
import { RUN_CONFIGS, FIRST_RUN_CONFIG_ID } from "@/data/run-config";
import enemies from "@/data/enemies";
import { classKeys } from "@/data/classes";
import type { RunConfigType } from "@/types/game";

/**
 * Anti-cheat: the score is computed and stored by the SERVER. The client never sends a score.
 * - The server keeps the progress pointer (runConfigId + stageCursor) in the DB. The client only
 *   claims (runConfigId, stageIndex, enemyKey), and the claim must match that pointer.
 * - Every battle goes through pickEnemy -> reportWin, at least MIN_BATTLE_MS apart.
 * - The session id lives in an httpOnly cookie and is never part of a request body.
 * Limitation: the server does not re-simulate the fight, so it cannot prove a battle really
 * happened. It only blocks self-set scores, replays and stage skipping, and bounds how fast
 * the score can grow.
 */

const SESSION_COOKIE = "rpg_session";

/**
 * Shortest possible real battle (one-shot kill, fast clicks), measured from pickEnemy to reportWin:
 *   1 event × ACTION_DELAY (700) + ready popup exit (300) + 2 clicks × 200 = 1400ms, padded to 1500ms.
 * Update this if ACTION_DELAY (data/data.ts), the Ready popup, or auto mode changes the delays.
 */
const MIN_BATTLE_MS = 1500;
/** Only logged (not enforced) when the score grows faster than this; finalize after game balancing. */
const SCORE_RATE_CAP_PER_MIN = 3000;
const MAX_SESSIONS_PER_IP = 10;
const SESSION_RATE_WINDOW_MS = 10 * 60 * 1000;
const SESSION_COOKIE_MAX_AGE = 60 * 60 * 24;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const ENEMY_KEY_RE = /^[A-Za-z0-9_-]{1,40}$/;

type Result<T = object> = ({ ok: true } & T) | { ok: false; error: string };

const sanitizeName = (raw: unknown) => {
  const cleaned = String(raw ?? "")
    .normalize("NFKC")
    .replace(/[^\p{L}\p{N} _.'-]/gu, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 20);
  return cleaned || "Player";
};

const getIpHash = async () => {
  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "unknown";
  return createHmac("sha256", process.env.SUPABASE_SECRET_KEY ?? "").update(ip).digest("hex");
};

const getSessionId = async () => {
  const id = (await cookies()).get(SESSION_COOKIE)?.value;
  return id && UUID_RE.test(id) ? id : null;
};

const getActiveSession = async () => {
  const id = await getSessionId();
  if (!id) return null;
  const session = await prisma.gameSession.findUnique({ where: { id } });
  return session && !session.submitted ? session : null;
};

/** Index in config.stages of the first battle stage at or after `from`; returns stages.length if none is left. */
const nextBattleIndex = (config: RunConfigType, from: number) => {
  for (let i = from; i < config.stages.length; i++) {
    if (config.stages[i].type === "battle") return i;
  }
  return config.stages.length;
};

/** Starts a session for a newly created character and stores its id in an httpOnly cookie. */
export async function startSession(playerName: string, plClass: string): Promise<Result> {
  if (typeof plClass !== "string" || !classKeys.includes(plClass)) {
    return { ok: false, error: "Invalid class" };
  }
  const config = RUN_CONFIGS[FIRST_RUN_CONFIG_ID];
  const ipHash = await getIpHash();

  const recent = await prisma.gameSession.count({
    where: { ipHash, createdAt: { gte: new Date(Date.now() - SESSION_RATE_WINDOW_MS) } },
  });
  if (recent >= MAX_SESSIONS_PER_IP) return { ok: false, error: "Too many attempts, try again later" };

  const session = await prisma.gameSession.create({
    data: {
      player: sanitizeName(playerName),
      plClass,
      runConfigId: config.id,
      stageCursor: nextBattleIndex(config, 0),
      ipHash,
    },
    select: { id: true },
  });

  (await cookies()).set(SESSION_COOKIE, session.id, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_COOKIE_MAX_AGE,
  });
  return { ok: true };
}

/**
 * Records the enemy the player picked. (runConfigId, stageIndex, enemyKey) is only a claim and
 * must match the pointer the server keeps.
 */
export async function pickEnemy(runConfigId: string, stageIndex: number, enemyKey: string): Promise<Result> {
  if (typeof enemyKey !== "string" || !ENEMY_KEY_RE.test(enemyKey)) return { ok: false, error: "Invalid enemy" };

  const session = await getActiveSession();
  if (!session) return { ok: false, error: "No active session" };

  const config = RUN_CONFIGS[session.runConfigId];
  if (!config) return { ok: false, error: "Invalid run" };
  if (runConfigId !== session.runConfigId || stageIndex !== session.stageCursor) {
    return { ok: false, error: "Out of sync" };
  }

  const stage = config.stages[session.stageCursor];
  if (!stage || stage.type !== "battle") return { ok: false, error: "No battle at this stage" };

  const enemy = enemies.find((e) => e.key === enemyKey);
  if (!enemy) return { ok: false, error: "Invalid enemy" };
  // stage.enemyPool decides when declared; otherwise fall back to the isBoss rule
  const allowed = stage.enemyPool ? stage.enemyPool.includes(enemy.key) : Boolean(enemy.isBoss) === Boolean(stage.isBoss);
  if (!allowed) return { ok: false, error: "Invalid enemy" };

  const { count } = await prisma.gameSession.updateMany({
    where: { id: session.id, stageCursor: session.stageCursor, submitted: false },
    data: { pendingEnemy: enemy.key, pendingAt: new Date() },
  });
  return count === 1 ? { ok: true } : { ok: false, error: "Conflict, try again" };
}

/** Reports a win. Takes no arguments: the enemy comes from pickEnemy and the score from server-side data. */
export async function reportWin(): Promise<Result<{ gained: number; score: number; nextStageIndex: number }>> {
  const session = await getActiveSession();
  if (!session) return { ok: false, error: "No active session" };
  if (!session.pendingEnemy || !session.pendingAt) return { ok: false, error: "No pending battle" };

  if (Date.now() - session.pendingAt.getTime() < MIN_BATTLE_MS) return { ok: false, error: "Too fast" };

  const config = RUN_CONFIGS[session.runConfigId];
  const enemy = enemies.find((e) => e.key === session.pendingEnemy);
  if (!config || !enemy) return { ok: false, error: "Invalid state" };

  const newScore = session.score + enemy.score;
  const nextStageIndex = nextBattleIndex(config, session.stageCursor + 1);
  const runDone = nextStageIndex >= config.stages.length;

  // Optimistic lock: only one request wins when called in parallel or replayed
  const { count } = await prisma.gameSession.updateMany({
    where: { id: session.id, stageCursor: session.stageCursor, pendingEnemy: session.pendingEnemy, submitted: false },
    data: {
      score: newScore,
      battlesWon: { increment: 1 },
      stageCursor: nextStageIndex,
      runsCompleted: runDone ? { increment: 1 } : undefined,
      pendingEnemy: null,
      pendingAt: null,
      lastWinAt: new Date(),
    },
  });
  if (count !== 1) return { ok: false, error: "Conflict, try again" };

  const minutes = Math.max((Date.now() - session.createdAt.getTime()) / 60000, 1 / 60);
  if (newScore / minutes > SCORE_RATE_CAP_PER_MIN) {
    console.warn("[session] score rate high", { id: session.id, score: newScore, minutes: minutes.toFixed(1) });
  }

  return { ok: true, gained: enemy.score, score: newScore, nextStageIndex };
}

/** Switches to another map once the current one is finished. */
export async function startRun(runConfigId: string): Promise<Result<{ stageIndex: number }>> {
  const session = await getActiveSession();
  if (!session) return { ok: false, error: "No active session" };

  const current = RUN_CONFIGS[session.runConfigId];
  const next = typeof runConfigId === "string" ? RUN_CONFIGS[runConfigId] : undefined;
  if (!current || !next) return { ok: false, error: "Invalid run" };
  if (session.stageCursor < current.stages.length) return { ok: false, error: "Current run not finished" };
  // TODO: with multiple maps, check unlocks against session.runsCompleted (never trust a client-sent level)

  const stageIndex = nextBattleIndex(next, 0);
  const { count } = await prisma.gameSession.updateMany({
    where: { id: session.id, stageCursor: session.stageCursor, submitted: false },
    data: { runConfigId: next.id, stageCursor: stageIndex, pendingEnemy: null, pendingAt: null },
  });
  return count === 1 ? { ok: true, stageIndex } : { ok: false, error: "Conflict, try again" };
}

/** Submits the final score when the character dies or the demo ends. The score is read from the DB, never from the client. */
export async function submitScore(): Promise<Result<{ score: number }>> {
  const sessionId = await getSessionId();
  if (!sessionId) return { ok: false, error: "No active session" };

  try {
    const score = await prisma.$transaction(async (tx) => {
      // Atomic: a session can be submitted only once and needs at least one win
      const { count } = await tx.gameSession.updateMany({
        where: { id: sessionId, submitted: false, battlesWon: { gt: 0 } },
        data: { submitted: true },
      });
      if (count !== 1) return null;

      const session = await tx.gameSession.findUniqueOrThrow({ where: { id: sessionId } });
      await tx.highscore.create({
        data: { player: session.player, plClass: session.plClass, score: session.score, sessionId },
      });
      return session.score;
    });
    if (score === null) return { ok: false, error: "Nothing to submit or already submitted" };

    (await cookies()).delete(SESSION_COOKIE);
    return { ok: true, score };
  } catch (error) {
    console.error("[submitScore]", error);
    return { ok: false, error: "Could not save score" };
  }
}
