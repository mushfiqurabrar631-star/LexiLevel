"""Build the film's map data (data/geo.js) from Natural Earth 1:10m GeoJSON.

usage: python3 build_geo.py NE_DIR OUT.js

All geometry is real Natural Earth data (public domain), clipped and simplified
per level of detail.  The only hand-entered geometry is the lower Karnaphuli
course (below the end of the Natural Earth centreline near Kalurghat), which is
drawn through documented reference points and labelled as simplified in the
film's source notes.
"""
import json, sys
from shapely.geometry import shape, box, mapping, LineString, Point
from shapely.ops import unary_union

NE, OUT = sys.argv[1], sys.argv[2]


def load(n):
    return json.load(open(f'{NE}/{n}.geojson', encoding='utf-8'))['features']


def rnd(g, nd):
    def r(c):
        if isinstance(c[0], (int, float)):
            return [round(c[0], nd), round(c[1], nd)]
        return [r(x) for x in c]
    m = mapping(g)
    return {'type': m['type'], 'coordinates': r(m['coordinates'])}


def polys(g):
    if g.is_empty:
        return []
    if g.geom_type == 'Polygon':
        return [g]
    if g.geom_type in ('MultiPolygon', 'GeometryCollection'):
        return [p for p in g.geoms if p.geom_type == 'Polygon']
    return []


def lines(g):
    if g.is_empty:
        return []
    if g.geom_type == 'LineString':
        return [g]
    if g.geom_type in ('MultiLineString', 'GeometryCollection'):
        return [l for l in g.geoms if l.geom_type == 'LineString']
    return []


def rings(polylist, nd):
    out = []
    for p in polylist:
        out.append([[round(x, nd), round(y, nd)] for x, y in p.exterior.coords])
    return out


LODS = {
    # name: bbox, simplify tolerance (deg), decimals
    'wide': ((-25, -15, 130, 50), 0.05, 2),
    'region': ((78, 8, 102, 32), 0.006, 3),
    'local': ((90.6, 21.0, 93.2, 23.6), 0.0008, 4),
}
countries = load('ne_10m_admin_0_countries')
coastline = load('ne_10m_coastline')
out = {'lods': {}}
for lod, (bb, tol, nd) in LODS.items():
    B = box(*bb)
    land = []
    borders = {}
    for f in countries:
        g = shape(f['geometry'])
        if not g.intersects(B):
            continue
        gi = g.intersection(B).simplify(tol, preserve_topology=True)
        ps = [p for p in polys(gi) if p.area > tol * tol * 4]
        if not ps:
            continue
        name = f['properties']['ADMIN']
        land.append({'name': name, 'iso': f['properties']['ISO_A3'], 'rings': rings(ps, nd)})
    coast = []
    for f in coastline:
        g = shape(f['geometry'])
        if not g.intersects(B):
            continue
        gi = g.intersection(B).simplify(tol)
        for l in lines(gi):
            if l.length > tol * 3:
                coast.append([[round(x, nd), round(y, nd)] for x, y in l.coords])
    out['lods'][lod] = {'bbox': bb, 'countries': land, 'coast': coast}
    print(lod, len(land), sum(len(r) for c in land for ring in c['rings'] for r in [ring]))

# rivers
rivers = []
RB = box(78, 18, 98, 30)
for f in load('ne_10m_rivers_lake_centerlines'):
    g = shape(f['geometry'])
    if not g.intersects(RB):
        continue
    gi = g.intersection(RB).simplify(0.004)
    nm = f['properties'].get('name') or ''
    if nm == '' and g.intersects(box(91.85, 22.35, 92.25, 22.55)):
        nm = 'Karnaphuli (upper, NE)'
    for l in lines(gi):
        rivers.append({'name': nm, 'scalerank': f['properties'].get('scalerank', 9),
                       'pts': [[round(x, 4), round(y, 4)] for x, y in l.coords]})
# Lower Karnaphuli: documented reference points (approximate, simplified course)
# NE centreline ends at 91.908E 22.4248N (near Kalurghat); continue past
# Kalurghat bridge, Chaktai / Sadarghat, the port, to the mouth at Patenga.
lower = [[91.9081, 22.4248], [91.893, 22.405], [91.882, 22.385], [91.874, 22.362], [91.862, 22.344],
         [91.845, 22.333], [91.826, 22.322], [91.808, 22.303], [91.797, 22.281], [91.796, 22.258],
         [91.803, 22.236]]
rivers.append({'name': 'Karnaphuli (lower, simplified)', 'scalerank': 1, 'pts': lower})
out['rivers'] = rivers
print('rivers', len(rivers), sorted(set(r['name'] for r in rivers)))

# lakes (Kaptai etc.)
lakes = []
for f in load('ne_10m_lakes'):
    g = shape(f['geometry'])
    if g.intersects(box(91.5, 21.5, 93, 23.5)) or g.intersects(box(88, 22, 92, 26)) and g.area > 0.01:
        gi = g.simplify(0.002)
        lakes.append({'name': f['properties'].get('name'), 'rings': rings(polys(gi), 4)})
out['lakes'] = lakes
print('lakes', [l['name'] for l in lakes])

# railways near the Chattogram–Assam corridor (modern NE network; used as the
# alignment of the historic Assam Bengal Railway trunk, which it follows)
anchors = [(91.80, 22.33), (91.40, 23.01), (91.13, 23.25), (91.18, 23.46), (91.21, 23.87),
           (92.04, 24.51), (92.36, 24.87), (92.60, 24.87), (93.17, 25.75), (93.75, 26.10),
           (94.20, 26.45), (94.90, 27.48), (95.36, 27.49)]
corr = LineString(anchors).buffer(0.18)
rails = []
for f in load('ne_10m_railroads'):
    g = shape(f['geometry'])
    if not g.intersects(corr):
        continue
    gi = g.intersection(corr).simplify(0.003)
    for l in lines(gi):
        if l.length < 0.02:
            continue
        mid = l.interpolate(0.5, normalized=True)
        pos = LineString(anchors).project(mid) / LineString(anchors).length
        rails.append({'t': round(pos, 4), 'pts': [[round(x, 4), round(y, 4)] for x, y in l.coords]})
rails.sort(key=lambda r: r['t'])
out['rails'] = rails
print('rail segments', len(rails))

places = {}
for f in load('ne_10m_populated_places_simple'):
    p = f['properties']
    places[p['name']] = f['geometry']['coordinates']
out['places_ne'] = {k: places[k] for k in ['Chattogram', 'Dhaka', 'Kolkata', 'Sittwe', 'Yangon', 'Guwahati', 'Dibrugarh',
                                            'Tangier', 'Basra', 'Muscat', 'Aden', 'Colombo', 'Malacca', 'Lisbon', 'Delhi',
                                            'Comilla', 'Sylhet', 'Barishal', 'Khulna'] if k in places}
open(OUT, 'w', encoding='utf-8').write('window.GEO=' + json.dumps(out, ensure_ascii=False, separators=(',', ':')) + ';\n')
print('wrote', OUT)
