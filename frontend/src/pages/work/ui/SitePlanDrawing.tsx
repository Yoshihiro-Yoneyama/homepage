import { sitePlanSize } from "../model/sitePlan";
import * as styles from "./SitePlan.css";

const gridX = [40, 240, 600, 960];
const dimensionY = 404;

// Where each container lives in the house: a small caps tag, the container's name and what it does.
const rooms = [
  { x: 60, y: 70, tag: "ENTRANCE", name: "traefik", note: "入口で振り分ける" },
  { x: 330, y: 130, tag: "HALL", name: "web / nginx", note: "画面を配る" },
  { x: 480, y: 230, tag: "OFFICE", name: "backend", note: "Spring Boot" },
  { x: 680, y: 250, tag: "ARCHIVE", name: "postgres", note: "記録を保管する" },
  { x: 640, y: 70, tag: "WATCH ROOM", name: "monitoring", note: "見張る" },
];

const label =
  "このサイトの構成を建物の平面図にしたもの。入口の traefik から、画面を配る web と、backend に分かれ、backend の奥に postgres の保管庫がある。見張り部屋に monitoring がある。家具はそれぞれの仕組みを表し、番号に触れると意味が出る";

export function SitePlanDrawing() {
  return (
    <svg
      className={styles.drawing}
      role="img"
      aria-label={label}
      viewBox={`0 0 ${sitePlanSize.width} ${sitePlanSize.height}`}
      fill="none"
    >
      <g className={styles.axis}>
        {gridX.map((x) => (
          <path key={x} d={`M${x} 14V400`} />
        ))}
      </g>
      <g className={styles.annotation}>
        {gridX.flatMap((start, index) => {
          const end = gridX[index + 1];
          if (end === undefined) {
            return [];
          }
          return [
            <g key={start}>
              <path
                d={`M${start} ${dimensionY}H${end}M${start - 3} ${dimensionY + 3}L${start + 3} ${dimensionY - 3}M${end - 3} ${dimensionY + 3}L${end + 3} ${dimensionY - 3}`}
              />
              <text x={(start + end) / 2} y={dimensionY + 13}>
                {((end - start) * 10).toLocaleString("en-US")}
              </text>
            </g>,
          ];
        })}
      </g>

      <g className={styles.furniture}>
        <rect x="110" y="280" width="100" height="26" />
        <circle cx="160" cy="324" r="9" />
        <rect x="330" y="52" width="180" height="30" />
        <rect x="300" y="330" width="70" height="36" />
        <circle cx="335" cy="312" r="9" />
        <rect x="410" y="330" width="120" height="36" />
        <circle cx="435" cy="312" r="9" />
        <circle cx="470" cy="312" r="9" />
        <circle cx="505" cy="312" r="9" />
        <rect x="720" y="358" width="220" height="16" />
        <rect x="938" y="212" width="16" height="120" />
        <rect x="750" y="52" width="120" height="36" />
        <rect x="764" y="56" width="92" height="16" />
        <circle cx="810" cy="104" r="9" />
      </g>

      <g className={styles.window}>
        <path d="M90 36H190M90 40H190M90 44H190" />
        <path d="M340 36H500M340 40H500M340 44H500" />
        <path d="M720 36H880M720 40H880M720 44H880" />
        <path d="M300 376H520M300 380H520M300 384H520" />
      </g>

      <g className={styles.door}>
        <path d="M40 170H110" />
        <path className={styles.doorSwing} d="M110 170A70 70 0 0 1 40 240" />
        <path d="M240 90H300" />
        <path className={styles.doorSwing} d="M300 90A60 60 0 0 1 240 150" />
        <path d="M240 260H300" />
        <path className={styles.doorSwing} d="M300 260A60 60 0 0 1 240 320" />
        <path d="M600 260H660" />
        <path className={styles.doorSwing} d="M660 260A60 60 0 0 1 600 320" />
        <path d="M640 200V140" />
        <path className={styles.doorSwing} d="M640 140A60 60 0 0 1 700 200" />
      </g>

      <g className={styles.outerWall}>
        <path d="M40 40H90 M190 40H340 M500 40H720 M880 40H960" />
        <path d="M960 40V380" />
        <path d="M40 380H300 M520 380H960" />
        <path d="M40 40V170 M40 240V380" />
      </g>
      <g className={styles.innerWall}>
        <path d="M240 40V90 M240 150V260 M240 320V380" />
        <path d="M240 200H600 M600 200H640 M700 200H960" />
        <path d="M600 40V200" />
        <path d="M600 200V260 M600 320V380" />
      </g>

      <g className={styles.boundary}>
        <rect x="20" y="20" width="960" height="380" />
        <text x="964" y="34">
          RASPBERRY PI 5
        </text>
      </g>

      {rooms.map((room) => (
        <g key={room.tag}>
          <text className={styles.roomTag} x={room.x} y={room.y}>
            {room.tag}
          </text>
          <text className={styles.roomName} x={room.x} y={room.y + 22}>
            {room.name}
          </text>
          <text className={styles.roomNote} x={room.x} y={room.y + 42}>
            {room.note}
          </text>
        </g>
      ))}

      <path className={styles.arrival} d="M0 205H40M8 199L0 205L8 211" />
    </svg>
  );
}
