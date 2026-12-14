import React, { useMemo, useRef, useState } from 'react';
import * as topojson from 'topojson-client';
import { geoMercator, geoPath, geoGraticule } from 'd3-geo';
import { ZoomIn, ZoomOut, RotateCcw, Crosshair, Layers } from 'lucide-react';
import provincesTopo from '../data/skoreaProvinces.json';
import municipalitiesTopo from '../data/skoreaMunicipalities.json';

interface Props {
  selectedPoint: { lat: number; lng: number } | null;
  targetPoint?: { lat: number; lng: number; label: string; regionName: string } | null;
  isConfirmed: boolean;
  distanceKm?: number | null;
  onSelectPoint: (lat: number, lng: number) => void;
}

const SVG_WIDTH = 680;
const SVG_HEIGHT = 760;

// Subtle warm/cool neutral fills by province to make regional structure readable without labels
const PROVINCE_FILLS: Record<string, string> = {
  서울특별시: '#E2E8F0',
  경기도: '#EEF2F6',
  인천광역시: '#E6ECF2',
  강원특별자치도: '#E7EFEA',
  충청북도: '#F1EFE7',
  충청남도: '#ECEFE8',
  대전광역시: '#E2E8F0',
  세종특별자치시: '#E5EAEF',
  전북특별자치도: '#F0ECE6',
  전남광주통합특별시: '#E9EFEA',
  경상북도: '#EDEBE6',
  대구광역시: '#E4E7EC',
  경상남도: '#E8EDF1',
  부산광역시: '#E2E8F0',
  울산광역시: '#E5EAEF',
  제주특별자치도: '#EBF0EA',
};

