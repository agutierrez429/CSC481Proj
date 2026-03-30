import { MapContainer, Marker, Popup, TileLayer } from 'react-leaflet';
import { Link } from 'react-router-dom';
import { useEffect } from 'react';
import L from 'leaflet';
import type { Community } from '../lib/types';
import { useMap } from 'react-leaflet';

type Props = {
  communities: Community[];
  height?: number;
};

function FitBounds({ communities }: { communities: Community[] }) {
  const map = useMap();

  useEffect(() => {
    const points = communities
      .filter((c) => c.latitude != null && c.longitude != null)
      .map(
        (c) =>
          [c.latitude as number, c.longitude as number] as [number, number],
      );

    if (points.length === 0) return;

    if (points.length === 1) {
      map.setView(points[0], 8);
      return;
    }

    const bounds = L.latLngBounds(points);
    map.fitBounds(bounds, { padding: [40, 40] });
  }, [communities, map]);

  return null;
}

const markerIcon = L.icon({
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  iconRetinaUrl:
    'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
});

export default function CommunitiesOverviewMap({
  communities,
  height = 320,
}: Props) {
  const validCommunities = communities.filter(
    (c) => c.latitude != null && c.longitude != null,
  );

  if (validCommunities.length === 0) return null;

  return (
    <div className='communities-overview-map' style={{ height, width: '100%' }}>
      <MapContainer
        center={[36.7783, -119.4179]}
        zoom={6}
        scrollWheelZoom={false}
        style={{ height: '100%', width: '100%' }}
      >
        <TileLayer
          attribution='&copy; OpenStreetMap contributors'
          url='https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png'
        />

        <FitBounds communities={validCommunities} />

        {validCommunities.map((community) => (
          <Marker
            key={community.id}
            position={[
              community.latitude as number,
              community.longitude as number,
            ]}
            icon={markerIcon}
          >
            <Popup>
              <div style={{ minWidth: 160 }}>
                <strong>
                  {community.city}, {community.state}
                </strong>
                <div style={{ marginTop: 6 }}>
                  {community.member_count} members · {community.post_count}{' '}
                  posts
                </div>
                <div style={{ marginTop: 8 }}>
                  <Link to={`/communities/${community.id}`}>
                    View community
                  </Link>
                </div>
              </div>
            </Popup>
          </Marker>
        ))}
      </MapContainer>
    </div>
  );
}
