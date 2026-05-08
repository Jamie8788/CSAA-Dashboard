/* global React, L */
const { useState, useEffect, useRef, useMemo, useCallback } = React;

// MEDICINE WHEEL
const DIRECTION = {
  East:          { color: '#d4a017', deep: '#8c6614', soft: '#f1d97a', label: 'East · Waabanong',  season: 'Spring',  medicine: 'Tobacco · Asemaa', stage: 'Infancy / New beginnings', element: 'Fire / Sun' },
  South:         { color: '#b8351e', deep: '#7a1f10', soft: '#e08470', label: 'South · Zhaawanong', season: 'Summer',  medicine: 'Cedar · Giizhik',   stage: 'Youth · Adolescence',      element: 'Water · Wind' },
  West:          { color: '#1a1612', deep: '#000',    soft: '#5a4f40', label: 'West · Ningaabii\u2019anong', season: 'Autumn', medicine: 'Sage · Mashkodewashk', stage: 'Adulthood',          element: 'Earth · Thunder' },
  North:         { color: '#cabd9c', deep: '#8a7c66', soft: '#fbf6ec', label: 'North · Giiwedinong', season: 'Winter',  medicine: 'Sweetgrass · Wiingashk', stage: 'Elders · Wisdom',     element: 'Air · Stars' },
  AllDirections: { color: '#6b4358', deep: '#3d2433', soft: '#9d7388', label: 'All Directions', season: 'All seasons', medicine: 'Bridge organizations', stage: 'Service across communities', element: 'Connection' },
};
// Alias 'Central' (used by enrichRaw for partners) to AllDirections
DIRECTION.Central = DIRECTION.AllDirections;
window.DIRECTION = DIRECTION;
window.dirOf = (c) => DIRECTION[c.direction] || DIRECTION.AllDirections;

const TILE_LAYERS = {
  parchment: {
    name: 'Parchment',
    url: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
    attr: '\u00a9 OpenStreetMap contributors',
    filter: 'sepia(0.55) saturate(0.7) contrast(0.95) brightness(1.05) hue-rotate(-8deg)',
  },
  satellite: {
    name: 'Satellite',
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    attr: 'Tiles \u00a9 Esri \u2014 Source: Esri, i-cubed, USDA, USGS, AEX, GeoEye, Getmapping, Aerogrid, IGN, IGP',
    filter: 'none',
  },
  topo: {
    name: 'Terrain',
    url: 'https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png',
    attr: 'Map data: \u00a9 OpenStreetMap contributors, SRTM | Map style: \u00a9 OpenTopoMap (CC-BY-SA)',
    filter: 'sepia(0.2) saturate(0.85)',
  },
  dark: {
    name: 'Night',
    url: 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png',
    attr: '\u00a9 OpenStreetMap, \u00a9 CARTO',
    filter: 'none',
  },
};

