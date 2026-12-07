import { ArrowRight, Maximize2, PanelRight } from "lucide-react";
import Link from "next/link";
import { AppHeader } from "@/components/app-header";
import { LandingSamples } from "@/components/landing-samples";
import { COMPANIES, latest } from "@/domain/metrics";
import { formatMillionYen } from "@/lib/format";

function ModeCard({
  href,
  icon: Icon,
  title,
  body,
  preview,
}: {
  href: string;
  icon: typeof Maximize2;
  title: string;
  body: string;
  preview: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      className="group flex flex-col overflow-hidden rounded-2xl border border-line bg-surface transition-shadow hover:shadow-[0_8px_30px_rgba(0,0,0,0.06)]"
    >
      <div className="h-36 border-b border-line bg-surface-2 p-4">{preview}</div>
      <div className="flex flex-1 flex-col gap-1 p-4">
        <p className="flex items-center gap-2 font-semibold">
          <Icon className="size-4" />
          {title}
          <ArrowRight className="ml-auto size-4 text-ink-3 transition-transform group-hover:translate-x-0.5" />
        </p>
        <p className="text-sm text-ink-2">{body}</p>
      </div>
    </Link>
  );
}

const Bar = ({ w, dark }: { w: string; dark?: boolean }) => (
  <div className={`h-1.5 rounded-full ${dark ? "bg-ink/70" : "bg-ink/15"}`} style={{ width: w }} />
);

export default function Home() {
  return (
    <div className="min-h-dvh">
      <AppHeader active="/" />
      <main className="mx-auto flex max-w-6xl flex-col gap-10 px-4 py-10 md:px-8">
        <section className="flex flex-col gap-3">
          <p className="text-xs font-medium uppercase tracking-widest text-ink-3">Generative UI · Mock Agent</p>
          <h1 className="max-w-3xl text-3xl font-bold leading-tight tracking-tight md:text-4xl">
            財務データに答えるAIエージェントの
            <br className="hidden md:block" />
            「回答UI」を試すためのサンドボックス
          </h1>
          <p className="max-w-2xl text-sm leading-relaxed text-ink-2">
            質問に対して、エージェントがテキストと一緒に
            <strong className="font-semibold text-ink"> json-render の UI spec </strong>
            を返し、チャートや表、操作可能なUIとして描画します。AIは呼び出さず、
            架空企業3社・10期分のデータからモック応答を生成しています。
          </p>
        </section>

        <section className="grid gap-4 md:grid-cols-2">
          <ModeCard
            href="/chat"
            icon={Maximize2}
            title="フルページ型"
            body="全画面のチャット。広い幅を活かしてレポートのような回答を表示します。"
            preview={
              <div className="mx-auto flex h-full max-w-xs flex-col gap-2 rounded-lg bg-surface p-3">
                <div className="ml-auto h-3 w-24 rounded-full bg-ink/80" />
                <Bar w="70%" />
                <div className="grid flex-1 grid-cols-3 gap-1.5">
                  {[60, 85, 45].map((h, i) => (
                    <div key={i} className="flex items-end rounded bg-surface-2 p-1">
                      <div className="w-full rounded-sm bg-accent/70" style={{ height: `${h}%` }} />
                    </div>
                  ))}
                </div>
              </div>
            }
          />
          <ModeCard
            href="/workspace"
            icon={PanelRight}
            title="サイドバー型"
            body="企業ページを見ながら右側のパネルで質問。コードエディタのAIパネルのような使い方です。"
            preview={
              <div className="flex h-full gap-2">
                <div className="flex w-1/5 flex-col gap-1.5 rounded-lg bg-surface p-2">
                  <Bar w="80%" dark />
                  <Bar w="60%" />
                  <Bar w="70%" />
                </div>
                <div className="flex flex-1 flex-col gap-1.5 rounded-lg bg-surface p-2">
                  <Bar w="50%" dark />
                  <Bar w="90%" />
                  <Bar w="85%" />
                  <Bar w="40%" />
                </div>
                <div className="flex w-1/3 flex-col gap-1.5 rounded-lg border-2 border-accent/40 bg-surface p-2">
                  <div className="ml-auto h-2 w-12 rounded-full bg-ink/70" />
                  <Bar w="90%" />
                  <div className="flex-1 rounded bg-accent-soft" />
                </div>
              </div>
            }
          />
        </section>

        <section className="flex flex-col gap-3">
          <h2 className="text-sm font-semibold">収録している架空企業</h2>
          <div className="grid gap-3 md:grid-cols-3">
            {COMPANIES.map((c) => {
              const l = latest(c);
              return (
                <Link
                  key={c.id}
                  href={`/workspace?company=${c.id}`}
                  className="rounded-xl border border-line bg-surface p-4 hover:bg-surface-2/50"
                >
                  <div className="flex items-center gap-2 text-xs text-ink-3">
                    <span className="size-2 rounded-full" style={{ background: c.color }} />
                    <span className="num">{c.code}</span>
                    <span>{c.role}</span>
                  </div>
                  <p className="mt-1 font-semibold">{c.name}</p>
                  <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-ink-2">{c.feature}</p>
                  <p className="num mt-2 text-xs text-ink-3">
                    売上高 {formatMillionYen(l.revenue)} · 営業利益率 {l.operatingMargin}%
                  </p>
                </Link>
              );
            })}
          </div>
        </section>

        <section className="flex flex-col gap-3">
          <h2 className="text-sm font-semibold">サンプル質問（クリックでフルページ型で再生）</h2>
          <LandingSamples />
        </section>

        <footer className="border-t border-line pt-4 text-[11px] text-ink-3">
          掲載している企業・数値はすべて架空のものであり、実在の企業とは関係ありません。投資判断を目的としたものではありません。
        </footer>
      </main>
    </div>
  );
}
