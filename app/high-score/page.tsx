import Link from "next/link";
import { prisma } from "@/lib/prisma";
import Image from "next/image";
import { buttonClass } from "@/constants/css.constants";

// Always read fresh data, never cache at build time
export const dynamic = "force-dynamic";

const HighScore = async () => {
  let rows: { id: bigint; createdAt: Date; player: string; plClass: string; score: number }[] = [];
  let failed = false;
  try {
    rows = await prisma.highscore.findMany({
      select: { id: true, createdAt: true, player: true, plClass: true, score: true },
      orderBy: [{ score: "desc" }, { createdAt: "asc" }],
      take: 50,
    });
  } catch (error) {
    failed = true;
    console.error("[high-score]", error);
  }

  return (
    <div className="relative min-h-full w-full">
      <Image
        src="/images/background/create_charater_bg.webp"
        alt=""
        fill
        priority
        sizes="100vw"
        className="object-cover"
      />
      <div className="absolute inset-0 bg-black/40" />
      <div className="relative mx-auto flex min-h-full w-full max-w-3xl flex-col gap-4 p-6">
        <div className="flex items-center justify-between">
          <h1 className="text-3xl font-bold text-white drop-shadow">High Scores</h1>
          <Link href="/" className={buttonClass("secondary", "sm")}>
            Back
          </Link>
        </div>
        <div className="frame-card panel-bg">
          {failed ? (
            <p className="text-red-500">Could not load high scores.</p>
          ) : rows.length === 0 ? (
            <p>No scores yet.</p>
          ) : (
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b">
                  <th className="p-2">#</th>
                  <th className="p-2">Player</th>
                  <th className="p-2">Class</th>
                  <th className="p-2 text-right">Score</th>
                  <th className="p-2 text-right">Date</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row, index) => (
                  <tr key={String(row.id)} className="border-b">
                    <td className="p-2">{index + 1}</td>
                    <td className="p-2">{row.player}</td>
                    <td className="p-2 capitalize">{row.plClass}</td>
                    <td className="p-2 text-right font-semibold">{row.score}</td>
                    <td className="p-2 text-right">{row.createdAt.toLocaleDateString("vi-VN")}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
};

export default HighScore;