function CanadaMap({ communities, allCommunities, selectedId, onSelect, onHover, hoveredId }) {
  const mapRef = useRef(null);
  const containerRef = useRef(null);
  const tileRef = useRef(null);
  const clusterRef = useRef(null);
  const markersRef = useRef(new Map());
  const [tileKey, setTileKey] = useState('parchment');
  const [showWheel, setShowWheel] = useState(true);
  const [activeDir, setActiveDir] = useState(null);
  const [tip, setTip] = useState(null);
  const [ready, setReady] = useState(false);

  // ============= INIT MAP =============
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;
    if (typeof L === 'undefined') {
      // Wait for Leaflet to load
      const checkInterval = setInterval(() => {
        if (typeof L !== 'undefined') {
          clearInterval(checkInterval);
          setReady(prev => !prev);
        }
      }, 100);
      return () => clearInterval(checkInterval);
    }

    const map = L.map(containerRef.current, {
      center: [54.5, -88.5],
      zoom: 5,
      minZoom: 3,
      maxZoom: 14,
      zoomControl: false,
      attributionControl: true,
      preferCanvas: false,
      scrollWheelZoom: true,
      worldCopyJump: true,
    });
    mapRef.current = map;

    // Custom zoom in bottom-right
    L.control.zoom({ position: 'bottomright' }).addTo(map);
    L.control.scale({ position: 'bottomleft', imperial: false }).addTo(map);

    // Initial tile layer
    const tl = TILE_LAYERS[tileKey];
    tileRef.current = L.tileLayer(tl.url, { attribution: tl.attr, maxZoom: 18, subdomains: 'abc' }).addTo(map);
    map.getContainer().style.background = '#1a1612';
    setTimeout(() => applyTileFilter(tileKey), 50);

    // Cluster group with custom icon
    const cluster = L.markerClusterGroup({
      maxClusterRadius: 55,
      spiderfyOnMaxZoom: true,
      showCoverageOnHover: false,
      animate: true,
      animateAddingMarkers: false,
      iconCreateFunction: (c) => {
        const count = c.getChildCount();
        const size = count < 5 ? 36 : count < 15 ? 44 : count < 40 ? 54 : 64;
        return L.divIcon({
          className: 'cluster-icon',
          html: `<div class="cluster-bubble" style="width:${size}px;height:${size}px"><span class="n">${count}</span></div>`,
          iconSize: [size, size],
        });
      },
    });
    clusterRef.current = cluster;
    map.addLayer(cluster);

    setReady(r => !r);
    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, []);

  function applyTileFilter(key) {
    const pane = mapRef.current?.getPane('tilePane');
    if (pane) pane.style.filter = TILE_LAYERS[key].filter;
  }

  // ============= TILE SWITCH =============
  useEffect(() => {
    if (!mapRef.current || !tileRef.current) return;
    const tl = TILE_LAYERS[tileKey];
    mapRef.current.removeLayer(tileRef.current);
    tileRef.current = L.tileLayer(tl.url, { attribution: tl.attr, maxZoom: 18, subdomains: 'abc' }).addTo(mapRef.current);
    applyTileFilter(tileKey);
  }, [tileKey]);

  // ============= AUTO-FIT to communities on first marker render =============
  const didFitRef = useRef(false);

  // ============= MARKERS =============
  useEffect(() => {
    if (!clusterRef.current || !mapRef.current) return;
    const cluster = clusterRef.current;
    cluster.clearLayers();
    markersRef.current.clear();

    const visibleIds = new Set(communities.map(c => c.id));
    const markers = [];

    allCommunities.forEach(c => {
      if (c.lat == null || c.lng == null) return;
      const isVisible = visibleIds.has(c.id);
      const dir = c.direction || 'AllDirections';
      const dirInfo = DIRECTION[dir];
      const dimmed = activeDir && dir !== activeDir;
      const opacity = isVisible ? (dimmed ? 0.25 : 1) : 0.18;

      const html = `
        <div class="marker-pin ${isVisible ? 'visible' : 'muted'} dir-${dir}" style="opacity:${opacity}">
          <div class="pin-pulse" style="background:${dirInfo.color}"></div>
          <div class="pin-core" style="background:${dir==='North'?'#fbf6ec':dirInfo.color};border-color:${dir==='North'?'#8a7c66':'#fbf6ec'}"></div>
          <span class="pin-mark" style="color:${dir==='North'?'#1a1612':'#fbf6ec'}">${c.mark || ''}</span>
        </div>`;
      const icon = L.divIcon({ className: 'community-icon', html, iconSize: [22, 22], iconAnchor: [11, 11] });
      const m = L.marker([c.lat, c.lng], { icon, opacity: 1, riseOnHover: true });

      m.on('click', (e) => {
        L.DomEvent.stopPropagation(e);
        onSelect(c.id);
      });
      m.on('mouseover', () => {
        onHover && onHover(c.id);
        const point = mapRef.current.latLngToContainerPoint([c.lat, c.lng]);
        setTip({ id: c.id, x: point.x, y: point.y, community: c });
      });
      m.on('mouseout', () => {
        onHover && onHover(null);
        setTip(null);
      });

      markersRef.current.set(c.id, m);
      markers.push(m);
    });

    cluster.addLayers(markers);

    // Auto-fit once on first render with markers
    if (!didFitRef.current && markers.length) {
      didFitRef.current = true;
      const withCoords = allCommunities.filter(c => c.lat != null && c.lng != null);
      if (withCoords.length) {
        const bounds = L.latLngBounds(withCoords.map(c => [c.lat, c.lng]));
        setTimeout(() => mapRef.current && mapRef.current.fitBounds(bounds.pad(0.12), { animate: false }), 60);
      }
    }
  }, [communities, allCommunities, activeDir]);

  // ============= FLY TO SELECTED =============
  useEffect(() => {
    if (!mapRef.current || !selectedId) return;
    const c = allCommunities.find(x => x.id === selectedId);
    if (!c || c.lat == null) return;
    mapRef.current.flyTo([c.lat, c.lng], Math.max(7, mapRef.current.getZoom()), { duration: 1.0 });
  }, [selectedId]);

  function setDir(d) {
    setActiveDir(prev => prev === d ? null : d);
    // Fit to direction extent
    if (d && mapRef.current) {
      const inDir = allCommunities.filter(c => (c.direction||'AllDirections') === d && c.lat != null);
      if (inDir.length) {
        const bounds = L.latLngBounds(inDir.map(c => [c.lat, c.lng]));
        mapRef.current.flyToBounds(bounds.pad(0.25), { duration: 0.9 });
      }
    } else if (mapRef.current) {
      mapRef.current.flyTo([54.5, -88.5], 5, { duration: 0.9 });
    }
  }

  function fitAll() {
    if (!mapRef.current) return;
    const withCoords = allCommunities.filter(c => c.lat != null);
    if (!withCoords.length) return;
    const bounds = L.latLngBounds(withCoords.map(c => [c.lat, c.lng]));
    mapRef.current.flyToBounds(bounds.pad(0.1), { duration: 0.8 });
  }

  const projected = allCommunities.filter(c => c.lat != null);
  const byDir = useMemo(() => {
    const g = { East: [], South: [], West: [], North: [], AllDirections: [] };
    projected.forEach(p => { const d = p.direction || 'AllDirections'; if (g[d]) g[d].push(p); });
    return g;
  }, [projected]);

  return (
    <div className="map-wrap">
      <div ref={containerRef} className="leaflet-container-wrap"></div>

      <div className="map-overlay map-eyebrow">
        <span className="sub">Atlas · 01</span>
        <span className="title">Communities across Turtle Island</span>
        <span className="sub">{communities.length} of {allCommunities.length} shown · {projected.length} mapped</span>
      </div>

      {/* Tile layer switcher */}
      <div className="map-overlay tile-switch">
        <span className="ts-label">Basemap</span>
        {Object.entries(TILE_LAYERS).map(([k, v]) => (
          <button key={k} className={tileKey===k?'on':''} onClick={() => setTileKey(k)}>{v.name}</button>
        ))}
      </div>

      <button className="map-fit-all" onClick={fitAll} title="Fit all communities">⤢ Fit all</button>
      {!showWheel && (
        <button className="map-wheel-toggle" onClick={() => setShowWheel(true)} title="Show medicine wheel">
          ◉ Medicine wheel
        </button>
      )}
      {showWheel && <MedicineWheelOverlay activeDir={activeDir} setDir={setDir} onClose={() => setShowWheel(false)} />}

      <DirectionLegend activeDir={activeDir} setDir={setDir} byDir={byDir} />

      {tip && tip.community && (
        <div className="map-tooltip" style={{ left: tip.x, top: tip.y }}>
          <div className="name">{tip.community.name.trim()}</div>
          <div className="meta">
            {DIRECTION[tip.community.direction || 'AllDirections'].label.split(' · ')[0]}
            {tip.community.population ? ` · ${tip.community.population.toLocaleString()} ppl` : ''}
            {tip.community.orgType !== 'Community' ? ` · ${tip.community.orgType}` : ''}
          </div>
          <div className="pillars">
            {[
              ['hasPhysical', '#b8351e'],
              ['hasMental', '#1a1612'],
              ['hasSpiritual', '#d4a017'],
              ['hasEmotional', '#6b8d6b'],
            ].map(([k, color], i) => (
              <span key={i} className="dot" style={{ background: tip.community[k] ? color : 'rgba(255,255,255,.18)' }}></span>
            ))}
          </div>
          <div className="hint">Click for details</div>
        </div>
      )}

      <div className="map-overlay map-counter">
        <span className="num">{communities.length}</span>
        <span>showing</span>
      </div>
    </div>
  );
}

