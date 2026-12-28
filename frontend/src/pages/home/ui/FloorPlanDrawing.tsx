import type { Shelf } from "@/entities/post";
import type { DrawingBox } from "@/shared/lib";
import { newestShelfFrame, planBooksOf, storageOf } from "../model/planShelf";
import { planSize } from "../model/planSize";
import * as styles from "./FloorPlan.css";

const gridX = [80, 440, 780, 1120];
const gridY = [80, 420, 680];
const dimensionY = 730;

function rectOf({ left, top, width, height }: DrawingBox) {
  return { x: left, y: top, width, height };
}

export function FloorPlanDrawing({ shelf }: { readonly shelf: Shelf | undefined }) {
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
        <rect x="548" y="258" width="324" height="124" rx="6" />
        <ellipse cx="480" cy="596" rx="140" ry="50" />
      </g>
      <rect x="85" y="290" width="95" height="125" fill="url(#tataki)" />
      <path className={styles.step} d="M180 290V415M85 290H180" />
      <g className={styles.furniture}>
        <rect x="96" y="403" width="76" height="12" />
        <path d="M115 403V415M134 403V415M153 403V415" />
        <rect x="310" y="396" width="104" height="18" rx="3" />
        <path d="M336 396V414M362 396V414M388 396V414" />
        <rect x="404" y="108" width="30" height="120" />
        <path d="M404 148H434M404 188H434" />
        <circle className={styles.lamp} cx="419" cy="128" r="5" />
        <rect x="790" y="94" width="220" height="42" />
        <circle cx="845" cy="156" r="13" />
        <circle cx="955" cy="156" r="13" />
        <circle className={styles.lamp} cx="900" cy="114" r="5" />
        <rect x="1062" y="180" width="44" height="140" />
        <circle cx="1038" cy="250" r="13" />
        <circle className={styles.lamp} cx="1084" cy="200" r="5" />
        <rect x="592" y="282" width="236" height="78" />
        <circle cx="572" cy="321" r="10" />
        <circle cx="848" cy="321" r="10" />
        <rect x="724" y="399" width="160" height="14" />
        <path d="M756 399V413M788 399V413M820 399V413M852 399V413" />
        <rect {...rectOf(newestShelfFrame)} />
        <path d="M500 448V472M518 448V472M500 456H518M500 464H518" />
        <path d="M752 471H768M752 506H768M752 541H768" />
        <rect x="384" y="586" width="192" height="36" />
        <circle cx="430" cy="570" r="11" />
        <circle cx="530" cy="570" r="11" />
        <circle className={styles.lamp} cx="480" cy="604" r="5" />
        <rect x="104" y="630" width="82" height="32" rx="6" />
        <path d="M112 643H178" />
        <rect x="862" y="640" width="58" height="34" />
        <path d="M870 654H912" />
        <rect x="1062" y="480" width="44" height="100" />
        <circle cx="1040" cy="530" r="12" />
        <circle className={styles.lamp} cx="1084" cy="560" r="5" />
        <rect x="1072" y="622" width="34" height="46" />
        <path d="M1078 640H1100" />
      </g>
      <LibraryShelves shelf={shelf} />
      <g className={styles.drawingOnTable}>
        <rect x="660" y="298" width="96" height="46" />
        <path d="M684 298V344M684 320H756M722 298V344" />
      </g>

      <g className={styles.window}>
        <path d="M200 75H340M200 80H340M200 85H340" />
        <path d="M780 75H1020M780 80H1020M780 85H1020" />
        <path d="M1115 180V320M1120 180V320M1125 180V320" />
        <path d="M380 675H600M380 680H600M380 685H600" />
      </g>

      <g className={styles.door}>
        <path d="M80 320H150" />
        <path className={styles.doorSwing} d="M150 320A70 70 0 0 1 80 390" />
        <path d="M440 290H510" />
        <path className={styles.doorSwing} d="M510 290A70 70 0 0 1 440 360" />
        <path d="M210 420V350" />
        <path className={styles.doorSwing} d="M210 350A70 70 0 0 1 280 420" />
        <path d="M640 420V490" />
        <path className={styles.doorSwing} d="M640 490A70 70 0 0 0 710 420" />
        <path d="M900 420V350" />
        <path className={styles.doorSwing} d="M900 350A70 70 0 0 1 970 420" />
        <path d="M780 590H850" />
        <path className={styles.doorSwing} d="M850 590A70 70 0 0 1 780 660" />
      </g>

      <g className={styles.outerWall}>
        <path d="M80 80H200 M340 80H780 M1020 80H1120" />
        <path d="M1120 80V180 M1120 320V680" />
        <path d="M80 680H380 M600 680H862 M920 680H1120" />
        <path d="M80 80V320 M80 390V680" />
      </g>
      <g className={styles.innerWall}>
        <path d="M440 80V290 M440 360V420" />
        <path d="M80 420H210 M280 420H640 M710 420H900 M970 420H1120" />
        <path d="M780 420V590 M780 660V680" />
      </g>

      <g className={styles.letter}>
        <rect x="878" y="696" width="26" height="17" />
        <path d="M878 697L891 706L904 697" />
      </g>
    </svg>
  );
}

function LibraryShelves({ shelf }: { readonly shelf: Shelf | undefined }) {
  return (
    <>
      {storageOf(shelf?.count ?? 1).map(({ frame, cells }) => (
        <g key={frame.left}>
          <rect className={styles.furniture} {...rectOf(frame)} />
          {cells.map((cell) => (
            <rect key={`${cell.left}-${cell.top}`} className={styles.fullShelf} data-full-shelf {...rectOf(cell)} />
          ))}
        </g>
      ))}
      {planBooksOf(shelf?.books ?? []).map(({ slug, ink, box }) => (
        <rect key={slug} className={styles.book[ink]} data-book={slug} {...rectOf(box)} />
      ))}
    </>
  );
}
