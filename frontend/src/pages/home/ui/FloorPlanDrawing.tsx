import { planSize } from "../model/planSize";
import * as styles from "./FloorPlan.css";

const gridX = [80, 360, 820, 1120];
const gridY = [80, 460, 680];
const dimensionY = 730;

export function FloorPlanDrawing() {
  return (
    <svg className={styles.drawing} aria-hidden="true" viewBox={`0 0 ${planSize.width} ${planSize.height}`} fill="none">
      <g className={styles.axis}>
        {gridX.map((x) => (
          <path key={x} d={`M${x} 30V710`} />
        ))}
        {gridY.map((y) => (
          <path key={y} d={`M30 ${y}H1170`} />
        ))}
      </g>
      <g className={styles.annotation}>
        {gridX.map((x, index) => (
          <g key={x}>
            <circle cx={x} cy={22} r={14} />
            <text x={x} y={27}>
              X{index + 1}
            </text>
          </g>
        ))}
        {gridY.map((y, index) => (
          <g key={y}>
            <circle cx={22} cy={y} r={14} />
            <text x={22} y={y + 5}>
              Y{index + 1}
            </text>
          </g>
        ))}
        {gridX.flatMap((start, index) => {
          const end = gridX[index + 1];
          if (end === undefined) {
            return [];
          }
          return [
            <g key={start}>
              <path
                d={`M${start} ${dimensionY}H${end}M${start - 4} ${dimensionY + 4}L${start + 4} ${dimensionY - 4}M${end - 4} ${dimensionY + 4}L${end + 4} ${dimensionY - 4}`}
              />
              <text x={(start + end) / 2} y={dimensionY - 6}>
                {((end - start) * 10).toLocaleString("en-US")}
              </text>
            </g>,
          ];
        })}
      </g>

      <defs>
        <pattern id="tataki" width="8" height="8" patternUnits="userSpaceOnUse">
          <circle className={styles.tatakiDot} cx="2" cy="2" r="0.9" />
          <circle className={styles.tatakiDot} cx="6" cy="6" r="0.9" />
        </pattern>
      </defs>
      <g className={styles.rug}>
        <rect x="452" y="318" width="176" height="100" rx="6" />
        <ellipse cx="340" cy="618" rx="120" ry="44" />
        <rect x="830" y="228" width="88" height="66" rx="6" />
      </g>
      <rect x="85" y="330" width="95" height="125" fill="url(#tataki)" />
      <path className={styles.step} d="M180 330V455M85 330H180" />
      <g className={styles.furniture}>
        <rect x="96" y="443" width="76" height="12" />
        <path d="M115 443V455M134 443V455M153 443V455" />
        <rect x="334" y="382" width="20" height="66" rx="3" />
        <path d="M344 382V448" />
        <rect x="640" y="94" width="160" height="40" />
        <circle cx="690" cy="152" r="13" />
        <circle cx="760" cy="152" r="13" />
        <rect x="796" y="190" width="14" height="90" />
        <path d="M796 220H810M796 250H810" />
        <circle cx="790" cy="205" r="2" />
        <circle cx="790" cy="235" r="2" />
        <circle cx="790" cy="265" r="2" />
        <rect x="476" y="336" width="128" height="64" />
        <circle cx="462" cy="368" r="10" />
        <circle cx="618" cy="368" r="10" />
        <circle className={styles.lamp} cx="714" cy="114" r="5" />
        <rect x="1062" y="215" width="44" height="130" />
        <circle cx="1038" cy="280" r="13" />
        <circle className={styles.lamp} cx="1084" cy="236" r="5" />
        <rect x="1000" y="94" width="104" height="18" />
        <path d="M1000 103H1104" />
        <rect x="838" y="240" width="46" height="44" rx="10" />
        <path d="M838 252H884" />
        <circle className={styles.lamp} cx="904" cy="252" r="6" />
        <rect x="300" y="472" width="260" height="16" />
        <path d="M300 480H560" />
        <rect x="572" y="480" width="16" height="70" />
        <path d="M476 488V512M494 488V512M476 496H494M476 504H494" />
        <rect x="250" y="612" width="180" height="36" />
        <circle cx="290" cy="596" r="11" />
        <circle cx="390" cy="596" r="11" />
        <circle className={styles.lamp} cx="340" cy="628" r="5" />
        <rect x="100" y="630" width="74" height="30" rx="6" />
        <path d="M108 642H166" />
        <rect x="676" y="612" width="68" height="56" />
        <path d="M676 626H744M676 640H744M676 654H744" />
        <rect x="752" y="636" width="24" height="32" />
        <rect x="1076" y="612" width="30" height="44" />
        <path d="M1080 630H1102" />
        <rect x="1062" y="500" width="44" height="80" />
        <circle cx="1040" cy="540" r="12" />
        <circle className={styles.lamp} cx="1084" cy="560" r="5" />
      </g>
      <circle className={styles.led} cx="736" cy="619" r="3" />

      <g className={styles.window}>
        <path d="M160 75H280M160 80H280M160 85H280" />
        <path d="M620 75H800M620 80H800M620 85H800" />
        <path d="M1115 220V340M1120 220V340M1125 220V340" />
        <path d="M200 675H440M200 680H440M200 685H440" />
      </g>

      <g className={styles.door}>
        <path d="M80 370H150" />
        <path className={styles.doorSwing} d="M150 370A70 70 0 0 1 80 440" />
        <path d="M360 300H430" />
        <path className={styles.doorSwing} d="M430 300A70 70 0 0 1 360 370" />
        <path d="M180 460V390" />
        <path className={styles.doorSwing} d="M180 390A70 70 0 0 1 250 460" />
        <path d="M680 460V390" />
        <path className={styles.doorSwing} d="M680 390A70 70 0 0 1 750 460" />
        <path d="M820 300H890" />
        <path className={styles.doorSwing} d="M890 300A70 70 0 0 1 820 370" />
        <path d="M820 600H890" />
        <path className={styles.doorSwing} d="M890 600A70 70 0 0 1 820 670" />
        <path d="M920 380V310" />
        <path className={styles.doorSwing} d="M920 310A70 70 0 0 1 990 380" />
        <path d="M600 560H530" />
        <path className={styles.doorSwing} d="M530 560A70 70 0 0 0 600 630" />
      </g>

      <g className={styles.outerWall}>
        <path d="M80 80H160 M280 80H620 M800 80H1120" />
        <path d="M1120 80V220 M1120 340V680" />
        <path d="M80 680H200 M440 680H1120" />
        <path d="M80 80V370 M80 440V680" />
      </g>
      <g className={styles.innerWall}>
        <path d="M360 80V300 M360 370V460" />
        <path d="M80 460H180 M250 460H680 M750 460H820" />
        <path d="M820 80V300 M820 370V600 M820 670V680" />
        <path d="M820 380H920 M990 380H1120" />
        <path d="M600 460V560 M600 630V680" />
      </g>

      <g className={styles.incoming}>
        <path d="M764 668V700H826" />
        <path d="M759 677L764 668L769 677" />
        <text x={832} y={704}>
          Cloudflare
        </text>
      </g>
      <g className={styles.outgoing}>
        <path className={styles.dashed} d="M710 668V716H826" />
        <path d="M820 712L827 716L820 720" />
        <text x={832} y={720}>
          R2 backup
        </text>
      </g>
    </svg>
  );
}