// Medicine wheel SVG overlay — sits in top-right of map, dismissable
function MedicineWheelOverlay({ activeDir, setDir, onClose }) {
  const dirs = [
    { key: 'East',  angle: 0,   label: 'East',  color: '#d4a017' },
    { key: 'South', angle: 90,  label: 'South', color: '#b8351e' },
    { key: 'West',  angle: 180, label: 'West',  color: '#1a1612' },
    { key: 'North', angle: 270, label: 'North', color: '#cabd9c' },
  ];
  const R = 60, cx = 70, cy = 70;
  function arc(start, end) {
    const sa = (start - 90) * Math.PI / 180;
    const ea = (end - 90) * Math.PI / 180;
    const x1 = cx + R * Math.cos(sa), y1 = cy + R * Math.sin(sa);
    const x2 = cx + R * Math.cos(ea), y2 = cy + R * Math.sin(ea);
    return `M ${cx} ${cy} L ${x1} ${y1} A ${R} ${R} 0 0 1 ${x2} ${y2} Z`;
  }
  return (
    <div className="map-overlay medicine-wheel">
      <button className="mw-close" onClick={onClose} title="Hide wheel">✕</button>
      <div className="mw-title">Medicine Wheel</div>
      <svg viewBox="0 0 140 140" width="140" height="140">
        <circle cx={cx} cy={cy} r={R+4} fill="#fbf6ec" stroke="#1a1612" strokeWidth="1.5" />
        {dirs.map(d => {
          const isOn = activeDir === d.key;
          const dim = activeDir && activeDir !== d.key;
          return (
            <path key={d.key} d={arc(d.angle, d.angle+90)}
              fill={d.color}
              opacity={dim ? 0.35 : (isOn ? 1 : 0.85)}
              stroke="#fbf6ec" strokeWidth="2"
              style={{cursor:'pointer', transition:'opacity .25s'}}
              onClick={() => setDir(d.key)}>
              <title>{d.label}</title>
            </path>
          );
        })}
        <circle cx={cx} cy={cy} r={12} fill="#fbf6ec" stroke="#1a1612" strokeWidth="1.5" />
        <line x1={cx-R-4} y1={cy} x2={cx+R+4} y2={cy} stroke="#1a1612" strokeWidth="0.8" opacity="0.5" />
        <line x1={cx} y1={cy-R-4} x2={cx} y2={cy+R+4} stroke="#1a1612" strokeWidth="0.8" opacity="0.5" />
        <text x={cx} y={12} textAnchor="middle" fontSize="9" fill="#1a1612" fontFamily="Newsreader" fontStyle="italic">N</text>
        <text x={cx} y={138} textAnchor="middle" fontSize="9" fill="#1a1612" fontFamily="Newsreader" fontStyle="italic">S</text>
        <text x={4} y={cy+3} textAnchor="start" fontSize="9" fill="#1a1612" fontFamily="Newsreader" fontStyle="italic">W</text>
        <text x={136} y={cy+3} textAnchor="end" fontSize="9" fill="#1a1612" fontFamily="Newsreader" fontStyle="italic">E</text>
      </svg>
      <div className="mw-caption">{activeDir ? `Filtering: ${activeDir}` : 'Click a direction to filter'}</div>
      {activeDir && <button className="mw-clear" onClick={() => setDir(activeDir)}>↻ Show all</button>}
    </div>
  );
}