export const KoreaInteractiveMap: React.FC<Props> = ({
  selectedPoint,
  targetPoint,
  isConfirmed,
  distanceKm,
  onSelectPoint,
}) => {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [showMuniBorders, setShowMuniBorders] = useState(true);
  const [hoverCoords, setHoverCoords] = useState<{ lat: number; lng: number } | null>(null);

  const dragState = useRef<{
    isDragging: boolean;
    startClientX: number;
    startClientY: number;
    startPanX: number;
    startPanY: number;
    movedPx: number;
  }>({
    isDragging: false,
    startClientX: 0,
    startClientY: 0,
    startPanX: 0,
    startPanY: 0,
    movedPx: 0,
  });

  const {
    provincesGeo,
    muniFeatures,
    projection,
    pathGenerator,
    graticulePath,
    kmPerSvgPixel,
  } = useMemo(() => {
    const pGeo = topojson.feature(
      provincesTopo as any,
      (provincesTopo as any).objects.skorea_provinces_2018_geo
    ) as any;

    const mGeo = topojson.feature(
      municipalitiesTopo as any,
      (municipalitiesTopo as any).objects.skorea_municipalities_2018_geo
    ) as any;

    const proj = geoMercator().fitExtent(
      [
        [32, 28],
        [SVG_WIDTH - 32, SVG_HEIGHT - 28],
      ],
      pGeo
    );

    const pathGen = geoPath(proj);
    const grat = geoGraticule().step([1, 1]);

    // Estimate horizontal km per base SVG pixel at 36.5°N
    const pA = proj([127.0, 36.5]) || [0, 0];
    const pB = proj([128.0, 36.5]) || [1, 0];
    const degLngKm = 111.32 * Math.cos((36.5 * Math.PI) / 180);
    const pxPerDeg = Math.abs(pB[0] - pA[0]) || 1;
    const kmPerPx = degLngKm / pxPerDeg;

    return {
      provincesGeo: pGeo,
      muniFeatures: mGeo.features as any[],
      projection: proj,
      pathGenerator: pathGen,
      graticulePath: pathGen(grat()) || '',
      kmPerSvgPixel: kmPerPx,
    };
  }, []);

  const clientToBaseSvg = (clientX: number, clientY: number): { x: number; y: number } | null => {
    const svg = svgRef.current;
    if (!svg) return null;
    const ctm = svg.getScreenCTM();
    if (!ctm) return null;
    const pt = svg.createSVGPoint();
    pt.x = clientX;
    pt.y = clientY;
    const transformed = pt.matrixTransform(ctm.inverse());
    return { x: transformed.x, y: transformed.y };
  };

  const baseSvgToMap = (svgX: number, svgY: number) => ({
    x: (svgX - pan.x) / zoom,
    y: (svgY - pan.y) / zoom,
  });

  const clampPan = (nextX: number, nextY: number, nextZoom: number) => {
    const minX = SVG_WIDTH * (1 - nextZoom) - 120;
    const maxX = 120;
    const minY = SVG_HEIGHT * (1 - nextZoom) - 120;
    const maxY = 120;
    return {
      x: Math.min(maxX, Math.max(minX, nextX)),
      y: Math.min(maxY, Math.max(minY, nextY)),
    };
  };

  const applyZoom = (factor: number, centerSvgX = SVG_WIDTH / 2, centerSvgY = SVG_HEIGHT / 2) => {
    setZoom((prevZoom) => {
      const nextZoom = Math.min(10, Math.max(1, prevZoom * factor));
      if (nextZoom === 1) {
        setPan({ x: 0, y: 0 });
        return 1;
      }
      setPan((prevPan) => {
        const mapX = (centerSvgX - prevPan.x) / prevZoom;
        const mapY = (centerSvgY - prevPan.y) / prevZoom;
        const nextPanX = centerSvgX - mapX * nextZoom;
        const nextPanY = centerSvgY - mapY * nextZoom;
        return clampPan(nextPanX, nextPanY, nextZoom);
      });
      return nextZoom;
    });
  };

  const resetView = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  };

  const handlePointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if (e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragState.current = {
      isDragging: true,
      startClientX: e.clientX,
      startClientY: e.clientY,
      startPanX: pan.x,
      startPanY: pan.y,
      movedPx: 0,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const svgPt = clientToBaseSvg(e.clientX, e.clientY);
    if (svgPt) {
      const mapPt = baseSvgToMap(svgPt.x, svgPt.y);
      const geo = projection.invert?.([mapPt.x, mapPt.y]);
      if (geo && geo[0] >= 123 && geo[0] <= 133 && geo[1] >= 32 && geo[1] <= 39.5) {
        setHoverCoords({ lng: geo[0], lat: geo[1] });
      } else {
        setHoverCoords(null);
      }
    }

    if (!dragState.current.isDragging) return;
    const dxClient = e.clientX - dragState.current.startClientX;
    const dyClient = e.clientY - dragState.current.startClientY;
    dragState.current.movedPx = Math.hypot(dxClient, dyClient);

    if (dragState.current.movedPx >= 5 && svgRef.current) {
      const rect = svgRef.current.getBoundingClientRect();
      const scaleX = SVG_WIDTH / (rect.width || SVG_WIDTH);
      const scaleY = SVG_HEIGHT / (rect.height || SVG_HEIGHT);
      const nextPan = clampPan(
        dragState.current.startPanX + dxClient * scaleX,
        dragState.current.startPanY + dyClient * scaleY,
        zoom
      );
      setPan(nextPan);
    }
  };

  const handlePointerUp = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!dragState.current.isDragging) return;
    const moved = dragState.current.movedPx;
    dragState.current.isDragging = false;

    if (moved < 5 && !isConfirmed) {
      const svgPt = clientToBaseSvg(e.clientX, e.clientY);
      if (!svgPt) return;
      const mapPt = baseSvgToMap(svgPt.x, svgPt.y);
      const geo = projection.invert?.([mapPt.x, mapPt.y]);
      if (geo) {
        const [lng, lat] = geo;
        if (lng >= 123.5 && lng <= 132.5 && lat >= 32.5 && lat <= 39.2) {
          onSelectPoint(lat, lng);
        }
      }
    }
  };

  const handleWheel = (e: React.WheelEvent<SVGSVGElement>) => {
    e.preventDefault();
    const svgPt = clientToBaseSvg(e.clientX, e.clientY);
    const factor = e.deltaY < 0 ? 1.25 : 0.8;
    if (svgPt) {
      applyZoom(factor, svgPt.x, svgPt.y);
    } else {
      applyZoom(factor);
    }
  };

  const selectedProjected = selectedPoint ? projection([selectedPoint.lng, selectedPoint.lat]) : null;
  const targetProjected =
    isConfirmed && targetPoint ? projection([targetPoint.lng, targetPoint.lat]) : null;

  // Scale bar calculation (~80 SVG px target)
  const rawKm = (80 / zoom) * kmPerSvgPixel;
  const niceSteps = [2, 5, 10, 20, 25, 50, 100, 150, 200];
  const scaleKm = niceSteps.find((s) => s >= rawKm * 0.75) || 100;
  const scaleBarPx = (scaleKm / kmPerSvgPixel) * zoom;

  const focusOnAnswer = () => {
    if (!targetProjected) return;
    const nextZoom = 3.2;
    const nextPan = clampPan(
      SVG_WIDTH / 2 - targetProjected[0] * nextZoom,
      SVG_HEIGHT / 2 - targetProjected[1] * nextZoom,
      nextZoom
    );
    setZoom(nextZoom);
    setPan(nextPan);
  };

  return (
    <div className="relative w-full h-full min-h-[500px] bg-[#EAF2FA] rounded-xl border border-slate-200 overflow-hidden select-none">
      {/* Top-left coordinate & control overlay */}
      <div className="absolute top-3 left-3 z-10 flex flex-wrap items-center gap-2 pointer-events-none">
        <div className="px-2.5 py-1.5 bg-white/90 backdrop-blur-xs border border-slate-200/90 rounded-lg text-[11px] font-medium text-slate-700 shadow-xs flex items-center gap-2 pointer-events-auto">
          <Crosshair className="w-3.5 h-3.5 text-sky-600" />
          <span className="font-mono-num">
            {hoverCoords
              ? `${hoverCoords.lat.toFixed(3)}°N, ${hoverCoords.lng.toFixed(3)}°E`
              : '지도 위를 클릭해 핀을 꽂으세요'}
          </span>
        </div>

        <button
          type="button"
          onClick={() => setShowMuniBorders((prev) => !prev)}
          className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border shadow-xs flex items-center gap-1.5 transition-colors pointer-events-auto cursor-pointer ${
            showMuniBorders
              ? 'bg-slate-900 text-white border-slate-900'
              : 'bg-white/90 text-slate-700 border-slate-200 hover:bg-white'
          }`}
        >
          <Layers className="w-3.5 h-3.5" />
          <span>시·군 경계</span>
        </button>
      </div>

      {/* Top-right Zoom Controls */}
      <div className="absolute top-3 right-3 z-10 flex flex-col gap-1.5">
        <button
          type="button"
          onClick={() => applyZoom(1.4)}
          title="확대"
          className="w-9 h-9 bg-white/95 hover:bg-white border border-slate-200 rounded-lg shadow-xs flex items-center justify-center text-slate-700 transition-colors cursor-pointer"
        >
          <ZoomIn className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={() => applyZoom(0.7)}
          title="축소"
          className="w-9 h-9 bg-white/95 hover:bg-white border border-slate-200 rounded-lg shadow-xs flex items-center justify-center text-slate-700 transition-colors cursor-pointer"
        >
          <ZoomOut className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={resetView}
          title="전체 보기"
          className="w-9 h-9 bg-white/95 hover:bg-white border border-slate-200 rounded-lg shadow-xs flex items-center justify-center text-slate-700 transition-colors cursor-pointer"
        >
          <RotateCcw className="w-4 h-4" />
        </button>
      </div>

      {/* Bottom-left Scale Bar & Legend */}
      <div className="absolute bottom-3 left-3 z-10 flex flex-col gap-1.5 pointer-events-none">
        <div className="px-2.5 py-1.5 bg-white/90 backdrop-blur-xs border border-slate-200 rounded-lg shadow-xs">
          <div className="flex items-center gap-2">
            <div
              className="h-1.5 border-x border-b border-slate-800"
              style={{ width: `${Math.max(24, Math.min(140, scaleBarPx))}px` }}
            />
            <span className="text-[11px] font-mono-num font-semibold text-slate-700">
              {scaleKm} km
            </span>
          </div>
        </div>
      </div>

      {/* Bottom-right Zoom-to-answer button after confirm */}
      {isConfirmed && targetPoint && (
        <div className="absolute bottom-3 right-3 z-10">
          <button
            type="button"
            onClick={focusOnAnswer}
            className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-lg shadow-sm transition-colors cursor-pointer"
          >
            {targetPoint.label} 위치로 확대
          </button>
        </div>
      )}

      {/* Interactive SVG Map */}
      <svg
        ref={svgRef}
        viewBox={`0 0 ${SVG_WIDTH} ${SVG_HEIGHT}`}
        className={`w-full h-full touch-none ${isConfirmed ? 'cursor-grab active:cursor-grabbing' : 'cursor-crosshair'}`}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={() => setHoverCoords(null)}
        onWheel={handleWheel}
      >
        {/* Ocean Background */}
        <rect x={0} y={0} width={SVG_WIDTH} height={SVG_HEIGHT} fill="#E6F0FA" />

        <g transform={`translate(${pan.x}, ${pan.y}) scale(${zoom})`}>
          {/* Latitude / Longitude Graticule */}
          <path
            d={graticulePath}
            fill="none"
            stroke="#CBDDF0"
            strokeWidth={0.7 / zoom}
            strokeDasharray={`${3 / zoom} ${3 / zoom}`}
          />

          {/* Province polygons */}
          {provincesGeo.features.map((feat: any, idx: number) => {
            const pName = feat.properties?.name || '';
            return (
              <path
                key={`prov-${idx}`}
                d={pathGenerator(feat) || ''}
                fill={PROVINCE_FILLS[pName] || '#ECEFF3'}
                stroke="#94A3B8"
                strokeWidth={0.9 / zoom}
                strokeLinejoin="round"
              />
            );
          })}

          {/* Municipal borders & highlighted target municipality */}
          {muniFeatures.map((feat: any, idx: number) => {
            const mName: string = feat.properties?.name || '';
            const isTargetMuni =
              isConfirmed &&
              targetPoint &&
              (mName === targetPoint.regionName || mName.startsWith(targetPoint.regionName));

            if (!showMuniBorders && !isTargetMuni) return null;

            return (
              <path
                key={`muni-${idx}`}
                d={pathGenerator(feat) || ''}
                fill={isTargetMuni ? 'rgba(16, 185, 129, 0.28)' : 'transparent'}
                stroke={isTargetMuni ? '#059669' : '#CBD5E1'}
                strokeWidth={(isTargetMuni ? 1.6 : 0.45) / zoom}
                strokeLinejoin="round"
              />
            );
          })}

          {/* Re-stroke Province borders cleanly on top */}
          {provincesGeo.features.map((feat: any, idx: number) => (
            <path
              key={`prov-border-${idx}`}
              d={pathGenerator(feat) || ''}
              fill="none"
              stroke="#64748B"
              strokeWidth={1.0 / zoom}
              strokeLinejoin="round"
              pointerEvents="none"
            />
          ))}

          {/* Connecting line between student pin and actual office pin */}
          {isConfirmed && selectedProjected && targetProjected && (
            <g pointerEvents="none">
              <line
                x1={selectedProjected[0]}
                y1={selectedProjected[1]}
                x2={targetProjected[0]}
                y2={targetProjected[1]}
                stroke="#0F172A"
                strokeWidth={1.8 / zoom}
                strokeDasharray={`${4 / zoom} ${3 / zoom}`}
              />
              {typeof distanceKm === 'number' && (
                <g
                  transform={`translate(${(selectedProjected[0] + targetProjected[0]) / 2}, ${
                    (selectedProjected[1] + targetProjected[1]) / 2
                  }) scale(${1 / zoom})`}
                >
                  <rect
                    x={-34}
                    y={-11}
                    width={68}
                    height={22}
                    rx={6}
                    fill="#0F172A"
                  />
                  <text
                    x={0}
                    y={4}
                    textAnchor="middle"
                    fill="#FFFFFF"
                    fontSize={11}
                    fontWeight="700"
                    style={{ fontFamily: 'JetBrains Mono, monospace' }}
                  >
                    {distanceKm.toFixed(1)} km
                  </text>
                </g>
              )}
            </g>
          )}

          {/* Student Selected Pin */}
          {selectedProjected && (
            <g
              transform={`translate(${selectedProjected[0]}, ${selectedProjected[1]}) scale(${1 / zoom})`}
              pointerEvents="none"
            >
              <circle cx={0} cy={0} r={11} fill="rgba(2, 132, 199, 0.2)" />
              <path
                d="M0,-22 C-6.5,-22 -11,-17 -11,-10.5 C-11,-4 0,0 0,0 C0,0 11,-4 11,-10.5 C11,-17 6.5,-22 0,-22 Z"
                fill="#0284C7"
                stroke="#FFFFFF"
                strokeWidth={2}
              />
              <circle cx={0} cy={-11} r={3.8} fill="#FFFFFF" />
              <g transform="translate(0, -28)">
                <rect x={-28} y={-14} width={56} height={17} rx={4} fill="#0369A1" />
                <text
                  x={0}
                  y={-2.5}
                  textAnchor="middle"
                  fill="#FFFFFF"
                  fontSize={10}
                  fontWeight="700"
                >
                  내 선택
                </text>
              </g>
            </g>
          )}

          {/* Actual City/County Office Pin */}
          {isConfirmed && targetProjected && targetPoint && (
            <g
              transform={`translate(${targetProjected[0]}, ${targetProjected[1]}) scale(${1 / zoom})`}
              pointerEvents="none"
            >
              <circle cx={0} cy={0} r={12} fill="rgba(5, 150, 105, 0.25)" />
              <path
                d="M0,-24 C-7,-24 -12,-18.5 -12,-11.5 C-12,-4.5 0,0 0,0 C0,0 12,-4.5 12,-11.5 C12,-18.5 7,-24 0,-24 Z"
                fill="#059669"
                stroke="#FFFFFF"
                strokeWidth={2}
              />
              <circle cx={0} cy={-12} r={4} fill="#FFFFFF" />
              <g transform="translate(0, 18)">
                <rect
                  x={-(targetPoint.label.length * 5.8 + 14) / 2}
                  y={-10}
                  width={targetPoint.label.length * 5.8 + 14}
                  height={18}
                  rx={4}
                  fill="#065F46"
                />
                <text
                  x={0}
                  y={2.5}
                  textAnchor="middle"
                  fill="#FFFFFF"
                  fontSize={10}
                  fontWeight="700"
                >
                  {targetPoint.label}
                </text>
              </g>
            </g>
          )}
        </g>
      </svg>
    </div>
  );
};
