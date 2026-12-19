const MAP_ROWS = [
  '000000000111111000',
  '000000001111111100',
  '000000001111111110',
  '000000111111111111',
  '001111111111111111',
  '001111111111111111',
  '000111111111111111',
  '001111111111111111',
  '001111111111111111',
  '011111111111111110',
  '011111111111111110',
  '011111111111111110',
  '011111111111111100',
  '111111111111111000',
  '111111111111110000',
  '111111111111110000',
  '011111111111000000',
  '011111111111000000',
  '000000011111000000',
  '000000011100000000',
] as const;

const CELL = 3;

export default function CeefaxLogo() {
  const width = MAP_ROWS[0].length * CELL;
  const height = MAP_ROWS.length * CELL;

  return (
    <span className="ceefax-logo">
      <svg
        className="ceefax-logo-map"
        viewBox={`0 0 ${width} ${height}`}
        width={width}
        height={height}
        aria-hidden="true"
        shapeRendering="crispEdges"
      >
        {MAP_ROWS.flatMap((row, y) =>
          [...row].flatMap((cell, x) =>
            cell === '1' ? (
              <rect
                key={`${x}-${y}`}
                x={x * CELL}
                y={y * CELL}
                width={CELL}
                height={CELL}
                fill="#00ffff"
              />
            ) : [],
          ),
        )}
      </svg>
      <span className="ceefax-logo-word">
        EAST ANGLIAN
        <br />
        SALES LTD
      </span>
    </span>
  );
}
