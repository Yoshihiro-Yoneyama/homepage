// The site plan drawing's viewBox. Marker positions are written in its coordinates.
export const sitePlanSize = { width: 1000, height: 425 } as const;

export type Marker = {
  readonly number: number;
  readonly furniture: string;
  readonly meaning: string;
  readonly x: number;
  readonly y: number;
};

// Each yellow number sits on a piece of furniture in the drawing and says which mechanism it stands for.
export const markers: readonly Marker[] = [
  { number: 1, furniture: "受付の机", meaning: "traefik: 行き先を振り分ける", x: 160, y: 270 },
  { number: 2, furniture: "カウンター", meaning: "nginx: 画面を配る", x: 420, y: 96 },
  { number: 3, furniture: "書く机", meaning: "Command: 書くのは管理者だけ", x: 335, y: 350 },
  { number: 4, furniture: "読む机", meaning: "Query: 読むのは誰でも", x: 470, y: 350 },
  { number: 5, furniture: "長い書架", meaning: "イベントストア: 追記していく", x: 830, y: 342 },
  { number: 6, furniture: "短い書架", meaning: "読み取りモデル: 読む用の写し", x: 922, y: 272 },
  { number: 7, furniture: "画面", meaning: "monitoring: 状態を見張る", x: 886, y: 70 },
];

export function markerName(marker: Marker): string {
  return `${marker.number} ${marker.furniture}、${marker.meaning}`;
}