function DirectionLegend({ activeDir, setDir, byDir }) {
  return (
    <div className="map-overlay direction-legend">
      <div className="legend-title">Four Sacred Directions</div>
      {[
        ['East', 'Spring · Tobacco · New beginnings'],
        ['South','Summer · Cedar · Youth'],
        ['West', 'Fall · Sage · Adulthood'],
        ['North','Winter · Sweetgrass · Elders'],
        ['AllDirections', 'Bridge orgs · All directions'],
      ].map(([d, sub]) => {
        const info = DIRECTION[d];
        const count = (byDir[d]||[]).length;
        const isOn = activeDir === d;
        const isDim = activeDir && activeDir !== d;
        return (
          <button
            key={d}
            onClick={() => setDir(d)}
            className={`dir-row ${isOn?'on':''}`}
            style={{ opacity: isDim ? 0.45 : 1 }}
          >
            <span className="dir-swatch" style={{
              background: info.color,
              border: d === 'North' ? '1px solid var(--ink-3)' : '1px solid transparent',
            }}></span>
            <div className="dir-text">
              <div className="dir-name">{info.label.split(' · ')[0]}</div>
              <div className="dir-sub">{sub}</div>
            </div>
            <span className="dir-count">{count}</span>
          </button>
        );
      })}
    </div>
  );
}

// Backward compat
window.regionColor = (c) => DIRECTION[c.direction || 'AllDirections'].color;
window.regionHex = (c) => DIRECTION[c.direction || 'AllDirections'].color;
window.REGION_HEX = {
  Pilot: '#d4a017', Algoma: '#d4a017', East: '#d4a017',
  South: '#b8351e', West: '#1a1612', North: '#cabd9c',
};
window.CanadaMap = CanadaMap;
